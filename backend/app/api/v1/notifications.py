from __future__ import annotations

from typing import Annotated
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.notification import (
    MarkAllReadResponse,
    NotificationResponse,
    UnreadCountResponse,
)
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get(
    "",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[NotificationResponse]],
    summary="List authenticated user's notifications",
    description="Returns notifications belonging exclusively to the authenticated traveler, newest first.",
)
def list_notifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    unread_only: Annotated[bool, Query(alias="unreadOnly")] = False,
) -> ApiResponse[list[NotificationResponse]]:
    items = NotificationService(db).list_notifications(
        current_user, unread_only=unread_only
    )
    return ApiResponse[list[NotificationResponse]](
        success=True,
        message="Notifications retrieved",
        data=items,
    )


@router.get(
    "/unread-count",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[UnreadCountResponse],
    summary="Get unread notification count",
    description="Returns the number of unread notifications for the authenticated user.",
)
def get_unread_count(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[UnreadCountResponse]:
    result = NotificationService(db).get_unread_count(current_user)
    return ApiResponse[UnreadCountResponse](
        success=True,
        message="Unread count retrieved",
        data=result,
    )


@router.patch(
    "/read-all",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[MarkAllReadResponse],
    summary="Mark all notifications as read",
    description="Marks every unread notification for the authenticated user as read.",
)
def mark_all_notifications_read(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[MarkAllReadResponse]:
    result = NotificationService(db).mark_all_as_read(current_user)
    return ApiResponse[MarkAllReadResponse](
        success=True,
        message="All notifications marked as read",
        data=result,
    )


@router.patch(
    "/{notification_id}/read",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[NotificationResponse],
    summary="Mark a notification as read",
    description="Marks one notification owned by the authenticated user as read.",
)
def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[NotificationResponse]:
    item = NotificationService(db).mark_as_read(current_user, notification_id)
    return ApiResponse[NotificationResponse](
        success=True,
        message="Notification marked as read",
        data=item,
    )


@router.delete(
    "/{notification_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Delete a notification",
    description="Deletes a notification owned by the authenticated user.",
)
def delete_notification(
    notification_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[None]:
    NotificationService(db).delete_notification(current_user, notification_id)
    return ApiResponse[None](
        success=True,
        message="Notification deleted",
        data=None,
    )
