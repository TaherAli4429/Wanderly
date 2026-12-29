from __future__ import annotations

from collections.abc import Generator
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.rate_limiter import rate_limiter
from app.core.security import decode_jwt_token
from app.db.session import get_db_session
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.utils.email import EmailSender, get_email_sender

bearer_scheme = HTTPBearer(auto_error=False)


def get_db() -> Generator[Session, None, None]:
    """Expose scoped transactional SQLAlchemy session dependency."""
    yield from get_db_session()


def get_app_settings() -> Settings:
    """Expose validated application settings."""
    return get_settings()


def get_mail_sender(
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> EmailSender:
    """Provide active email sender abstraction."""
    return get_email_sender(settings)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> User:
    """Authenticate Bearer JWT access token and resolve active database user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError("Authentication required")

    claims = decode_jwt_token(
        token=credentials.credentials,
        expected_type="access",
        settings=settings,
    )
    user = UserRepository(db).get_by_id(claims.user_id)
    if user is None:
        raise UnauthorizedError("User account could not be found")
    if not user.is_active:
        raise ForbiddenError("This account is inactive")
    return user


def require_admin_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Require an authenticated administrator account."""
    if not current_user.is_admin:
        raise ForbiddenError("Administrator access required")
    return current_user


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_login_rate_limit(
    request: Request,
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> None:
    """Apply sliding-window rate limit to login attempts per client IP."""
    rate_limiter.check(
        key=f"login:{_client_ip(request)}",
        max_attempts=settings.rate_limit_login_max_attempts,
        window_seconds=settings.rate_limit_login_window_seconds,
    )


def enforce_password_reset_rate_limit(
    request: Request,
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> None:
    """Apply sliding-window rate limit to password reset requests per client IP."""
    rate_limiter.check(
        key=f"reset:{_client_ip(request)}",
        max_attempts=settings.rate_limit_reset_max_attempts,
        window_seconds=settings.rate_limit_reset_window_seconds,
    )
