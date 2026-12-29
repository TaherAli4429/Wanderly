from __future__ import annotations

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel
from app.schemas.user import UserResponse
from app.utils.validators import (
    validate_email_format,
    validate_full_name,
    validate_password_strength,
)


class RegisterRequest(CamelModel):
    """Registration payload preserving frontend validation and terms acceptance."""

    full_name: str
    email: str
    password: str
    confirm_password: str
    terms_accepted: bool
    terms_version: str = Field(default="1.0", min_length=1, max_length=32)

    @field_validator("full_name")
    @classmethod
    def check_full_name(cls, value: str) -> str:
        return validate_full_name(value)

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return validate_email_format(value)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return validate_password_strength(value)

    @field_validator("terms_accepted")
    @classmethod
    def check_terms(cls, value: bool) -> bool:
        if value is not True:
            raise ValueError("Please accept the Terms & Conditions to proceed")
        return value

    @model_validator(mode="after")
    def check_passwords_match(self) -> RegisterRequest:
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class LoginRequest(CamelModel):
    """Credential login payload."""

    email: str
    password: str

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return validate_email_format(value)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Please enter your password")
        return value


class RefreshTokenRequest(CamelModel):
    """Refresh token rotation payload."""

    refresh_token: str = Field(min_length=1)


class LogoutRequest(CamelModel):
    """Optional refresh token passed during logout to revoke the active session."""

    refresh_token: str | None = None


class ForgotPasswordRequest(CamelModel):
    """Forgot-password email request payload."""

    email: str

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return validate_email_format(value)


class ResetPasswordRequest(CamelModel):
    """Complete password reset using a valid one-time token."""

    token: str = Field(min_length=1)
    new_password: str
    confirm_password: str

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def check_passwords_match(self) -> ResetPasswordRequest:
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class AuthTokenBundleResponse(CamelModel):
    """Token bundle returned on registration, login, and refresh."""

    access_token: str
    refresh_token: str
    user: UserResponse
