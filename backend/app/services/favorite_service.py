from __future__ import annotations

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.user import User
from app.repositories.destination_repository import DestinationRepository
from app.repositories.favorite_repository import FavoriteRepository
from app.schemas.favorite import FavoriteItemResponse, FavoriteStatusResponse


class FavoriteService:
    """User-scoped wishlist/favorites service backed by PostgreSQL."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._favorite_repo = FavoriteRepository(session)
        self._destination_repo = DestinationRepository(session)

    def list_favorites(self, user: User) -> list[FavoriteItemResponse]:
        records = self._favorite_repo.list_by_user(user.id)
        return [FavoriteItemResponse.model_validate(record) for record in records]

    def add_favorite(
        self,
        user: User,
        destination_id: str,
    ) -> tuple[FavoriteStatusResponse, bool]:
        """Add destination to user's favorites idempotently. Returns (status, created)."""
        if not self._destination_repo.exists(destination_id):
            raise NotFoundError("Destination not found")

        existing = self._favorite_repo.get_by_user_and_destination(
            user.id, destination_id
        )
        if existing is not None:
            return (
                FavoriteStatusResponse(
                    destination_id=destination_id,
                    is_saved=True,
                    favorite_id=existing.id,
                    created_at=existing.created_at,
                ),
                False,
            )

        try:
            created = self._favorite_repo.create(
                user_id=user.id,
                destination_id=destination_id,
            )
            self._session.commit()
            return (
                FavoriteStatusResponse(
                    destination_id=destination_id,
                    is_saved=True,
                    favorite_id=created.id,
                    created_at=created.created_at,
                ),
                True,
            )
        except IntegrityError:
            self._session.rollback()
            existing = self._favorite_repo.get_by_user_and_destination(
                user.id, destination_id
            )
            if existing is None:
                raise
            return (
                FavoriteStatusResponse(
                    destination_id=destination_id,
                    is_saved=True,
                    favorite_id=existing.id,
                    created_at=existing.created_at,
                ),
                False,
            )

    def remove_favorite(
        self,
        user: User,
        destination_id: str,
    ) -> tuple[FavoriteStatusResponse, bool]:
        """Remove destination from user's favorites. Returns (status, removed)."""
        if not self._destination_repo.exists(destination_id):
            raise NotFoundError("Destination not found")

        deleted_count = self._favorite_repo.delete_by_user_and_destination(
            user_id=user.id,
            destination_id=destination_id,
        )
        self._session.commit()
        return (
            FavoriteStatusResponse(
                destination_id=destination_id,
                is_saved=False,
            ),
            deleted_count > 0,
        )

    def check_favorite(
        self,
        user: User,
        destination_id: str,
    ) -> FavoriteStatusResponse:
        existing = self._favorite_repo.get_by_user_and_destination(
            user.id, destination_id
        )
        if existing is None:
            return FavoriteStatusResponse(
                destination_id=destination_id,
                is_saved=False,
            )
        return FavoriteStatusResponse(
            destination_id=destination_id,
            is_saved=True,
            favorite_id=existing.id,
            created_at=existing.created_at,
        )
