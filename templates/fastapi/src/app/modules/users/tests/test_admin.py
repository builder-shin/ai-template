"""사용자 관리 API: 목록(필터, 정렬, 포함), 단건, 만들기, 상태와 역할 변경, 삭제, 권한 상승 금지,
감사 기록."""

import uuid
from collections.abc import Sequence
from datetime import timedelta
from typing import Any

import httpx
import pytest
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.audit import AuditLog
from app.core.db import utc_now
from app.core.jsonapi.openapi import JsonApiApp
from app.core.storage import Storage
from app.modules.files import File
from app.modules.roles import ADMIN_ROLE, MEMBER_ROLE, Role, UserRole
from app.modules.users import User, UserStatus
from app.tests.accounts import PASSWORD, Accounts, new_email
from app.tests.requests import error_codes, error_sources, jsonapi_body
from app.tests.uploads import upload_file
from tools.mailpit import Mailpit

pytestmark = pytest.mark.anyio

USERS = "/api/v1/users"
ME = "/api/v1/me"
MANAGER = {"users:read", "users:manage"}


def update_document(
    user_id: object, *, status: str | None = None, roles: Sequence[object] | None = None
) -> dict[str, Any]:
    data: dict[str, Any] = {"type": "users", "id": str(user_id)}
    if status is not None:
        data["attributes"] = {"status": status}
    if roles is not None:
        identifiers = [{"type": "roles", "id": str(role_id)} for role_id in roles]
        data["relationships"] = {"roles": {"data": identifiers}}
    return {"data": data}


async def new_role(db: async_sessionmaker[AsyncSession], permissions: Sequence[str]) -> Role:
    async with db() as session:
        role = Role(name=f"role-{uuid.uuid4().hex[:8]}", permissions=list(permissions))
        session.add(role)
        await session.commit()
    return role


async def role_named(db: async_sessionmaker[AsyncSession], name: str) -> Role:
    async with db() as session:
        role = await session.scalar(select(Role).where(Role.name == name))
    assert role is not None
    return role


async def audit_logs(db: async_sessionmaker[AsyncSession]) -> list[AuditLog]:
    async with db() as session:
        return list(await session.scalars(select(AuditLog).order_by(AuditLog.created_at)))


async def test_reading_users_needs_users_read(api: httpx.AsyncClient, accounts: Accounts) -> None:
    member = await accounts.create()
    headers = await accounts.sign_in(member)
    assert (await api.get(USERS)).status_code == 401
    assert (await api.get(USERS, headers=headers)).status_code == 403
    assert (await api.get(f"{USERS}/{member.id}", headers=headers)).status_code == 403


async def test_list_filters_sorts_and_includes_roles(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    reader = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    marker = uuid.uuid4().hex[:10]
    extra = await new_role(db, [])
    older = await accounts.create(name=f"{marker}-b")
    tagged = await accounts.create(name=f"{marker}-a", role_names=(MEMBER_ROLE, extra.name))
    by_email = await accounts.create(email=f"{marker}@example.com", name="x")
    base = utc_now()
    async with db() as session:
        for offset, user in enumerate((older, tagged, by_email)):
            await session.execute(
                update(User)
                .where(User.id == user.id)
                .values(created_at=base + timedelta(seconds=offset))
            )
        await session.execute(
            update(User).where(User.id == older.id).values(status=UserStatus.DEACTIVATED)
        )
        await session.commit()

    async def listed(**params: str) -> dict[str, Any]:
        response = await api.get(USERS, params={"filter[q]": marker, **params}, headers=reader)
        assert response.status_code == 200, response.text
        body: dict[str, Any] = response.json()
        return body

    def ids(body: dict[str, Any]) -> list[str]:
        return [resource["id"] for resource in body["data"]]

    newest_first = await listed()
    assert ids(newest_first) == [str(by_email.id), str(tagged.id), str(older.id)]
    assert newest_first["meta"]["page"]["total"] == 3
    assert ids(await listed(sort="name")) == [str(tagged.id), str(older.id), str(by_email.id)]
    assert ids(await listed(**{"filter[status]": "deactivated"})) == [str(older.id)]
    with_roles = await listed(**{"filter[role]": str(extra.id), "include": "roles"})
    assert ids(with_roles) == [str(tagged.id)]
    assert sorted(resource["attributes"]["name"] for resource in with_roles["included"]) == sorted(
        [MEMBER_ROLE, extra.name]
    )
    assert "email" in with_roles["data"][0]["attributes"]


async def test_filter_role_takes_a_role_id(api: httpx.AsyncClient, accounts: Accounts) -> None:
    reader = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    response = await api.get(USERS, params={"filter[role]": "admin"}, headers=reader)
    assert (response.status_code, error_codes(response)) == (400, ["jsonapi.invalid_query"])
    assert error_sources(response) == [{"parameter": "filter[role]"}]


async def test_list_users_by_ids(api: httpx.AsyncClient, accounts: Accounts) -> None:
    reader = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    wanted = await accounts.create()
    other = await accounts.create()
    params = {"filter[id]": f"{wanted.id},{uuid.uuid4()}"}
    body = (await api.get(USERS, params=params, headers=reader)).json()
    assert [user["id"] for user in body["data"]] == [str(wanted.id)]
    assert str(other.id) not in {user["id"] for user in body["data"]}
    bad = await api.get(USERS, params={"filter[id]": "admin"}, headers=reader)
    assert (bad.status_code, error_sources(bad)) == (400, [{"parameter": "filter[id]"}])


async def test_get_shows_the_full_user(api: httpx.AsyncClient, accounts: Accounts) -> None:
    reader = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    user = await accounts.create()
    response = await api.get(f"{USERS}/{user.id}", params={"include": "roles"}, headers=reader)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["data"]["attributes"]["email"] == user.email
    assert [resource["attributes"]["name"] for resource in body["included"]] == [MEMBER_ROLE]
    missing = await api.get(f"{USERS}/{uuid.uuid4()}", headers=reader)
    assert (missing.status_code, error_codes(missing)) == (404, ["resource.not_found"])


async def test_deactivation_revokes_sessions_and_reactivation_restores_the_account(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    manager = await accounts.create(permissions=MANAGER)
    headers = await accounts.sign_in(manager)
    target = await accounts.create()
    target_headers = await accounts.sign_in(target)
    deactivate = update_document(target.id, status="deactivated")
    response = await api.patch(f"{USERS}/{target.id}", **jsonapi_body(deactivate, headers))
    assert response.status_code == 200, response.text
    assert response.json()["data"]["attributes"]["status"] == "deactivated"
    assert (await api.get(ME, headers=target_headers)).status_code == 401
    reactivate = update_document(target.id, status="active")
    response = await api.patch(f"{USERS}/{target.id}", **jsonapi_body(reactivate, headers))
    assert response.json()["data"]["attributes"]["status"] == "active"
    logs = await audit_logs(db)
    assert [(log.action, log.actor_id, log.target_id) for log in logs] == [
        ("user.deactivated", manager.id, target.id),
        ("user.reactivated", manager.id, target.id),
    ]


async def test_changing_roles_is_audited(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    target = await accounts.create()
    writer = await new_role(db, ["posts:create"])
    document = update_document(target.id, roles=[writer.id, writer.id])
    response = await api.patch(f"{USERS}/{target.id}", **jsonapi_body(document, headers))
    assert response.status_code == 200, response.text
    assert response.json()["data"]["relationships"]["roles"]["data"] == [
        {"type": "roles", "id": str(writer.id)}
    ]
    [log] = await audit_logs(db)
    assert (log.action, log.details) == (
        "user.roles_changed",
        {"added": [writer.name], "removed": [MEMBER_ROLE]},
    )
    again = await api.patch(f"{USERS}/{target.id}", **jsonapi_body(document, headers))
    assert again.status_code == 200
    assert len(await audit_logs(db)) == 1


async def test_escalation_is_denied(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    manager = await accounts.create(permissions=MANAGER)
    headers = await accounts.sign_in(manager)
    member = await accounts.create()
    admin = await accounts.admin()
    powerful = await new_role(db, ["roles:manage"])
    member_role = await role_named(db, MEMBER_ROLE)
    cases = [
        (manager.id, update_document(manager.id, status="deactivated")),
        (admin.id, update_document(admin.id, status="deactivated")),
        (member.id, update_document(member.id, roles=[member_role.id, powerful.id])),
    ]
    for user_id, document in cases:
        response = await api.patch(f"{USERS}/{user_id}", **jsonapi_body(document, headers))
        assert (response.status_code, error_codes(response)) == (403, ["permission.denied"])
    assert await audit_logs(db) == []


async def test_update_rejects(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    target = await accounts.create()
    member_role = await role_named(db, MEMBER_ROLE)
    left = await accounts.create()
    assert (await api.delete(ME, headers=await accounts.sign_in(left))).status_code == 204
    cases: list[tuple[object, dict[str, Any], int, str, dict[str, str]]] = [
        (
            target.id,
            update_document(target.id, status="deleted"),
            422,
            "validation.invalid_choice",
            {"pointer": "/data/attributes/status"},
        ),
        (
            target.id,
            update_document(target.id, roles=[member_role.id, uuid.uuid4()]),
            404,
            "resource.not_found",
            {"pointer": "/data/relationships/roles/data/1"},
        ),
        # 없는 역할의 detail은 id를 그대로 담는다. 짝 없는 서로게이트가 있어도 500이 아니다.
        (
            target.id,
            update_document(target.id, roles=["\ud800"]),
            404,
            "resource.not_found",
            {"pointer": "/data/relationships/roles/data/0"},
        ),
        (
            target.id,
            update_document(uuid.uuid4(), status="active"),
            409,
            "resource.conflict",
            {"pointer": "/data/id"},
        ),
        (left.id, update_document(left.id, status="active"), 409, "resource.conflict", {}),
        (
            (unknown := uuid.uuid4()),
            update_document(unknown, status="active"),
            404,
            "resource.not_found",
            {},
        ),
    ]
    for user_id, document, status, code, source in cases:
        response = await api.patch(f"{USERS}/{user_id}", **jsonapi_body(document, headers))
        assert (response.status_code, error_codes(response), error_sources(response)) == (
            status,
            [code],
            [source],
        ), document


async def test_the_last_active_admin_stays_an_active_admin(
    app: JsonApiApp,
    api: httpx.AsyncClient,
    accounts: Accounts,
    db: async_sessionmaker[AsyncSession],
) -> None:
    every_permission = set(app.state.permissions.codes())
    headers = await accounts.sign_in(await accounts.create(permissions=every_permission))
    admin = await accounts.admin()
    member_role = await role_named(db, MEMBER_ROLE)
    for document in (
        update_document(admin.id, status="deactivated"),
        update_document(admin.id, roles=[member_role.id]),
    ):
        response = await api.patch(f"{USERS}/{admin.id}", **jsonapi_body(document, headers))
        assert (response.status_code, error_codes(response)) == (
            422,
            ["role.last_admin_protected"],
        )
    await accounts.create(role_names=(ADMIN_ROLE,))
    document = update_document(admin.id, status="deactivated")
    response = await api.patch(f"{USERS}/{admin.id}", **jsonapi_body(document, headers))
    assert response.status_code == 200, response.text


def create_document(
    email: str, *, roles: Sequence[object] | None = None, **attributes: str
) -> dict[str, Any]:
    data: dict[str, Any] = {
        "type": "users",
        "attributes": {"email": email, "password": PASSWORD, **attributes},
    }
    if roles is not None:
        identifiers = [{"type": "roles", "id": str(role_id)} for role_id in roles]
        data["relationships"] = {"roles": {"data": identifiers}}
    return {"data": data}


async def role_ids_of(db: async_sessionmaker[AsyncSession], user_id: str) -> list[uuid.UUID]:
    async with db() as session:
        found = await session.scalars(
            select(UserRole.role_id).where(UserRole.user_id == uuid.UUID(user_id))
        )
        return sorted(found)


async def role_names_of(db: async_sessionmaker[AsyncSession], user_id: str) -> list[str]:
    async with db() as session:
        found = await session.scalars(
            select(Role.name)
            .join(UserRole, UserRole.role_id == Role.id)
            .where(UserRole.user_id == uuid.UUID(user_id))
        )
        return sorted(found)


async def test_create_user_is_verified_member_and_audited(
    api: httpx.AsyncClient,
    accounts: Accounts,
    db: async_sessionmaker[AsyncSession],
    mailbox: Mailpit,
) -> None:
    manager = await accounts.create(permissions=MANAGER)
    headers = {**await accounts.sign_in(manager), "accept-language": "en-US,en;q=0.9"}
    email = new_email()
    response = await api.post(USERS, **jsonapi_body(create_document(email), headers))
    assert response.status_code == 201, response.text
    assert "location" not in response.headers
    data = response.json()["data"]
    attributes = data["attributes"]
    assert (attributes["email"], attributes["name"], attributes["locale"]) == (email, None, "en")
    assert attributes["status"] == "active"
    assert attributes["emailVerifiedAt"] is not None
    assert await role_names_of(db, data["id"]) == [MEMBER_ROLE]
    [log] = await audit_logs(db)
    assert (log.action, log.actor_id, log.target_type, log.target_id) == (
        "user.created",
        manager.id,
        "users",
        uuid.UUID(data["id"]),
    )
    # 인증 메일은 보내지 않는다. 만든 계정은 바로 로그인한다.
    assert await mailbox.messages(email) == []
    grant = {"grantType": "password", "email": email, "password": PASSWORD}
    login = {"data": {"type": "sessions", "attributes": grant}}
    assert (await api.post("/api/v1/sessions", **jsonapi_body(login))).status_code == 201


async def test_create_user_normalizes_email_and_rejects_duplicate(
    api: httpx.AsyncClient, accounts: Accounts
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    email = new_email()
    document = create_document(f" {email.upper()} ", name="  만든 사람  ", locale="ko")
    response = await api.post(USERS, **jsonapi_body(document, headers))
    assert response.status_code == 201, response.text
    attributes = response.json()["data"]["attributes"]
    assert (attributes["email"], attributes["name"], attributes["locale"]) == (
        email,
        "만든 사람",
        "ko",
    )
    again = await api.post(USERS, **jsonapi_body(create_document(email.upper()), headers))
    assert (again.status_code, error_codes(again)) == (422, ["validation.already_taken"])
    assert error_sources(again) == [{"pointer": "/data/attributes/email"}]
    blank = await api.post(USERS, **jsonapi_body(create_document(new_email(), name="   "), headers))
    assert (blank.status_code, error_codes(blank)) == (422, ["validation.too_short"])
    assert error_sources(blank) == [{"pointer": "/data/attributes/name"}]


async def test_create_user_gives_the_requested_roles(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    writer = await new_role(db, ["users:read"])
    for roles, expected in (([], []), ([writer.id, writer.id], [writer.name])):
        document = create_document(new_email(), roles=roles)
        response = await api.post(USERS, **jsonapi_body(document, headers))
        assert response.status_code == 201, response.text
        assert await role_names_of(db, response.json()["data"]["id"]) == expected


async def test_create_user_grants_the_checked_role_ids(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    first, second = await new_role(db, ["users:read"]), await new_role(db, [])
    document = create_document(new_email(), roles=[second.id, first.id])
    response = await api.post(USERS, **jsonapi_body(document, headers))
    assert response.status_code == 201, response.text
    data = response.json()["data"]
    assert await role_ids_of(db, data["id"]) == sorted([first.id, second.id])
    assert sorted(item["id"] for item in data["relationships"]["roles"]["data"]) == sorted(
        [str(first.id), str(second.id)]
    )


async def test_create_user_role_escalation_is_403(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    admin_role = await role_named(db, ADMIN_ROLE)
    email = (await accounts.create()).email
    assert email is not None
    # 권한을 넘는 역할(403)이 이미 쓰는 이메일(422)보다 먼저다.
    document = create_document(email, roles=[admin_role.id])
    response = await api.post(USERS, **jsonapi_body(document, headers))
    assert (response.status_code, error_codes(response)) == (403, ["permission.denied"])
    assert await audit_logs(db) == []


async def test_create_user_unknown_role_is_404(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions=MANAGER))
    member_role = await role_named(db, MEMBER_ROLE)
    admin_role = await role_named(db, ADMIN_ROLE)
    # 없는 역할(404)이 권한을 넘는 역할(403)보다 먼저다.
    document = create_document(new_email(), roles=[member_role.id, admin_role.id, "nope"])
    response = await api.post(USERS, **jsonapi_body(document, headers))
    assert (response.status_code, error_codes(response)) == (404, ["resource.not_found"])
    assert error_sources(response) == [{"pointer": "/data/relationships/roles/data/2"}]


async def test_create_user_needs_users_manage(api: httpx.AsyncClient, accounts: Accounts) -> None:
    headers = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    response = await api.post(USERS, **jsonapi_body(create_document(new_email()), headers))
    assert (response.status_code, error_codes(response)) == (403, ["permission.denied"])


async def test_delete_user_anonymizes_and_revokes_sessions(
    api: httpx.AsyncClient,
    accounts: Accounts,
    db: async_sessionmaker[AsyncSession],
    storage: Storage,
) -> None:
    manager = await accounts.create(permissions=MANAGER)
    headers = await accounts.sign_in(manager)
    user = await accounts.create()
    user_headers = await accounts.sign_in(user)
    avatar = await upload_file(api, user_headers)
    loose = await upload_file(api, user_headers, ready=False)
    avatar_update = {
        "data": {
            "type": "users",
            "id": str(user.id),
            "relationships": {"avatar": {"data": {"type": "files", "id": avatar["id"]}}},
        }
    }
    assert (await api.patch(ME, **jsonapi_body(avatar_update, user_headers))).status_code == 200
    # 최근 로그인 검사는 없다: 오래전에 로그인한 관리자도 지운다.
    stale = await accounts.sign_in(manager, at=utc_now() - timedelta(minutes=11))
    assert (await api.delete(f"{USERS}/{user.id}", headers=stale)).status_code == 204
    assert (await api.get(ME, headers=user_headers)).status_code == 401
    async with db() as session:
        stored = await session.get(User, user.id)
        assert stored is not None
        assert (stored.email, stored.name, stored.password_hash, stored.avatar_id) == (
            None,
            None,
            None,
            None,
        )
        assert stored.status == UserStatus.DELETED
        held = select(func.count()).where(UserRole.user_id == user.id)
        assert await session.scalar(held) == 0
        left = select(func.count()).where(File.owner_id == user.id)
        assert await session.scalar(left) == 0
    for file_id in (avatar["id"], loose["id"]):
        assert await storage.size(f"files/{file_id}") is None
    [log] = await audit_logs(db)
    assert (log.action, log.actor_id, log.target_id) == ("user.deleted", manager.id, user.id)
    shown = await api.get(f"{USERS}/{user.id}", headers=headers)
    assert shown.json()["data"]["attributes"]["status"] == "deleted"


async def test_delete_user_order(
    api: httpx.AsyncClient, accounts: Accounts, db: async_sessionmaker[AsyncSession]
) -> None:
    manager = await accounts.create(permissions=MANAGER)
    headers = await accounts.sign_in(manager)
    left = await accounts.create()
    assert (await api.delete(ME, headers=await accounts.sign_in(left))).status_code == 204
    stronger = await accounts.create(permissions={*MANAGER, "roles:read"})
    cases: list[tuple[object, int, str, str]] = [
        (uuid.uuid4(), 404, "resource.not_found", "does not exist"),
        (left.id, 409, "resource.conflict", f"User {left.id} has left and cannot be changed."),
        (manager.id, 403, "permission.denied", "DELETE /me"),
        (stronger.id, 403, "permission.denied", "permissions you do not have"),
    ]
    for user_id, status, code, detail in cases:
        response = await api.delete(f"{USERS}/{user_id}", headers=headers)
        assert (response.status_code, error_codes(response)) == (status, [code]), user_id
        assert detail in response.json()["errors"][0]["detail"]
    async with db() as session:
        stored = await session.get(User, stronger.id)
        assert stored is not None
        assert stored.status == UserStatus.ACTIVE
    member = await accounts.sign_in(await accounts.create(permissions={"users:read"}))
    response = await api.delete(f"{USERS}/{stronger.id}", headers=member)
    assert (response.status_code, error_codes(response)) == (403, ["permission.denied"])


async def test_delete_user_last_admin_is_422(
    app: JsonApiApp,
    api: httpx.AsyncClient,
    accounts: Accounts,
    db: async_sessionmaker[AsyncSession],
) -> None:
    every_permission = set(app.state.permissions.codes())
    headers = await accounts.sign_in(await accounts.create(permissions=every_permission))
    admin = await accounts.admin()
    response = await api.delete(f"{USERS}/{admin.id}", headers=headers)
    assert (response.status_code, error_codes(response)) == (422, ["role.last_admin_protected"])
    assert await audit_logs(db) == []
    await accounts.admin()
    assert (await api.delete(f"{USERS}/{admin.id}", headers=headers)).status_code == 204
