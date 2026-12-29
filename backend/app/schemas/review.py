from __future__ import annotations

from datetime import datetime
import uuid

from pydantic import Field, field_validator

from app.schemas.common import CamelModel


class CreateReviewRequest(CamelModel):
    """Payload to submit a traveler review for a destination."""

    destination_id: str = Field(min_length=1, max_length=50)
    rating: int = Field(ge=1, le=5)
    title: str = Field(max_length=150)
    comment: str = Field(max_length=2000)
    travel_season: str | None = Field(default=None, max_length=60)

    @field_validator("destination_id")
    @classmethod
    def clean_destination_id(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Destination ID is required")
        return cleaned

    @field_validator("title")
    @classmethod
    def check_title(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Add a short headline (at least 3 characters)")
        return cleaned

    @field_validator("comment")
    @classmethod
    def check_comment(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 8:
            raise ValueError("Share a bit more detail (at least 8 characters)")
        return cleaned

    @field_validator("travel_season")
    @classmethod
    def clean_season(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None


class ReviewResponse(CamelModel):
    """Review schema matching src/types/index.ts Review interface."""

    id: str
    destination_id: str
    user_id: uuid.UUID | None = None
    user_name: str
    user_avatar: str | None = None
    rating: int
    title: str
    comment: str
    created_at: datetime
    travel_season: str
    helpful_count: int = 0
