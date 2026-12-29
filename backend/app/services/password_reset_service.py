from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import BadRequestError, ForbiddenError
from app.core.security import generate_opaque_token, hash_password, hash_token
from app.repositories.token_repository import TokenRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import ResetPasswordRequest
from app.utils.email import EmailSender


class PasswordResetService:
    """Manages one-time password reset token creation, delivery, and verification."""

    def __init__(
        self,
        session: Session,
        settings: Settings,
        email_sender: EmailSender,
    ) -> None:
        self._session = session
        self._settings = settings
        self._email_sender = email_sender
        self._user_repo = UserRepository(session)
        self._token_repo = TokenRepository(session)

    def request_password_reset(self, normalized_email: str) -> None:
        """
        Issue a reset token if an active account exists and forward it via EmailSender.
        Always completes without leaking whether the account exists.
        """
        user = self._user_repo.get_by_email(normalized_email)
        if user is None or not user.is_active:
            return

        self._token_repo.invalidate_active_password_reset_tokens(user.id)

        raw_token = generate_opaque_token(32)
        expires_at = datetime.now(UTC) + timedelta(
            minutes=self._settings.password_reset_token_expire_minutes
        )
        self._token_repo.create_password_reset_token(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
        self._session.commit()

        self._email_sender.send_password_reset(
            to_email=user.email,
            full_name=user.full_name,
            reset_token=raw_token,
            expires_minutes=self._settings.password_reset_token_expire_minutes,
        )

    def reset_password(self, payload: ResetPasswordRequest) -> None:
        """Validate reset token, update password hash, mark used, and revoke sessions."""
        record = self._token_repo.get_password_reset_token_by_hash(
            hash_token(payload.token)
        )
        if record is None:
            raise BadRequestError("Invalid password reset token")

        if record.used_at is not None:
            raise BadRequestError("This password reset token has already been used")

        if record.expires_at <= datetime.now(UTC):
            raise BadRequestError("Password reset token has expired")

        user = self._user_repo.get_by_id(record.user_id)
        if user is None:
            raise BadRequestError("Invalid password reset token")
        if not user.is_active:
            raise ForbiddenError("This account is inactive")

        new_hash = hash_password(payload.new_password)
        self._user_repo.update_password_hash(user, new_hash)
        self._token_repo.mark_password_reset_used(record)
        self._token_repo.revoke_all_user_refresh_tokens(user.id)
        self._session.commit()
