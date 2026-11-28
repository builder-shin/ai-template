"""파일의 JSON:API 문서 모델. 이름은 계약(files.tsp)과 같다."""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import Field
from pydantic.experimental.missing_sentinel import MISSING

from app.core.jsonapi.models import (
    CollectionDocument,
    CreateDocument,
    Document,
    Int64,
    JsonApiModel,
    Omittable,
    ResourceWithRelationships,
    ToOne,
    UpdateDocument,
)
from app.core.jsonapi.query import FilterModel, IdList
from app.modules.files.models import FileStatus

FileType = Literal["files"]
Url = Annotated[str, Field(json_schema_extra={"format": "uri"})]


class FileAttributes(JsonApiModel):
    filename: str
    content_type: str
    size: Int64
    status: FileStatus
    created_at: datetime


class FileRelationships(JsonApiModel):
    owner: ToOne[Literal["users"]]


class FileUpload(JsonApiModel):
    """브라우저가 스토리지에 직접 올릴 때 쓰는 presigned 요청 정보."""

    url: Url
    method: Literal["PUT"]
    headers: Annotated[dict[str, str], Field(description="업로드 요청에 그대로 붙여야 하는 헤더.")]
    expires_at: datetime


class FileMeta(JsonApiModel):
    upload: Annotated[Omittable[FileUpload], Field(description="POST /files 응답에만 있다.")] = (
        MISSING
    )
    download_url: Annotated[
        Omittable[Url], Field(description="ready인 파일에만 있다. 수명이 짧다.")
    ] = MISSING
    download_url_expires_at: Omittable[datetime] = MISSING


class FileResource(ResourceWithRelationships[FileType, FileAttributes, FileRelationships]):
    """관계가 있는 리소스 객체."""

    meta: Omittable[FileMeta] = MISSING


class FileDocument(Document[FileResource]):
    """단건 문서. 포함 리소스가 있으면 리소스 파일에서 included를 덧붙인다."""


class FileCollectionDocument(CollectionDocument[FileResource]):
    """컬렉션 문서. 페이지 링크와 페이지 메타를 항상 담는다."""


class FileFilter(FilterModel):
    q: Omittable[str] = MISSING
    status: Omittable[FileStatus] = MISSING
    owner: Omittable[uuid.UUID] = MISSING
    id: Omittable[IdList] = MISSING


class FileCreateAttributes(JsonApiModel):
    filename: Annotated[str, Field(min_length=1, max_length=255)]
    content_type: str
    size: Annotated[Int64, Field(ge=1)]


class FileCreateDocument(CreateDocument[FileType, FileCreateAttributes]):
    """생성 요청 문서."""


class FileUpdateAttributes(JsonApiModel):
    status: Annotated[
        Omittable[Literal["ready"]],
        Field(description="업로드를 마쳤다고 알린다. 백엔드가 객체를 확인한 뒤 ready로 바꾼다."),
    ] = MISSING


class FileUpdateDocument(UpdateDocument[FileType, FileUpdateAttributes]):
    """수정 요청 문서. 속성 모델의 필드는 모두 선택이어야 한다."""
