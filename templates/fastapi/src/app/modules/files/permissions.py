"""files 모듈의 권한."""

from app.core.permissions import Permission

FILES_READ = Permission("files:read", "Read every user's files.", "files")

PERMISSIONS = (FILES_READ,)
