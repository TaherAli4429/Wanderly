from __future__ import annotations

from datetime import UTC, date, datetime
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.booking import Booking


class BookingRepository:
    """Data access methods for COD bookings."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create(
        self,
        *,
        booking_reference: str,
        user_id: uuid.UUID,
        trip_id: uuid.UUID | None,
        destination_id: str | None,
        destination_name: str,
        country: str,
        trip_title: str,
        start_date: date,
        end_date: date,
        travelers: int,
        total_amount: int,
        notes: str | None,
    ) -> Booking:
        booking = Booking(
            booking_reference=booking_reference,
            user_id=user_id,
            trip_id=trip_id,
            destination_id=destination_id,
            destination_name=destination_name,
            country=country,
            trip_title=trip_title,
            start_date=start_date,
            end_date=end_date,
            travelers=travelers,
            total_amount=total_amount,
            currency="INR",
            payment_method="cash_on_delivery",
            booking_status="confirmed",
            payment_status="pending",
            notes=notes,
        )
        self._session.add(booking)
        self._session.flush()
        self._session.refresh(booking)
        return booking

    def list_by_user(self, user_id: uuid.UUID) -> list[Booking]:
        stmt = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.created_at.desc())
        )
        return list(self._session.scalars(stmt).all())

    def get_by_id_for_user(
        self,
        booking_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> Booking | None:
        return self._session.scalar(
            select(Booking).where(
                Booking.id == booking_id,
                Booking.user_id == user_id,
            )
        )

    def get_active_for_trip(
        self,
        trip_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> Booking | None:
        return self._session.scalar(
            select(Booking).where(
                Booking.trip_id == trip_id,
                Booking.user_id == user_id,
                Booking.booking_status != "cancelled",
            )
        )

    def get_by_id(self, booking_id: uuid.UUID) -> Booking | None:
        stmt = (
            select(Booking)
            .options(selectinload(Booking.user))
            .where(Booking.id == booking_id)
        )
        return self._session.scalar(stmt)

    def list_all(
        self,
        *,
        payment_status: str | None = None,
    ) -> list[Booking]:
        stmt = select(Booking).options(selectinload(Booking.user))
        if payment_status is not None:
            stmt = stmt.where(Booking.payment_status == payment_status)
        stmt = stmt.order_by(Booking.created_at.desc())
        return list(self._session.scalars(stmt).all())

    def mark_completed(self, booking: Booking) -> Booking:
        now = datetime.now(UTC)
        booking.booking_status = "completed"
        if booking.completed_at is None:
            booking.completed_at = now
        booking.updated_at = now
        self._session.add(booking)
        self._session.flush()
        self._session.refresh(booking)
        return booking

    def get_admin_dashboard_stats(self) -> dict[str, int]:
        total_bookings = int(
            self._session.scalar(select(func.count(Booking.id))) or 0
        )
        pending_cod_payments = int(
            self._session.scalar(
                select(func.count(Booking.id)).where(
                    Booking.booking_status != "cancelled",
                    Booking.payment_status == "pending",
                )
            )
            or 0
        )
        paid_payments = int(
            self._session.scalar(
                select(func.count(Booking.id)).where(
                    Booking.payment_status == "paid",
                )
            )
            or 0
        )
        total_cash_collected = int(
            self._session.scalar(
                select(func.coalesce(func.sum(Booking.total_amount), 0)).where(
                    Booking.payment_status == "paid",
                )
            )
            or 0
        )
        return {
            "total_bookings": total_bookings,
            "pending_cod_payments": pending_cod_payments,
            "paid_payments": paid_payments,
            "total_cash_collected": total_cash_collected,
        }

    def confirm_cash_received(
        self,
        booking: Booking,
        *,
        admin_id: uuid.UUID,
    ) -> Booking:
        now = datetime.now(UTC)
        booking.payment_status = "paid"
        booking.cash_received_at = now
        booking.confirmed_by_admin_id = admin_id
        if booking.booking_status == "confirmed":
            booking.booking_status = "completed"
            if booking.completed_at is None:
                booking.completed_at = now
        booking.updated_at = now
        self._session.add(booking)
        self._session.flush()
        self._session.refresh(booking)
        return booking
