from __future__ import annotations

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.repositories.favorite_repository import FavoriteRepository
from app.repositories.review_repository import ReviewRepository
from app.repositories.token_repository import TokenRepository
from app.repositories.trip_repository import TripRepository
from app.repositories.user_repository import UserRepository
from app.schemas.user import ChangePasswordRequest, UpdateProfileRequest, UserResponse


class UserService:
    """Manages authenticated user profile reads, safe updates, and password changes."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._user_repo = UserRepository(session)
        self._token_repo = TokenRepository(session)
        self._favorite_repo = FavoriteRepository(session)
        self._review_repo = ReviewRepository(session)
        self._trip_repo = TripRepository(session)

    def get_profile(self, user: User) -> UserResponse:
        return UserResponse.model_validate(user).model_copy(
            update={
                "saved_count": self._favorite_repo.count_by_user(user.id),
                "reviews_count": self._review_repo.count_by_user(user.id),
                "trips_count": self._trip_repo.count_by_user(user.id),
            }
        )

    def update_profile(
        self,
        user: User,
        payload: UpdateProfileRequest,
    ) -> UserResponse:
        """Update permitted profile fields while preserving protected flags."""
        if self._user_repo.exists_by_email(payload.email, exclude_user_id=user.id):
            raise ConflictError("An account with this email already exists")

        try:
            updated = self._user_repo.update_profile(
                user,
                full_name=payload.full_name,
                email=payload.email,
                home_city=payload.home_city,
                bio=payload.bio,
                profile_image=payload.profile_image,
            )
            self._session.commit()
            return self.get_profile(updated)
        except IntegrityError as exc:
            self._session.rollback()
            raise ConflictError("An account with this email already exists") from exc

    def change_password(self, user: User, payload: ChangePasswordRequest) -> None:
        """Verify current password, store new Argon2 hash, and revoke existing sessions."""
        if not verify_password(payload.current_password, user.password_hash):
            raise UnauthorizedError("Current password is incorrect")

        new_hash = hash_password(payload.new_password)
        self._user_repo.update_password_hash(user, new_hash)
        self._token_repo.revoke_all_user_refresh_tokens(user.id)
        self._session.commit()
