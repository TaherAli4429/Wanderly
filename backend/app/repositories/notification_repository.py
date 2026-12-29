from __future__ import annotations

import uuid

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.models.notification import Notification


class NotificationRepository:
    """Data access methods for strictly user-scoped notifications."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_by_user(
        self,
        user_id: uuid.UUID,
        *,
        unread_only: bool = False,
    ) -> list[Notification]:
        stmt = select(Notification).where(Notification.user_id == user_id)
        if unread_only:
            stmt = stmt.where(Notification.is_read.is_(False))
        stmt = stmt.order_by(Notification.created_at.desc())
        return list(self._session.scalars(stmt).all())

    def get_by_id_for_user(
        self,
        notification_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> Notification | None:
        return self._session.scalar(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        )

    def count_unread_by_user(self, user_id: uuid.UUID) -> int:
        return int(
            self._session.scalar(
                select(func.count(Notification.id)).where(
                    Notification.user_id == user_id,
                    Notification.is_read.is_(False),
                )
            )
            or 0
        )

    def create(
        self,
        *,
        user_id: uuid.UUID,
        category: str,
        title: str,
        message: str,
        destination_id: str | None = None,
    ) -> Notification:
        record = Notification(
            user_id=user_id,
            category=category,
            title=title,
            message=message,
            destination_id=destination_id,
            is_read=False,
        )
        self._session.add(record)
        self._session.flush()
        self._session.refresh(record)
        return record

    def mark_read(self, notification: Notification) -> Notification:
        notification.is_read = True
        self._session.add(notification)
        self._session.flush()
        self._session.refresh(notification)
        return notification

    def mark_all_read(self, user_id: uuid.UUID) -> int:
        result = self._session.execute(
            update(Notification)
            .where(
                Notification.user_id == user_id,
                Notification.is_read.is_(False),
            )
            .values(is_read=True)
        )
        return int(result.rowcount or 0)

    def delete_for_user(
        self,
        notification_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> int:
        result = self._session.execute(
            delete(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        )
        return int(result.rowcount or 0)
