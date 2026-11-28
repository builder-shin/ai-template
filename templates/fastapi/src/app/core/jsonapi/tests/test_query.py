"""쿼리 파서: 선언에 없거나 틀린 파라미터는 400이고 source.parameter가 그 이름을 가리킨다."""

import uuid
from datetime import datetime

import httpx
import pytest
from fastapi import Request
from pydantic.experimental.missing_sentinel import MISSING

from app.core.jsonapi.errors import ApiError
from app.core.jsonapi.models import Omittable
from app.core.jsonapi.query import (
    CodeList,
    FilterModel,
    IdList,
    SortField,
    parse_filter,
    parse_include,
    parse_sort,
)
from app.core.jsonapi.rendering import load_included
from app.core.jsonapi.tests.sample import (
    ADA,
    KNOWN_ID,
    OwnerAttributes,
    OwnerResource,
    jsonapi_body,
    widget_document,
)

pytestmark = pytest.mark.anyio


def _request(query_string: str) -> Request:
    """파서 단위 테스트용 최소 Request. query_params는 scope의 query_string만 본다."""
    return Request({"type": "http", "query_string": query_string.encode()})


@pytest.mark.parametrize(
    ("query", "code", "parameter"),
    [
        ("sort=-bogus", "jsonapi.unsupported_sort", "sort"),
        ("include=owner,bogus", "jsonapi.unsupported_include", "include"),
        ("include=owner,,owner", "jsonapi.invalid_query", "include"),
        ("page[size]=101", "jsonapi.invalid_query", "page[size]"),
        ("page[number]=0", "jsonapi.invalid_query", "page[number]"),
        ("page%5Bnumber%5D=abc", "jsonapi.invalid_query", "page[number]"),
        ("page[number]=2147483648", "jsonapi.invalid_query", "page[number]"),
        (f"page[number]={chr(0xFF13)}", "jsonapi.invalid_query", "page[number]"),
        pytest.param(
            f"page[number]={'1' * 4301}",
            "jsonapi.invalid_query",
            "page[number]",
            id="page-number-too-many-digits",
        ),
        ("foo=1", "jsonapi.invalid_query", "foo"),
        ("fields[nope]=name", "jsonapi.invalid_query", "fields[nope]"),
        ("filter[color]=green", "jsonapi.invalid_query", "filter[color]"),
        ("filter[nope]=x", "jsonapi.invalid_query", "filter[nope]"),
        ("filter[color=red", "jsonapi.invalid_query", "filter[color"),
        ("sort=name&sort=size", "jsonapi.invalid_query", "sort"),
    ],
)
async def test_query_errors_are_400_with_parameter(
    client: httpx.AsyncClient, query: str, code: str, parameter: str
) -> None:
    response = await client.get(f"/api/v1/widgets?{query}")
    assert response.status_code == 400, response.text
    [error] = response.json()["errors"]
    assert error["code"] == code
    assert error["source"] == {"parameter": parameter}


async def test_routes_without_query_parameters_reject_unknown_ones(
    client: httpx.AsyncClient,
) -> None:
    response = await client.post("/api/v1/widgets?debug=1", **jsonapi_body(widget_document()))
    assert response.status_code == 400, response.text
    assert response.json()["errors"][0]["source"] == {"parameter": "debug"}


async def test_single_resource_takes_include_and_fields(client: httpx.AsyncClient) -> None:
    response = await client.get(
        f"/api/v1/widgets/{KNOWN_ID}", params={"include": "owner", "fields[users]": "name"}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["included"] == [{"type": "users", "id": ADA, "attributes": {"name": "Ada"}}]
    assert body["data"]["relationships"]["owner"]["data"] == {"type": "users", "id": ADA}


async def test_empty_fields_value_means_no_members(client: httpx.AsyncClient) -> None:
    response = await client.get(
        f"/api/v1/widgets/{KNOWN_ID}", params={"include": "owner", "fields[users]": ""}
    )
    assert response.status_code == 200, response.text
    [owner] = response.json()["included"]
    assert owner["attributes"] == {}


def test_repeated_sort_field_is_deduped_keeping_the_first_direction() -> None:
    request = _request("sort=-name,size,name")
    assert parse_sort(request, {"name", "size"}) == (
        SortField(name="name", descending=True),
        SortField(name="size", descending=False),
    )


async def test_repeated_include_path_runs_its_loader_once() -> None:
    request = _request("include=owner,owner,owner,owner,owner")
    include = parse_include(request, {"owner"})
    assert include == ("owner",)
    calls: list[str] = []

    async def owners() -> list[OwnerResource]:
        calls.append("owner")
        return [OwnerResource(type="users", id=ADA, attributes=OwnerAttributes(name="Ada"))]

    result = await load_included(include, {"owner": owners})
    assert [resource.id for resource in result] == [ADA]
    assert calls == ["owner"]


class SinceFilter(FilterModel):
    created_from: Omittable[datetime] = MISSING


def test_filters_take_only_the_camel_case_name() -> None:
    since = parse_filter(_request("filter[createdFrom]=2026-09-27T00:00:00Z"), SinceFilter)
    assert since.created_from == datetime.fromisoformat("2026-09-27T00:00:00+00:00")
    with pytest.raises(ApiError) as caught:
        parse_filter(_request("filter[created_from]=2026-09-27T00:00:00Z"), SinceFilter)
    assert caught.value.parameter == "filter[created_from]"


class IdFilter(FilterModel):
    id: Omittable[IdList] = MISSING


ID_LIST_DETAIL = "Input should be a comma-separated list of 1 to 100 ids"
FIRST = "019200000000-7000-8000-000000000001"  # 하이픈 없는 첫 그룹: Pydantic UUID가 거절한다
UPPER = "0192A000-0000-7000-8000-000000000001"


def test_id_list_parses_unique_uuids() -> None:
    parsed = parse_filter(_request(f"filter[id]={UPPER},{UPPER.lower()},{KNOWN_ID}"), IdFilter)
    assert parsed.id == (uuid.UUID(UPPER), uuid.UUID(KNOWN_ID))


@pytest.mark.parametrize(
    "value",
    ["", f"{KNOWN_ID},", f",{KNOWN_ID}", "nope", FIRST, ",".join([str(KNOWN_ID)] * 101)],
)
def test_id_list_rejects_empty_item_over_100_and_bad_uuid(value: str) -> None:
    with pytest.raises(ApiError) as caught:
        parse_filter(_request(f"filter[id]={value}"), IdFilter)
    assert caught.value.detail == ID_LIST_DETAIL
    assert caught.value.parameter == "filter[id]"


def test_code_list_accepts_any_non_empty_item() -> None:
    class CodeFilter(FilterModel):
        id: Omittable[CodeList] = MISSING

    assert parse_filter(_request("filter[id]=a:b,a:b,c"), CodeFilter).id == ("a:b", "c")
    with pytest.raises(ApiError):
        parse_filter(_request("filter[id]=a,,b"), CodeFilter)
