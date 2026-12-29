from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse, PaginatedApiResponse
from app.schemas.review import CreateReviewRequest, ReviewResponse
from app.services.review_service import ReviewService

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.get(
    "",
    status_code=status.HTTP_200_OK,
    response_model=PaginatedApiResponse[list[ReviewResponse]],
    summary="List destination reviews",
    description="Returns traveler reviews ordered newest first with optional destination filter and pagination.",
)
def list_reviews(
    db: Annotated[Session, Depends(get_db)],
    destination_id: Annotated[str | None, Query(alias="destinationId", max_length=50)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=100)] = 50,
) -> PaginatedApiResponse[list[ReviewResponse]]:
    items, meta = ReviewService(db).list_reviews(
        destination_id=destination_id,
        page=page,
        page_size=page_size,
    )
    return PaginatedApiResponse[list[ReviewResponse]](
        success=True,
        message="Reviews retrieved",
        data=items,
        meta=meta,
    )


@router.get(
    "/my-reviews",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[ReviewResponse]],
    summary="List authenticated user's reviews",
    description="Returns reviews authored by the currently authenticated traveler.",
)
def list_my_reviews(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[list[ReviewResponse]]:
    items = ReviewService(db).list_my_reviews(current_user)
    return ApiResponse[list[ReviewResponse]](
        success=True,
        message="Your reviews retrieved",
        data=items,
    )


@router.get(
    "/destination/{destination_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[ReviewResponse]],
    summary="List reviews for a destination",
    description="Returns all reviews for the given destination ordered newest first.",
)
def list_reviews_by_destination(
    destination_id: str,
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[list[ReviewResponse]]:
    items = ReviewService(db).list_by_destination(destination_id)
    return ApiResponse[list[ReviewResponse]](
        success=True,
        message="Destination reviews retrieved",
        data=items,
    )


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[ReviewResponse],
    summary="Submit a destination review",
    description="Creates a review for the authenticated user and atomically updates destination rating and review count.",
)
def create_review(
    payload: CreateReviewRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[ReviewResponse]:
    created = ReviewService(db).create_review(current_user, payload)
    return ApiResponse[ReviewResponse](
        success=True,
        message="Review submitted successfully",
        data=created,
    )


@router.delete(
    "/{review_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Delete an owned review",
    description="Deletes a review authored by the current user and atomically recalculates destination stats.",
)
def delete_review(
    review_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[None]:
    ReviewService(db).delete_review(current_user, review_id)
    return ApiResponse[None](
        success=True,
        message="Review deleted successfully",
        data=None,
    )
