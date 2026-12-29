from __future__ import annotations

import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.favorite import Favorite


class FavoriteRepository:
    """Data access methods for user-scoped favorite destinations."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_user_and_destination(
        self,
        user_id: uuid.UUID,
        destination_id: str,
    ) -> Favorite | None:
        return self._session.scalar(
            select(Favorite).where(
                Favorite.user_id == user_id,
                Favorite.destination_id == destination_id,
            )
        )

    def list_by_user(self, user_id: uuid.UUID) -> list[Favorite]:
        stmt = (
            select(Favorite)
            .options(selectinload(Favorite.destination))
            .where(Favorite.user_id == user_id)
            .order_by(Favorite.created_at.desc())
        )
        return list(self._session.scalars(stmt).all())

    def count_by_user(self, user_id: uuid.UUID) -> int:
        return int(
            self._session.scalar(
                select(func.count(Favorite.id)).where(Favorite.user_id == user_id)
            )
            or 0
        )

    def create(self, *, user_id: uuid.UUID, destination_id: str) -> Favorite:
        favorite = Favorite(user_id=user_id, destination_id=destination_id)
        self._session.add(favorite)
        self._session.flush()
        self._session.refresh(favorite)
        return favorite

    def delete_by_user_and_destination(
        self,
        *,
        user_id: uuid.UUID,
        destination_id: str,
    ) -> int:
        result = self._session.execute(
            delete(Favorite).where(
                Favorite.user_id == user_id,
                Favorite.destination_id == destination_id,
            )
        )
        return int(result.rowcount or 0)
