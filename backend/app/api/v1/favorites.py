from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.favorite import FavoriteItemResponse, FavoriteStatusResponse
from app.services.favorite_service import FavoriteService

router = APIRouter(prefix="/favorites", tags=["Favorites"])


@router.get(
    "",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[FavoriteItemResponse]],
    summary="List authenticated user's favorites",
    description="Returns all saved destinations belonging exclusively to the authenticated traveler.",
)
def list_favorites(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[list[FavoriteItemResponse]]:
    favorites = FavoriteService(db).list_favorites(current_user)
    return ApiResponse[list[FavoriteItemResponse]](
        success=True,
        message="Favorites retrieved",
        data=favorites,
    )


@router.get(
    "/check/{destination_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[FavoriteStatusResponse],
    summary="Check whether a destination is favorited",
    description="Checks if the authenticated traveler has saved the given destination.",
)
def check_favorite(
    destination_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[FavoriteStatusResponse]:
    result = FavoriteService(db).check_favorite(current_user, destination_id)
    return ApiResponse[FavoriteStatusResponse](
        success=True,
        message="Favorite status retrieved",
        data=result,
    )


@router.post(
    "/{destination_id}",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[FavoriteStatusResponse],
    summary="Add a destination to favorites",
    description="Saves the destination to the authenticated user's favorites idempotently.",
)
def add_favorite(
    destination_id: str,
    response: Response,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[FavoriteStatusResponse]:
    result, created = FavoriteService(db).add_favorite(current_user, destination_id)
    if not created:
        response.status_code = status.HTTP_200_OK
        message = "Destination is already in favorites"
    else:
        message = "Destination added to favorites"
    return ApiResponse[FavoriteStatusResponse](
        success=True,
        message=message,
        data=result,
    )


@router.delete(
    "/{destination_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[FavoriteStatusResponse],
    summary="Remove a destination from favorites",
    description="Removes the destination from the authenticated user's favorites.",
)
def remove_favorite(
    destination_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[FavoriteStatusResponse]:
    result, removed = FavoriteService(db).remove_favorite(current_user, destination_id)
    message = (
        "Destination removed from favorites"
        if removed
        else "Destination was not in favorites"
    )
    return ApiResponse[FavoriteStatusResponse](
        success=True,
        message=message,
        data=result,
    )
