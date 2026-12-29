from __future__ import annotations

from datetime import UTC, datetime
import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.user import User
from app.repositories.destination_repository import DestinationRepository
from app.repositories.trip_repository import TripRepository
from app.schemas.trip import (
    CreateTripRequest,
    ItineraryActivityRequest,
    ItineraryActivityResponse,
    TripResponse,
    UpdateTripRequest,
)
from app.services.notification_service import NotificationService


class TripService:
    """User-scoped trip planning and day-by-day itinerary service."""

    def __init__(self, session: Session) -> None:
        self._session = session
        self._trip_repo = TripRepository(session)
        self._dest_repo = DestinationRepository(session)
        self._notification_service = NotificationService(session)

    def list_trips(
        self,
        user: User,
        *,
        status: str | None = None,
    ) -> list[TripResponse]:
        items = self._trip_repo.list_by_user(user.id, status=status)
        return [TripResponse.model_validate(item) for item in items]

    def get_trip(self, user: User, trip_id: uuid.UUID) -> TripResponse:
        trip = self._trip_repo.get_by_id_for_user(trip_id, user.id)
        if trip is None:
            raise NotFoundError("Trip not found")
        return TripResponse.model_validate(trip)

    def create_trip(
        self,
        user: User,
        payload: CreateTripRequest,
    ) -> TripResponse:
        destination = self._dest_repo.get_by_id(payload.destination_id)
        if destination is None:
            raise NotFoundError("Destination not found")

        today_utc = datetime.now(UTC).date()
        effective_status = payload.status or (
            "upcoming" if payload.end_date >= today_utc else "past"
        )
        effective_title = payload.title or f"{destination.name} Getaway"

        trip = self._trip_repo.create(
            user_id=user.id,
            destination_id=destination.id,
            destination_name=destination.name,
            country=destination.country,
            cover_image=destination.image_url,
            title=effective_title,
            start_date=payload.start_date,
            end_date=payload.end_date,
            travelers=payload.travelers,
            budget_total=payload.budget_total,
            status=effective_status,
        )

        # Match frontend useTripStore.createTrip default Day 1 arrival activity
        arrival_note = (
            str(destination.travel_tips[0]) if destination.travel_tips else None
        )
        self._trip_repo.add_itinerary_item(
            trip_id=trip.id,
            day=1,
            time="15:00",
            title=f"Arrive & settle in {destination.name}",
            location=destination.country,
            category="stay",
            notes=arrival_note,
        )

        # Emit a real trip reminder notification for upcoming trips atomically
        if effective_status == "upcoming":
            traveler_label = "traveler" if payload.travelers == 1 else "travelers"
            self._notification_service.create_user_notification(
                user_id=user.id,
                category="reminder",
                title=f"Trip planned: {effective_title}",
                message=(
                    f"Your upcoming journey to {destination.name} "
                    f"({payload.start_date.isoformat()} to {payload.end_date.isoformat()}) "
                    f"for {payload.travelers} {traveler_label} is ready in your planner."
                ),
                destination_id=destination.id,
            )

        self._session.commit()
        hydrated = self._trip_repo.get_by_id_for_user(trip.id, user.id)
        assert hydrated is not None
        return TripResponse.model_validate(hydrated)

    def update_trip(
        self,
        user: User,
        trip_id: uuid.UUID,
        payload: UpdateTripRequest,
    ) -> TripResponse:
        trip = self._trip_repo.get_by_id_for_user(trip_id, user.id)
        if trip is None:
            raise NotFoundError("Trip not found")

        self._trip_repo.update(
            trip,
            title=payload.title,
            start_date=payload.start_date,
            end_date=payload.end_date,
            travelers=payload.travelers,
            budget_total=payload.budget_total,
            status=payload.status,
        )
        self._session.commit()
        hydrated = self._trip_repo.get_by_id_for_user(trip.id, user.id)
        assert hydrated is not None
        return TripResponse.model_validate(hydrated)

    def delete_trip(self, user: User, trip_id: uuid.UUID) -> None:
        deleted = self._trip_repo.delete_for_user(trip_id, user.id)
        if deleted == 0:
            raise NotFoundError("Trip not found")
        self._session.commit()

    def add_itinerary_item(
        self,
        user: User,
        trip_id: uuid.UUID,
        payload: ItineraryActivityRequest,
    ) -> ItineraryActivityResponse:
        trip = self._trip_repo.get_by_id_for_user(trip_id, user.id)
        if trip is None:
            raise NotFoundError("Trip not found")

        item = self._trip_repo.add_itinerary_item(
            trip_id=trip.id,
            day=payload.day,
            time=payload.time,
            title=payload.title,
            location=payload.location,
            category=payload.category,
            notes=payload.notes,
        )
        self._session.commit()
        return ItineraryActivityResponse.model_validate(item)

    def update_itinerary_item(
        self,
        user: User,
        trip_id: uuid.UUID,
        item_id: uuid.UUID,
        payload: ItineraryActivityRequest,
    ) -> ItineraryActivityResponse:
        trip = self._trip_repo.get_by_id_for_user(trip_id, user.id)
        if trip is None:
            raise NotFoundError("Trip not found")

        item = self._trip_repo.get_itinerary_item_for_trip(trip.id, item_id)
        if item is None:
            raise NotFoundError("Itinerary activity not found")

        updated = self._trip_repo.update_itinerary_item(
            item,
            day=payload.day,
            time=payload.time,
            title=payload.title,
            location=payload.location,
            category=payload.category,
            notes=payload.notes,
        )
        self._session.commit()
        return ItineraryActivityResponse.model_validate(updated)

    def delete_itinerary_item(
        self,
        user: User,
        trip_id: uuid.UUID,
        item_id: uuid.UUID,
    ) -> None:
        trip = self._trip_repo.get_by_id_for_user(trip_id, user.id)
        if trip is None:
            raise NotFoundError("Trip not found")

        deleted = self._trip_repo.delete_itinerary_item(trip.id, item_id)
        if deleted == 0:
            raise NotFoundError("Itinerary activity not found")
        self._session.commit()
