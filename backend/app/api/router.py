from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import (
    auth,
    bookings,
    destinations,
    favorites,
    health,
    notifications,
    reviews,
    trips,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(destinations.router)
api_router.include_router(favorites.router)
api_router.include_router(reviews.router)
api_router.include_router(notifications.router)
api_router.include_router(trips.router)
api_router.include_router(bookings.router)
