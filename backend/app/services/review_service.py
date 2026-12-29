from __future__ import annotations

from datetime import UTC, datetime
import math
import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models.user import User
from app.repositories.destination_repository import DestinationRepository
from app.repositories.review_repository import ReviewRepository
from app.schemas.common import PaginationMeta
from app.schemas.review import CreateReviewRequest, ReviewResponse


class ReviewService:
    """Business logic for destination reviews with atomic aggregate updates."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._review_repo = ReviewRepository(session)
        self._destination_repo = DestinationRepository(session)

    def list_reviews(
        self,
        *,
        destination_id: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> tuple[list[ReviewResponse], PaginationMeta]:
        items, total = self._review_repo.list_reviews(
            destination_id=destination_id,
            page=page,
            page_size=page_size,
        )
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        meta = PaginationMeta(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_prev=page > 1 and total_pages > 0,
        )
        return [ReviewResponse.model_validate(item) for item in items], meta

    def list_by_destination(self, destination_id: str) -> list[ReviewResponse]:
        if not self._destination_repo.exists(destination_id):
            raise NotFoundError("Destination not found")
        items = self._review_repo.list_by_destination(destination_id)
        return [ReviewResponse.model_validate(item) for item in items]

    def list_my_reviews(self, user: User) -> list[ReviewResponse]:
        items = self._review_repo.list_by_user(user.id)
        return [ReviewResponse.model_validate(item) for item in items]

    def create_review(
        self,
        user: User,
        payload: CreateReviewRequest,
    ) -> ReviewResponse:
        if not self._destination_repo.exists(payload.destination_id):
            raise NotFoundError("Destination not found")

        now = datetime.now(UTC)
        season = payload.travel_season or now.strftime("%B %Y")
        review = self._review_repo.create(
            review_id=f"rev_{uuid.uuid4().hex}",
            destination_id=payload.destination_id,
            user_id=user.id,
            user_name=user.full_name,
            user_avatar=user.profile_image,
            rating=payload.rating,
            title=payload.title,
            comment=payload.comment,
            travel_season=season,
            created_at=now,
        )
        self._review_repo.recalculate_destination_stats(payload.destination_id)
        self._session.commit()
        return ReviewResponse.model_validate(review)

    def delete_review(self, user: User, review_id: str) -> None:
        review = self._review_repo.get_by_id(review_id)
        if review is None:
            raise NotFoundError("Review not found")

        if review.user_id is None or review.user_id != user.id:
            raise ForbiddenError("You can only delete your own reviews")

        destination_id = review.destination_id
        self._review_repo.delete(review)
        self._review_repo.recalculate_destination_stats(destination_id)
        self._session.commit()
