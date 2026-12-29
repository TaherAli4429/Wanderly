from __future__ import annotations

from typing import Annotated, Literal
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_admin_user
from app.models.user import User
from app.schemas.booking import (
    AdminBookingResponse,
    AdminDashboardStatsResponse,
    BookingResponse,
    CreateBookingRequest,
)
from app.schemas.common import ApiResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get(
    "",
    response_model=ApiResponse[list[BookingResponse]],
    summary="List my COD bookings",
    description="Returns all Cash on Delivery trip bookings owned by the authenticated user.",
)
def list_my_bookings(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[list[BookingResponse]]:
    items = BookingService(db).list_my_bookings(current_user)
    return ApiResponse(success=True, message="Bookings retrieved", data=items)


@router.get(
    "/admin/stats",
    response_model=ApiResponse[AdminDashboardStatsResponse],
    summary="Admin COD dashboard statistics",
    description="Administrator-only endpoint returning live booking and COD payment aggregates from PostgreSQL.",
)
def get_admin_dashboard_stats(
    _admin: Annotated[User, Depends(require_admin_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[AdminDashboardStatsResponse]:
    stats = BookingService(db).get_admin_dashboard_stats()
    return ApiResponse(success=True, message="Dashboard statistics retrieved", data=stats)


@router.get(
    "/admin/all",
    response_model=ApiResponse[list[AdminBookingResponse]],
    summary="List all customer COD bookings (Admin)",
    description="Administrator-only endpoint listing all Cash on Delivery bookings with optional payment status filter.",
)
def list_all_bookings_admin(
    _admin: Annotated[User, Depends(require_admin_user)],
    db: Annotated[Session, Depends(get_db)],
    payment_status: Annotated[
        Literal["pending", "paid"] | None,
        Query(alias="paymentStatus"),
    ] = None,
) -> ApiResponse[list[AdminBookingResponse]]:
    items = BookingService(db).list_all_bookings_admin(payment_status=payment_status)
    return ApiResponse(success=True, message="Admin bookings retrieved", data=items)


@router.patch(
    "/admin/{booking_id}/confirm-payment",
    response_model=ApiResponse[AdminBookingResponse],
    summary="Confirm cash received (Admin)",
    description="Marks a Cash on Delivery booking as Payment Paid after cash has been collected.",
)
def confirm_cash_payment_admin(
    booking_id: uuid.UUID,
    admin_user: Annotated[User, Depends(require_admin_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[AdminBookingResponse]:
    updated = BookingService(db).confirm_cash_payment_admin(admin_user, booking_id)
    return ApiResponse(
        success=True,
        message="Cash payment confirmed (Payment Paid)",
        data=updated,
    )


@router.post(
    "",
    response_model=ApiResponse[BookingResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create COD booking (Checkout)",
    description="Confirms a Cash on Delivery booking with status Payment Pending. No online payment required.",
)
def create_cod_booking(
    payload: CreateBookingRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[BookingResponse]:
    created = BookingService(db).create_cod_booking(current_user, payload)
    return ApiResponse(
        success=True,
        message="Booking confirmed — Payment Pending (Cash on Delivery)",
        data=created,
    )


@router.get(
    "/{booking_id}",
    response_model=ApiResponse[BookingResponse],
    summary="Get booking details",
)
def get_my_booking(
    booking_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[BookingResponse]:
    booking = BookingService(db).get_my_booking(current_user, booking_id)
    return ApiResponse(success=True, message="Booking retrieved", data=booking)


@router.patch(
    "/{booking_id}/complete",
    response_model=ApiResponse[BookingResponse],
    summary="Mark trip completed",
    description="Moves a confirmed booking to completed while keeping payment pending until cash is confirmed by an admin.",
)
def complete_my_booking(
    booking_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[BookingResponse]:
    updated = BookingService(db).complete_my_booking(current_user, booking_id)
    return ApiResponse(
        success=True,
        message="Trip marked completed — awaiting cash confirmation",
        data=updated,
    )
