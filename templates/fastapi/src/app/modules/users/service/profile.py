"""내 정보(/me)의 유스케이스: 이름·로케일·아바타 바꾸기와 탈퇴.

- 아바타는 내가 올린 ready 이미지 파일이어야 한다(files.attachable_file). null이면 아바타를 뺀다.
  바꾸거나 뺀 아바타는 다른 리소스가 가리키지 않으면 지운다(files.release).
"""

import uuid
from datetime import timedelta

from pydantic.experimental.missing_sentinel import MISSING
from sqlalchemy.ext.asyncio import AsyncSession

import app.modules.users.events as events
import app.modules.users.service.accounts as accounts
from app.core.access import Principal, require_recent_login
from app.core.clients import Client
from app.core.config import Settings
from app.core.db import utc_now
from app.core.storage import Storage
from app.modules import files
from app.modules.users.models import Locale, User

AVATAR_POINTER = "/data/relationships/avatar/data"


async def update_me(
    session: AsyncSession,
    storage: Storage,
    actor: Principal,
    *,
    name: str | None = None,
    locale: Locale | None = None,
    avatar: str | MISSING | None = MISSING,
) -> User:
    """내 이름, 로케일, 아바타를 바꾼다. None인 이름·로케일과 MISSING인 아바타는 그대로 둔다.

    avatar는 파일 id이고, None이면 아바타를 뺀다.
    """
    user = await accounts.require_user(session, actor.user_id)
    before = (user.name, user.locale, user.avatar_id)
    released: uuid.UUID | None = None
    if avatar is not MISSING:
        new_avatar = None
        if avatar is not None:
            file = await files.attachable_file(session, actor, avatar, pointer=AVATAR_POINTER)
            new_avatar = file.id
        if new_avatar != user.avatar_id:
            released = user.avatar_id
        user.avatar_id = new_avatar
    if name is not None:
        user.name = name
    if locale is not None:
        user.locale = locale
    if (user.name, user.locale, user.avatar_id) != before:
        events.me_updated(session, [user.id], ["profile"])
    keys = await files.release(session, [released])
    await session.commit()
    await files.delete_objects(storage, keys)
    return user


async def delete_me(
    session: AsyncSession, storage: Storage, actor: Principal, client: Client, settings: Settings
) -> None:
    """탈퇴(F3): 한 트랜잭션에서 익명화하고 계정을 닫는다(accounts.delete_account).

    파일의 객체는 commit한 뒤에 지운다. RECENT_LOGIN_SECONDS(기본 600초) 안에 로그인한 세션만
    탈퇴할 수 있다.
    """
    require_recent_login(actor, utc_now(), window=timedelta(seconds=settings.recent_login_seconds))
    user = await accounts.require_user(session, actor.user_id)
    await accounts.protect_last_admin(session, user)
    keys = await accounts.delete_account(session, user, actor_id=user.id, ip_address=client.ip)
    await session.commit()
    await files.delete_objects(storage, keys)
