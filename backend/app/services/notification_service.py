from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.user import User
from app.repositories.notification_repository import NotificationRepository
from app.schemas.notification import (
    MarkAllReadResponse,
    NotificationResponse,
    UnreadCountResponse,
)


class NotificationService:
    """User-scoped notifications service."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._repo = NotificationRepository(session)

    def list_notifications(
        self,
        user: User,
        *,
        unread_only: bool = False,
    ) -> list[NotificationResponse]:
        items = self._repo.list_by_user(user.id, unread_only=unread_only)
        return [NotificationResponse.model_validate(item) for item in items]

    def get_unread_count(self, user: User) -> UnreadCountResponse:
        return UnreadCountResponse(
            unread_count=self._repo.count_unread_by_user(user.id)
        )

    def mark_as_read(
        self,
        user: User,
        notification_id: uuid.UUID,
    ) -> NotificationResponse:
        notification = self._repo.get_by_id_for_user(notification_id, user.id)
        if notification is None:
            raise NotFoundError("Notification not found")
        if not notification.is_read:
            notification = self._repo.mark_read(notification)
            self._session.commit()
        return NotificationResponse.model_validate(notification)

    def mark_all_as_read(self, user: User) -> MarkAllReadResponse:
        updated_count = self._repo.mark_all_read(user.id)
        self._session.commit()
        return MarkAllReadResponse(updated_count=updated_count)

    def delete_notification(
        self,
        user: User,
        notification_id: uuid.UUID,
    ) -> None:
        deleted = self._repo.delete_for_user(notification_id, user.id)
        if deleted == 0:
            raise NotFoundError("Notification not found")
        self._session.commit()

    def create_user_notification(
        self,
        *,
        user_id: uuid.UUID,
        category: str,
        title: str,
        message: str,
        destination_id: str | None = None,
    ) -> None:
        """Create a user-scoped notification inside the caller's active transaction."""
        self._repo.create(
            user_id=user_id,
            category=category,
            title=title,
            message=message,
            destination_id=destination_id,
        )
