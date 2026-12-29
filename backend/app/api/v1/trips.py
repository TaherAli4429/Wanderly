from __future__ import annotations

from typing import Annotated, Literal
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.trip import (
    CreateTripRequest,
    ItineraryActivityRequest,
    ItineraryActivityResponse,
    TripResponse,
    UpdateTripRequest,
)
from app.services.trip_service import TripService

router = APIRouter(prefix="/trips", tags=["Trips"])


@router.get(
    "",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[TripResponse]],
    summary="List authenticated user's trips",
    description="Returns upcoming or past trips owned by the authenticated traveler, including ordered itinerary activities.",
)
def list_trips(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    trip_status: Annotated[
        Literal["upcoming", "past"] | None,
        Query(alias="status"),
    ] = None,
) -> ApiResponse[list[TripResponse]]:
    items = TripService(db).list_trips(current_user, status=trip_status)
    return ApiResponse[list[TripResponse]](
        success=True,
        message="Trips retrieved",
        data=items,
    )


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[TripResponse],
    summary="Create a new trip",
    description="Creates a user-owned trip referencing a catalog destination, adds a Day 1 arrival activity, and emits a trip reminder notification for upcoming trips.",
)
def create_trip(
    payload: CreateTripRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[TripResponse]:
    created = TripService(db).create_trip(current_user, payload)
    return ApiResponse[TripResponse](
        success=True,
        message="Trip created successfully",
        data=created,
    )


@router.get(
    "/{trip_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[TripResponse],
    summary="Get trip details",
    description="Returns a single trip and its ordered day-by-day itinerary if owned by the current user.",
)
def get_trip_detail(
    trip_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[TripResponse]:
    trip = TripService(db).get_trip(current_user, trip_id)
    return ApiResponse[TripResponse](
        success=True,
        message="Trip retrieved",
        data=trip,
    )


@router.put(
    "/{trip_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[TripResponse],
    summary="Update trip details",
    description="Updates title, dates, travelers, budget, or status for an owned trip.",
)
def update_trip(
    trip_id: uuid.UUID,
    payload: UpdateTripRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[TripResponse]:
    updated = TripService(db).update_trip(current_user, trip_id, payload)
    return ApiResponse[TripResponse](
        success=True,
        message="Trip updated successfully",
        data=updated,
    )


@router.delete(
    "/{trip_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Delete a trip",
    description="Deletes an owned trip and cascades deletion to its itinerary items.",
)
def delete_trip(
    trip_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[None]:
    TripService(db).delete_trip(current_user, trip_id)
    return ApiResponse[None](
        success=True,
        message="Trip deleted successfully",
        data=None,
    )


@router.post(
    "/{trip_id}/itinerary",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[ItineraryActivityResponse],
    summary="Add an itinerary activity",
    description="Adds a scheduled activity to an owned trip.",
)
def add_itinerary_activity(
    trip_id: uuid.UUID,
    payload: ItineraryActivityRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[ItineraryActivityResponse]:
    created = TripService(db).add_itinerary_item(current_user, trip_id, payload)
    return ApiResponse[ItineraryActivityResponse](
        success=True,
        message="Activity added to itinerary",
        data=created,
    )


@router.put(
    "/{trip_id}/itinerary/{item_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[ItineraryActivityResponse],
    summary="Update an itinerary activity",
    description="Updates an existing activity inside an owned trip.",
)
def update_itinerary_activity(
    trip_id: uuid.UUID,
    item_id: uuid.UUID,
    payload: ItineraryActivityRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[ItineraryActivityResponse]:
    updated = TripService(db).update_itinerary_item(
        current_user, trip_id, item_id, payload
    )
    return ApiResponse[ItineraryActivityResponse](
        success=True,
        message="Activity updated successfully",
        data=updated,
    )


@router.delete(
    "/{trip_id}/itinerary/{item_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Delete an itinerary activity",
    description="Deletes an activity from an owned trip.",
)
def delete_itinerary_activity(
    trip_id: uuid.UUID,
    item_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[None]:
    TripService(db).delete_itinerary_item(current_user, trip_id, item_id)
    return ApiResponse[None](
        success=True,
        message="Activity deleted successfully",
        data=None,
    )
