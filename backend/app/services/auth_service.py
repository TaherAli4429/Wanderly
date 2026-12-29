from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import (
    get_dummy_password_hash,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.favorite_repository import FavoriteRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.trip_repository import TripRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthTokenBundleResponse, LoginRequest, RegisterRequest
from app.schemas.user import UserResponse
from app.services.token_service import TokenService


class AuthService:
    """Handles user registration, login verification, logout, and current-user hydration."""

    def __init__(self, session: Session, settings: Settings) -> None:
        self._session = session
        self._settings = settings
        self._user_repo = UserRepository(session)
        self._favorite_repo = FavoriteRepository(session)
        self._review_repo = ReviewRepository(session)
        self._trip_repo = TripRepository(session)
        self._token_service = TokenService(session, settings)

    def register(self, payload: RegisterRequest) -> AuthTokenBundleResponse:
        """Persist a new traveler account and issue access + refresh tokens."""
        if self._user_repo.exists_by_email(payload.email):
            raise ConflictError("An account with this email already exists")

        now = datetime.now(UTC)
        password_hash = hash_password(payload.password)

        try:
            user = self._user_repo.create(
                full_name=payload.full_name,
                email=payload.email,
                password_hash=password_hash,
                accepted_terms=payload.terms_accepted,
                accepted_terms_version=payload.terms_version,
                terms_accepted_at=now,
            )
            bundle, _ = self._token_service.issue_session_tokens(user)
            self._session.commit()
            return bundle
        except IntegrityError as exc:
            self._session.rollback()
            raise ConflictError("An account with this email already exists") from exc

    def login(self, payload: LoginRequest) -> AuthTokenBundleResponse:
        """Authenticate traveler credentials without leaking account existence."""
        user = self._user_repo.get_by_email(payload.email)
        target_hash = user.password_hash if user is not None else get_dummy_password_hash()

        if not verify_password(payload.password, target_hash) or user is None:
            raise UnauthorizedError("Invalid email or password")

        if not user.is_active:
            raise ForbiddenError("This account is inactive")

        self._user_repo.update_last_login(user)
        bundle, _ = self._token_service.issue_session_tokens(user)
        self._session.commit()
        return bundle

    def refresh(self, raw_refresh_token: str) -> AuthTokenBundleResponse:
        """Rotate refresh token and issue fresh token bundle."""
        return self._token_service.rotate_refresh_token(raw_refresh_token)

    def logout(self, user: User, raw_refresh_token: str | None = None) -> None:
        """Revoke refresh token session on logout."""
        self._token_service.revoke_session(user, raw_refresh_token)

    def get_me(self, user: User) -> UserResponse:
        """Serialize active authenticated user with live saved, review, and trip counts."""
        return UserResponse.model_validate(user).model_copy(
            update={
                "saved_count": self._favorite_repo.count_by_user(user.id),
                "reviews_count": self._review_repo.count_by_user(user.id),
                "trips_count": self._trip_repo.count_by_user(user.id),
            }
        )
