from __future__ import annotations

from datetime import UTC, date, datetime
import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.trip import Trip, TripItineraryItem


class TripRepository:
    """Data access methods for user-owned trips and normalized itinerary items."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list_by_user(
        self,
        user_id: uuid.UUID,
        *,
        status: str | None = None,
    ) -> list[Trip]:
        stmt = (
            select(Trip)
            .options(selectinload(Trip.itinerary))
            .where(Trip.user_id == user_id)
        )
        if status is not None:
            stmt = stmt.where(Trip.status == status)
        stmt = stmt.order_by(Trip.start_date.asc(), Trip.created_at.desc())
        return list(self._session.scalars(stmt).all())

    def get_by_id_for_user(
        self,
        trip_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> Trip | None:
        stmt = (
            select(Trip)
            .options(selectinload(Trip.itinerary))
            .where(Trip.id == trip_id, Trip.user_id == user_id)
        )
        return self._session.scalar(stmt)

    def count_by_user(self, user_id: uuid.UUID) -> int:
        return int(
            self._session.scalar(
                select(func.count(Trip.id)).where(Trip.user_id == user_id)
            )
            or 0
        )

    def create(
        self,
        *,
        user_id: uuid.UUID,
        destination_id: str,
        destination_name: str,
        country: str,
        cover_image: str,
        title: str,
        start_date: date,
        end_date: date,
        travelers: int,
        budget_total: int,
        status: str,
    ) -> Trip:
        trip = Trip(
            user_id=user_id,
            destination_id=destination_id,
            destination_name=destination_name,
            country=country,
            cover_image=cover_image,
            title=title,
            start_date=start_date,
            end_date=end_date,
            travelers=travelers,
            budget_total=budget_total,
            status=status,
        )
        self._session.add(trip)
        self._session.flush()
        self._session.refresh(trip)
        return trip

    def update(
        self,
        trip: Trip,
        *,
        title: str,
        start_date: date,
        end_date: date,
        travelers: int,
        budget_total: int,
        status: str,
    ) -> Trip:
        trip.title = title
        trip.start_date = start_date
        trip.end_date = end_date
        trip.travelers = travelers
        trip.budget_total = budget_total
        trip.status = status
        trip.updated_at = datetime.now(UTC)
        self._session.add(trip)
        self._session.flush()
        self._session.refresh(trip)
        return trip

    def delete_for_user(self, trip_id: uuid.UUID, user_id: uuid.UUID) -> int:
        trip = self.get_by_id_for_user(trip_id, user_id)
        if trip is None:
            return 0
        self._session.delete(trip)
        self._session.flush()
        return 1

    def add_itinerary_item(
        self,
        *,
        trip_id: uuid.UUID,
        day: int,
        time: str,
        title: str,
        location: str,
        category: str,
        notes: str | None = None,
    ) -> TripItineraryItem:
        item = TripItineraryItem(
            trip_id=trip_id,
            day=day,
            time=time,
            title=title,
            location=location,
            category=category,
            notes=notes,
        )
        self._session.add(item)
        self._session.flush()
        self._session.refresh(item)
        return item

    def get_itinerary_item_for_trip(
        self,
        trip_id: uuid.UUID,
        item_id: uuid.UUID,
    ) -> TripItineraryItem | None:
        return self._session.scalar(
            select(TripItineraryItem).where(
                TripItineraryItem.id == item_id,
                TripItineraryItem.trip_id == trip_id,
            )
        )

    def update_itinerary_item(
        self,
        item: TripItineraryItem,
        *,
        day: int,
        time: str,
        title: str,
        location: str,
        category: str,
        notes: str | None = None,
    ) -> TripItineraryItem:
        item.day = day
        item.time = time
        item.title = title
        item.location = location
        item.category = category
        item.notes = notes
        item.updated_at = datetime.now(UTC)
        self._session.add(item)
        self._session.flush()
        self._session.refresh(item)
        return item

    def delete_itinerary_item(
        self,
        trip_id: uuid.UUID,
        item_id: uuid.UUID,
    ) -> int:
        result = self._session.execute(
            delete(TripItineraryItem).where(
                TripItineraryItem.id == item_id,
                TripItineraryItem.trip_id == trip_id,
            )
        )
        return int(result.rowcount or 0)
