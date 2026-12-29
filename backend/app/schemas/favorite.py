from __future__ import annotations

from datetime import datetime
import uuid

from app.schemas.common import CamelModel
from app.schemas.destination import DestinationResponse


class FavoriteItemResponse(CamelModel):
    """Saved destination item belonging to the authenticated user."""

    id: uuid.UUID
    destination_id: str
    created_at: datetime
    destination: DestinationResponse


class FavoriteStatusResponse(CamelModel):
    """Favorite toggle/check contract aligned with travelCatalogApi.ts."""

    destination_id: str
    is_saved: bool
    favorite_id: uuid.UUID | None = None
    created_at: datetime | None = None
