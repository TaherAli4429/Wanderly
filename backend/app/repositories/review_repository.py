from __future__ import annotations

from datetime import UTC, datetime
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.destination import Destination
from app.models.review import Review


class ReviewRepository:
    """Data access methods for destination reviews and aggregate stat updates."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, review_id: str) -> Review | None:
        return self._session.scalar(select(Review).where(Review.id == review_id))

    def list_reviews(
        self,
        *,
        destination_id: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[Review], int]:
        count_stmt = select(func.count(Review.id))
        data_stmt = select(Review).order_by(Review.created_at.desc(), Review.id.asc())

        if destination_id is not None:
            count_stmt = count_stmt.where(Review.destination_id == destination_id)
            data_stmt = data_stmt.where(Review.destination_id == destination_id)

        total = int(self._session.scalar(count_stmt) or 0)
        offset = (page - 1) * page_size
        items = list(self._session.scalars(data_stmt.offset(offset).limit(page_size)).all())
        return items, total

    def list_by_destination(self, destination_id: str) -> list[Review]:
        stmt = (
            select(Review)
            .where(Review.destination_id == destination_id)
            .order_by(Review.created_at.desc(), Review.id.asc())
        )
        return list(self._session.scalars(stmt).all())

    def list_by_user(self, user_id: uuid.UUID) -> list[Review]:
        stmt = (
            select(Review)
            .where(Review.user_id == user_id)
            .order_by(Review.created_at.desc(), Review.id.asc())
        )
        return list(self._session.scalars(stmt).all())

    def count_by_user(self, user_id: uuid.UUID) -> int:
        return int(
            self._session.scalar(
                select(func.count(Review.id)).where(Review.user_id == user_id)
            )
            or 0
        )

    def create(
        self,
        *,
        review_id: str,
        destination_id: str,
        user_id: uuid.UUID | None,
        user_name: str,
        user_avatar: str | None,
        rating: int,
        title: str,
        comment: str,
        travel_season: str,
        helpful_count: int = 0,
        created_at: datetime | None = None,
    ) -> Review:
        review = Review(
            id=review_id,
            destination_id=destination_id,
            user_id=user_id,
            user_name=user_name,
            user_avatar=user_avatar,
            rating=rating,
            title=title,
            comment=comment,
            travel_season=travel_season,
            helpful_count=helpful_count,
            created_at=created_at or datetime.now(UTC),
        )
        self._session.add(review)
        self._session.flush()
        self._session.refresh(review)
        return review

    def delete(self, review: Review) -> None:
        self._session.delete(review)
        self._session.flush()

    def recalculate_destination_stats(self, destination_id: str) -> tuple[float, int]:
        """Atomically recompute and persist destination rating and reviews_count."""
        row = self._session.execute(
            select(func.count(Review.id), func.avg(Review.rating)).where(
                Review.destination_id == destination_id
            )
        ).one()
        count = int(row[0] or 0)
        avg_rating = round(float(row[1]), 2) if count > 0 and row[1] is not None else 0.0

        self._session.execute(
            update(Destination)
            .where(Destination.id == destination_id)
            .values(
                rating=avg_rating,
                reviews_count=count,
                updated_at=datetime.now(UTC),
            )
        )
        self._session.flush()
        return avg_rating, count
