from __future__ import annotations

from datetime import UTC, datetime
import uuid

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.password_reset_token import PasswordResetToken
from app.models.refresh_token import RefreshToken


class TokenRepository:
    """Data access methods for refresh_tokens and password_reset_tokens."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create_refresh_token(
        self,
        *,
        user_id: uuid.UUID,
        family_id: uuid.UUID,
        token_hash: str,
        expires_at: datetime,
    ) -> RefreshToken:
        record = RefreshToken(
            user_id=user_id,
            family_id=family_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self._session.add(record)
        self._session.flush()
        return record

    def get_refresh_token_by_hash(self, token_hash: str) -> RefreshToken | None:
        return self._session.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )

    def revoke_refresh_token(
        self,
        record: RefreshToken,
        *,
        replaced_by_token_id: uuid.UUID | None = None,
    ) -> None:
        if record.revoked_at is None:
            record.revoked_at = datetime.now(UTC)
        if replaced_by_token_id is not None:
            record.replaced_by_token_id = replaced_by_token_id
        self._session.add(record)
        self._session.flush()

    def revoke_refresh_family(self, family_id: uuid.UUID) -> int:
        now = datetime.now(UTC)
        result = self._session.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        return int(result.rowcount or 0)

    def revoke_all_user_refresh_tokens(self, user_id: uuid.UUID) -> int:
        now = datetime.now(UTC)
        result = self._session.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        return int(result.rowcount or 0)

    def invalidate_active_password_reset_tokens(self, user_id: uuid.UUID) -> int:
        now = datetime.now(UTC)
        result = self._session.execute(
            update(PasswordResetToken)
            .where(
                PasswordResetToken.user_id == user_id,
                PasswordResetToken.used_at.is_(None),
            )
            .values(used_at=now)
        )
        return int(result.rowcount or 0)

    def create_password_reset_token(
        self,
        *,
        user_id: uuid.UUID,
        token_hash: str,
        expires_at: datetime,
    ) -> PasswordResetToken:
        record = PasswordResetToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self._session.add(record)
        self._session.flush()
        return record

    def get_password_reset_token_by_hash(self, token_hash: str) -> PasswordResetToken | None:
        return self._session.scalar(
            select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        )

    def mark_password_reset_used(self, record: PasswordResetToken) -> None:
        record.used_at = datetime.now(UTC)
        self._session.add(record)
        self._session.flush()
