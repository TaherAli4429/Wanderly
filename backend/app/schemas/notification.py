from __future__ import annotations

from datetime import datetime
from typing import Literal
import uuid

from app.schemas.common import CamelModel

NotificationCategory = Literal["recommendation", "wishlist", "promo", "reminder"]


class NotificationResponse(CamelModel):
    """Notification schema matching src/types/index.ts AppNotification interface."""

    id: uuid.UUID
    user_id: uuid.UUID
    category: NotificationCategory
    title: str
    message: str
    destination_id: str | None = None
    is_read: bool
    created_at: datetime


class UnreadCountResponse(CamelModel):
    unread_count: int


class MarkAllReadResponse(CamelModel):
    updated_count: int
