from __future__ import annotations

from datetime import UTC, datetime
import uuid

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.logging import get_logger
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_jwt_token,
    hash_token,
)
from app.models.user import User
from app.repositories.favorite_repository import FavoriteRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.token_repository import TokenRepository
from app.repositories.trip_repository import TripRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthTokenBundleResponse
from app.schemas.user import UserResponse

logger = get_logger(__name__)


class TokenService:
    """Manages JWT issuance, refresh token rotation, reuse detection, and revocation."""

    def __init__(self, session: Session, settings: Settings) -> None:
        self._session = session
        self._settings = settings
        self._token_repo = TokenRepository(session)
        self._user_repo = UserRepository(session)
        self._favorite_repo = FavoriteRepository(session)
        self._review_repo = ReviewRepository(session)
        self._trip_repo = TripRepository(session)

    def issue_session_tokens(
        self,
        user: User,
        *,
        family_id: uuid.UUID | None = None,
    ) -> tuple[AuthTokenBundleResponse, uuid.UUID]:
        """Create and persist a new access + refresh token pair."""
        session_family_id = family_id or uuid.uuid4()
        access_token, _ = create_access_token(user.id, self._settings)
        refresh_token, refresh_exp = create_refresh_token(
            user.id, session_family_id, self._settings
        )

        record = self._token_repo.create_refresh_token(
            user_id=user.id,
            family_id=session_family_id,
            token_hash=hash_token(refresh_token),
            expires_at=refresh_exp,
        )

        user_response = UserResponse.model_validate(user).model_copy(
            update={
                "saved_count": self._favorite_repo.count_by_user(user.id),
                "reviews_count": self._review_repo.count_by_user(user.id),
                "trips_count": self._trip_repo.count_by_user(user.id),
            }
        )
        bundle = AuthTokenBundleResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=user_response,
        )
        return bundle, record.id

    def rotate_refresh_token(self, raw_refresh_token: str) -> AuthTokenBundleResponse:
        """Validate, rotate, and detect reuse of refresh tokens safely."""
        claims = decode_jwt_token(
            token=raw_refresh_token,
            expected_type="refresh",
            settings=self._settings,
        )
        token_hash_value = hash_token(raw_refresh_token)
        existing = self._token_repo.get_refresh_token_by_hash(token_hash_value)
        if existing is None:
            raise UnauthorizedError("Invalid refresh token")

        if existing.revoked_at is not None:
            # Refresh token reuse detected -> revoke entire session family immediately.
            revoked_count = self._token_repo.revoke_refresh_family(existing.family_id)
            self._session.commit()
            logger.warning(
                "Detected revoked refresh token reuse for user %s (revoked %d session tokens).",
                existing.user_id,
                revoked_count,
            )
            raise UnauthorizedError("Refresh token has been revoked")

        if existing.expires_at <= datetime.now(UTC):
            self._token_repo.revoke_refresh_token(existing)
            self._session.commit()
            raise UnauthorizedError("Refresh token has expired")

        user = self._user_repo.get_by_id(claims.user_id)
        if user is None:
            self._token_repo.revoke_refresh_family(existing.family_id)
            self._session.commit()
            raise UnauthorizedError("User account could not be found")
        if not user.is_active:
            self._token_repo.revoke_refresh_family(existing.family_id)
            self._session.commit()
            raise ForbiddenError("This account is inactive")

        bundle, new_record_id = self.issue_session_tokens(user, family_id=existing.family_id)
        self._token_repo.revoke_refresh_token(
            existing,
            replaced_by_token_id=new_record_id,
        )
        self._session.commit()
        return bundle

    def revoke_session(self, user: User, raw_refresh_token: str | None = None) -> None:
        """Revoke the current refresh session family or all active sessions for logout."""
        if raw_refresh_token:
            token_hash_value = hash_token(raw_refresh_token)
            existing = self._token_repo.get_refresh_token_by_hash(token_hash_value)
            if existing is not None:
                if existing.user_id != user.id:
                    raise UnauthorizedError("Refresh token does not match current user")
                self._token_repo.revoke_refresh_family(existing.family_id)
                self._session.commit()
                return

        self._token_repo.revoke_all_user_refresh_tokens(user.id)
        self._session.commit()
