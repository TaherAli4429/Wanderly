from __future__ import annotations

from datetime import UTC, datetime
import secrets
import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models.booking import Booking
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.destination_repository import DestinationRepository
from app.repositories.trip_repository import TripRepository
from app.schemas.booking import (
    AdminBookingResponse,
    AdminDashboardStatsResponse,
    BookingResponse,
    CreateBookingRequest,
)
from app.services.notification_service import NotificationService


def _format_inr(amount: int) -> str:
    """Format an integer amount using Indian number grouping with ₹ symbol."""
    value = max(0, int(amount))
    s = str(value)
    if len(s) <= 3:
        return f"₹{s}"
    last3 = s[-3:]
    rest = s[:-3]
    groups: list[str] = []
    while len(rest) > 2:
        groups.insert(0, rest[-2:])
        rest = rest[:-2]
    if rest:
        groups.insert(0, rest)
    return f"₹{','.join(groups)},{last3}"


def _generate_booking_ref() -> str:
    return f"WDR-{secrets.token_hex(4).upper()}"


def _to_admin_response(booking: Booking) -> AdminBookingResponse:
    return AdminBookingResponse(
        id=booking.id,
        booking_reference=booking.booking_reference,
        trip_id=booking.trip_id,
        destination_id=booking.destination_id,
        destination_name=booking.destination_name,
        country=booking.country,
        trip_title=booking.trip_title,
        start_date=booking.start_date,
        end_date=booking.end_date,
        travelers=booking.travelers,
        total_amount=booking.total_amount,
        currency=booking.currency,
        payment_method=booking.payment_method,  # type: ignore[arg-type]
        booking_status=booking.booking_status,  # type: ignore[arg-type]
        payment_status=booking.payment_status,  # type: ignore[arg-type]
        notes=booking.notes,
        completed_at=booking.completed_at,
        cash_received_at=booking.cash_received_at,
        created_at=booking.created_at,
        updated_at=booking.updated_at,
        customer_id=booking.user_id,
        customer_name=booking.user.full_name,
        customer_email=booking.user.email,
    )


class BookingService:
    """Cash on Delivery (COD) trip booking lifecycle and admin payment confirmation."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._booking_repo = BookingRepository(session)
        self._dest_repo = DestinationRepository(session)
        self._trip_repo = TripRepository(session)
        self._notification_service = NotificationService(session)

    def list_my_bookings(self, user: User) -> list[BookingResponse]:
        rows = self._booking_repo.list_by_user(user.id)
        return [BookingResponse.model_validate(row) for row in rows]

    def get_my_booking(self, user: User, booking_id: uuid.UUID) -> BookingResponse:
        booking = self._booking_repo.get_by_id_for_user(booking_id, user.id)
        if booking is None:
            raise NotFoundError("Booking not found")
        return BookingResponse.model_validate(booking)

    def create_cod_booking(
        self,
        user: User,
        payload: CreateBookingRequest,
    ) -> BookingResponse:
        destination = self._dest_repo.get_by_id(payload.destination_id)
        if destination is None:
            raise NotFoundError("Destination not found")

        linked_trip_id: uuid.UUID | None = None
        effective_title = payload.title or f"{destination.name} Escape"
        # Authoritative server-side INR total (prevents client-side price tampering)
        total_amount = int(destination.price_per_person) * int(payload.travelers)

        if payload.trip_id is not None:
            existing_trip = self._trip_repo.get_by_id_for_user(payload.trip_id, user.id)
            if existing_trip is None:
                raise NotFoundError("Trip not found")
            active_booking = self._booking_repo.get_active_for_trip(
                existing_trip.id, user.id
            )
            if active_booking is not None:
                raise ConflictError("This trip already has an active Cash on Delivery booking.")
            linked_trip_id = existing_trip.id
            effective_title = payload.title or existing_trip.title
        else:
            today_utc = datetime.now(UTC).date()
            trip_status = "upcoming" if payload.end_date >= today_utc else "past"
            created_trip = self._trip_repo.create(
                user_id=user.id,
                destination_id=destination.id,
                destination_name=destination.name,
                country=destination.country,
                cover_image=destination.image_url,
                title=effective_title,
                start_date=payload.start_date,
                end_date=payload.end_date,
                travelers=payload.travelers,
                budget_total=total_amount,
                status=trip_status,
            )
            arrival_note = (
                str(destination.travel_tips[0]) if destination.travel_tips else None
            )
            self._trip_repo.add_itinerary_item(
                trip_id=created_trip.id,
                day=1,
                time="15:00",
                title=f"Arrive & settle in {destination.name}",
                location=destination.country,
                category="stay",
                notes=arrival_note,
            )
            linked_trip_id = created_trip.id

        booking = self._booking_repo.create(
            booking_reference=_generate_booking_ref(),
            user_id=user.id,
            trip_id=linked_trip_id,
            destination_id=destination.id,
            destination_name=destination.name,
            country=destination.country,
            trip_title=effective_title,
            start_date=payload.start_date,
            end_date=payload.end_date,
            travelers=payload.travelers,
            total_amount=total_amount,
            notes=payload.notes,
        )

        self._notification_service.create_user_notification(
            user_id=user.id,
            category="reminder",
            title=f"Booking confirmed: {effective_title}",
            message=(
                f"Ref {booking.booking_reference} • Cash on Delivery • "
                f"{_format_inr(total_amount)} Payment Pending."
            ),
            destination_id=destination.id,
        )

        self._session.commit()
        return BookingResponse.model_validate(booking)

    def complete_my_booking(
        self,
        user: User,
        booking_id: uuid.UUID,
    ) -> BookingResponse:
        booking = self._booking_repo.get_by_id_for_user(booking_id, user.id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.booking_status == "cancelled":
            raise ConflictError("Cancelled bookings cannot be completed.")
        if booking.booking_status == "completed":
            return BookingResponse.model_validate(booking)

        updated = self._booking_repo.mark_completed(booking)

        if updated.trip_id is not None:
            trip = self._trip_repo.get_by_id_for_user(updated.trip_id, user.id)
            if trip is not None and trip.status != "past":
                self._trip_repo.update(
                    trip,
                    title=trip.title,
                    start_date=trip.start_date,
                    end_date=trip.end_date,
                    travelers=trip.travelers,
                    budget_total=trip.budget_total,
                    status="past",
                )

        if updated.payment_status == "pending":
            self._notification_service.create_user_notification(
                user_id=user.id,
                category="reminder",
                title=f"Trip completed: {updated.trip_title}",
                message=(
                    f"Please pay {_format_inr(updated.total_amount)} in cash "
                    f"(Ref {updated.booking_reference}). Awaiting admin confirmation."
                ),
                destination_id=updated.destination_id,
            )

        self._session.commit()
        return BookingResponse.model_validate(updated)

    def list_all_bookings_admin(
        self,
        *,
        payment_status: str | None = None,
    ) -> list[AdminBookingResponse]:
        rows = self._booking_repo.list_all(payment_status=payment_status)
        return [_to_admin_response(row) for row in rows]

    def get_admin_dashboard_stats(self) -> AdminDashboardStatsResponse:
        stats = self._booking_repo.get_admin_dashboard_stats()
        return AdminDashboardStatsResponse(**stats)

    def confirm_cash_payment_admin(
        self,
        admin: User,
        booking_id: uuid.UUID,
    ) -> AdminBookingResponse:
        booking = self._booking_repo.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.booking_status == "cancelled":
            raise ConflictError("Cannot confirm payment for a cancelled booking.")
        if booking.booking_status != "completed":
            raise ConflictError(
                "Trip must be marked completed before confirming cash payment."
            )
        if booking.payment_status == "paid":
            raise ConflictError("Cash payment has already been confirmed.")

        updated = self._booking_repo.confirm_cash_received(
            booking,
            admin_id=admin.id,
        )

        if updated.trip_id is not None:
            trip = self._trip_repo.get_by_id_for_user(updated.trip_id, updated.user_id)
            if trip is not None and trip.status != "past":
                self._trip_repo.update(
                    trip,
                    title=trip.title,
                    start_date=trip.start_date,
                    end_date=trip.end_date,
                    travelers=trip.travelers,
                    budget_total=trip.budget_total,
                    status="past",
                )

        self._notification_service.create_user_notification(
            user_id=updated.user_id,
            category="reminder",
            title=f"Payment received: {updated.trip_title}",
            message=(
                f"Cash payment of {_format_inr(updated.total_amount)} confirmed "
                f"(Ref {updated.booking_reference}). Status: Payment Paid."
            ),
            destination_id=updated.destination_id,
        )

        self._session.commit()
        hydrated = self._booking_repo.get_by_id(updated.id)
        assert hydrated is not None
        return _to_admin_response(hydrated)
