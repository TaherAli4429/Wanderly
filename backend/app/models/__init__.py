"""SQLAlchemy ORM models registered with Base.metadata."""

from app.models.booking import Booking
from app.models.destination import Destination
from app.models.favorite import Favorite
from app.models.notification import Notification
from app.models.password_reset_token import PasswordResetToken
from app.models.refresh_token import RefreshToken
from app.models.review import Review
from app.models.trip import Trip, TripItineraryItem
from app.models.user import User

__all__ = [
    "User",
    "RefreshToken",
    "PasswordResetToken",
    "Destination",
    "Favorite",
    "Review",
    "Notification",
    "Trip",
    "TripItineraryItem",
    "Booking",
]
