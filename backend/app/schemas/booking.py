from __future__ import annotations

from datetime import date, datetime
from typing import Literal
import uuid

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel

PaymentMethod = Literal["cash_on_delivery"]
BookingStatus = Literal["confirmed", "completed", "cancelled"]
PaymentStatus = Literal["pending", "paid"]


class CreateBookingRequest(CamelModel):
    """Checkout request strictly supporting Cash on Delivery (no online payments)."""

    destination_id: str = Field(min_length=1, max_length=50)
    trip_id: uuid.UUID | None = None
    title: str = Field(default="", max_length=160)
    start_date: date
    end_date: date
    travelers: int = Field(default=1, ge=1, le=50)
    payment_method: PaymentMethod = "cash_on_delivery"
    notes: str | None = Field(default=None, max_length=500)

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

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @model_validator(mode="after")
    def validate_dates(self) -> CreateBookingRequest:
        if self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date")
        return self


class BookingResponse(CamelModel):
    """Customer booking record exposed over the API (camelCase)."""

    id: uuid.UUID
    booking_reference: str
    trip_id: uuid.UUID | None = None
    destination_id: str | None = None
    destination_name: str
    country: str
    trip_title: str
    start_date: date
    end_date: date
    travelers: int
    total_amount: int
    currency: str
    payment_method: PaymentMethod
    booking_status: BookingStatus
    payment_status: PaymentStatus
    notes: str | None = None
    completed_at: datetime | None = None
    cash_received_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AdminBookingResponse(BookingResponse):
    """Administrator booking view including customer contact summary."""

    customer_id: uuid.UUID
    customer_name: str
    customer_email: str


class AdminDashboardStatsResponse(CamelModel):
    """Live PostgreSQL aggregate statistics for the admin dashboard."""

    total_bookings: int
    pending_cod_payments: int
    paid_payments: int
    total_cash_collected: int
