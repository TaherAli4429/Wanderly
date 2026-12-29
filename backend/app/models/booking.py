from __future__ import annotations

from datetime import UTC, date, datetime
import uuid

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import UTCDateTime


def utc_now() -> datetime:
    return datetime.now(UTC)


class Booking(Base):
    """Persisted Cash-on-Delivery trip booking and payment status record."""

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("end_date >= start_date", name="date_range_valid"),
        CheckConstraint("travelers >= 1", name="travelers_positive"),
        CheckConstraint("total_amount >= 0", name="total_amount_non_negative"),
        CheckConstraint("currency = 'INR'", name="currency_valid"),
        CheckConstraint(
            "payment_method = 'cash_on_delivery'",
            name="payment_method_valid",
        ),
        CheckConstraint(
            "booking_status IN ('confirmed', 'completed', 'cancelled')",
            name="booking_status_valid",
        ),
        CheckConstraint(
            "payment_status IN ('pending', 'paid')",
            name="payment_status_valid",
        ),
        Index("ix_bookings_user_created", "user_id", "created_at"),
        Index("ix_bookings_payment_booking_status", "payment_status", "booking_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    booking_reference: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        unique=True,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    trip_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("trips.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    destination_id: Mapped[str | None] = mapped_column(
        String(50),
        ForeignKey("destinations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    destination_name: Mapped[str] = mapped_column(String(150), nullable=False)
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    trip_title: Mapped[str] = mapped_column(String(160), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    travelers: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    total_amount: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")

    payment_method: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="cash_on_delivery",
    )
    booking_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="confirmed",
        index=True,
    )
    payment_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="pending",
        index=True,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    completed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)
    cash_received_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)
    confirmed_by_admin_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime(), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime(), nullable=False, default=utc_now, onupdate=utc_now
    )

    user: Mapped[User] = relationship(foreign_keys=[user_id])
    confirmed_by_admin: Mapped[User | None] = relationship(
        foreign_keys=[confirmed_by_admin_id]
    )
