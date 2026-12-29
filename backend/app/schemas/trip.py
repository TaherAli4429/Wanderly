from __future__ import annotations

from datetime import date
import re
from typing import Literal
import uuid

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel

TripStatus = Literal["upcoming", "past"]
ActivityCategory = Literal["stay", "dining", "explore", "transit"]

_TIME_REGEX = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def _validate_time(value: str) -> str:
    cleaned = value.strip()
    if not _TIME_REGEX.match(cleaned):
        raise ValueError("Time must be in 24-hour HH:MM format (e.g. 09:30 or 18:00)")
    return cleaned


class ItineraryActivityRequest(CamelModel):
    """Create or update payload for a single itinerary item."""

    day: int = Field(ge=1, le=365)
    time: str = Field(max_length=16)
    title: str = Field(min_length=2, max_length=180)
    location: str = Field(min_length=2, max_length=180)
    category: ActivityCategory
    notes: str | None = Field(default=None, max_length=1000)

    @field_validator("time")
    @classmethod
    def check_time(cls, value: str) -> str:
        return _validate_time(value)

    @field_validator("title", "location")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Value must be at least 2 characters")
        return cleaned

    @field_validator("notes")
    @classmethod
    def normalize_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None


class ItineraryActivityResponse(CamelModel):
    """Itinerary activity schema matching src/types/index.ts ItineraryActivity."""

    id: uuid.UUID
    day: int
    time: str
    title: str
    location: str
    category: ActivityCategory
    notes: str | None = None


class CreateTripRequest(CamelModel):
    """Payload to create a trip for a catalog destination."""

    destination_id: str = Field(min_length=1, max_length=50)
    title: str = Field(default="", max_length=160)
    start_date: date
    end_date: date
    travelers: int = Field(default=1, ge=1, le=50)
    budget_total: int = Field(default=0, ge=0, le=10_000_000)
    status: TripStatus | None = None

    @field_validator("destination_id")
    @classmethod
    def clean_dest(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Destination ID is required")
        return cleaned

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        return value.strip()

    @model_validator(mode="after")
    def validate_dates(self) -> CreateTripRequest:
        if self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date")
        return self


class UpdateTripRequest(CamelModel):
    """Payload to update an existing trip's metadata."""

    title: str = Field(min_length=2, max_length=160)
    start_date: date
    end_date: date
    travelers: int = Field(ge=1, le=50)
    budget_total: int = Field(ge=0, le=10_000_000)
    status: TripStatus

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Trip title must be at least 2 characters")
        return cleaned

    @model_validator(mode="after")
    def validate_dates(self) -> UpdateTripRequest:
        if self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date")
        return self


class TripResponse(CamelModel):
    """Trip schema matching src/types/index.ts Trip interface."""

    id: uuid.UUID
    destination_id: str | None = None
    destination_name: str
    country: str
    cover_image: str
    title: str
    start_date: date
    end_date: date
    travelers: int
    budget_total: int
    status: TripStatus
    itinerary: list[ItineraryActivityResponse] = Field(default_factory=list)
