from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.user import ChangePasswordRequest, UpdateProfileRequest, UserResponse
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[UserResponse],
    summary="Get current user profile",
    description="Returns complete profile details compatible with Wanderly's mobile User contract.",
)
def get_my_profile(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[UserResponse]:
    return ApiResponse[UserResponse](
        success=True,
        message="Profile retrieved",
        data=UserService(db).get_profile(current_user),
    )


@router.put(
    "/me",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[UserResponse],
    summary="Update current user profile",
    description="Updates permitted profile fields (fullName, email, homeCity, bio, profileImage) while protecting account flags.",
)
def update_my_profile(
    payload: UpdateProfileRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[UserResponse]:
    updated = UserService(db).update_profile(current_user, payload)
    return ApiResponse[UserResponse](
        success=True,
        message="Profile updated successfully",
        data=updated,
    )


@router.patch(
    "/me/change-password",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Change current user password",
    description="Verifies current password, saves new Argon2 password hash, and revokes existing refresh sessions.",
)
def change_my_password(
    payload: ChangePasswordRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[None]:
    UserService(db).change_password(current_user, payload)
    return ApiResponse[None](
        success=True,
        message="Password updated successfully",
        data=None,
    )
