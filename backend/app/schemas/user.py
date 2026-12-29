from __future__ import annotations

from datetime import datetime
import uuid

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel
from app.utils.validators import (
    validate_email_format,
    validate_full_name,
    validate_password_strength,
)


class UserResponse(CamelModel):
    """Public traveler profile matching src/types/index.ts User interface."""

    id: uuid.UUID
    full_name: str
    email: str
    profile_image: str | None = None
    bio: str | None = None
    home_city: str | None = None
    is_active: bool
    is_verified: bool
    is_admin: bool = False
    created_at: datetime
    trips_count: int = 0
    saved_count: int = 0
    reviews_count: int = 0


class UpdateProfileRequest(CamelModel):
    """Editable profile payload excluding protected fields such as isActive or isVerified."""

    full_name: str
    email: str
    home_city: str | None = Field(default=None, max_length=120)
    bio: str | None = Field(default=None, max_length=180)
    profile_image: str | None = Field(default=None, max_length=500)

    @field_validator("full_name")
    @classmethod
    def check_full_name(cls, value: str) -> str:
        return validate_full_name(value)

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return validate_email_format(value)

    @field_validator("home_city", "bio", "profile_image")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None


class ChangePasswordRequest(CamelModel):
    """Authenticated password update payload."""

    current_password: str = Field(min_length=1)
    new_password: str
    confirm_password: str

    @field_validator("current_password")
    @classmethod
    def check_current_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Please enter your current password")
        return value

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def check_passwords_match(self) -> ChangePasswordRequest:
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match")
        if self.new_password == self.current_password:
            raise ValueError("New password must be different from your current password")
        return self
