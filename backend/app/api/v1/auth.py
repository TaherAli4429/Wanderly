from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Body, Depends, status
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.dependencies import (
    enforce_login_rate_limit,
    enforce_password_reset_rate_limit,
    get_app_settings,
    get_current_user,
    get_db,
    get_mail_sender,
)
from app.models.user import User
from app.schemas.auth import (
    AuthTokenBundleResponse,
    ForgotPasswordRequest,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.schemas.common import ApiResponse
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService
from app.services.password_reset_service import PasswordResetService
from app.utils.email import EmailSender

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED,
    response_model=ApiResponse[AuthTokenBundleResponse],
    summary="Register a new traveler account",
    description="Validates registration details and Terms acceptance, hashes the password with Argon2, persists the user in PostgreSQL, and issues access/refresh tokens.",
)
def register(
    payload: RegisterRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> ApiResponse[AuthTokenBundleResponse]:
    bundle = AuthService(db, settings).register(payload)
    return ApiResponse[AuthTokenBundleResponse](
        success=True,
        message="Account created successfully",
        data=bundle,
    )


@router.post(
    "/login",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[AuthTokenBundleResponse],
    dependencies=[Depends(enforce_login_rate_limit)],
    summary="Log in with email and password",
    description="Authenticates traveler credentials against Argon2 password hashes and issues JWT access and refresh tokens.",
)
def login(
    payload: LoginRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> ApiResponse[AuthTokenBundleResponse]:
    bundle = AuthService(db, settings).login(payload)
    return ApiResponse[AuthTokenBundleResponse](
        success=True,
        message="Login successful",
        data=bundle,
    )


@router.post(
    "/refresh",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[AuthTokenBundleResponse],
    summary="Rotate refresh token",
    description="Validates the refresh token in PostgreSQL, revokes it, detects revoked-token reuse, and issues a new token bundle.",
)
def refresh_tokens(
    payload: RefreshTokenRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> ApiResponse[AuthTokenBundleResponse]:
    bundle = AuthService(db, settings).refresh(payload.refresh_token)
    return ApiResponse[AuthTokenBundleResponse](
        success=True,
        message="Session refreshed",
        data=bundle,
    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Log out and revoke refresh session",
    description="Requires a valid Bearer access token and revokes the user's active refresh session.",
)
def logout(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    payload: Annotated[LogoutRequest | None, Body()] = None,
) -> ApiResponse[None]:
    raw_refresh = payload.refresh_token if payload else None
    AuthService(db, settings).logout(current_user, raw_refresh)
    return ApiResponse[None](
        success=True,
        message="Logged out successfully",
        data=None,
    )


@router.get(
    "/me",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[UserResponse],
    summary="Get authenticated current user",
    description="Retrieves the active user profile from PostgreSQL using the Bearer access token.",
)
def get_me(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> ApiResponse[UserResponse]:
    return ApiResponse[UserResponse](
        success=True,
        message="Authenticated user retrieved",
        data=AuthService(db, settings).get_me(current_user),
    )


@router.post(
    "/forgot-password",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    dependencies=[Depends(enforce_password_reset_rate_limit)],
    summary="Request password reset instructions",
    description="Generates a short-lived hashed reset token and invokes the configured email adapter without disclosing whether the email is registered.",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    email_sender: Annotated[EmailSender, Depends(get_mail_sender)],
) -> ApiResponse[None]:
    PasswordResetService(db, settings, email_sender).request_password_reset(payload.email)
    return ApiResponse[None](
        success=True,
        message="If an account with that email exists, password reset instructions have been prepared.",
        data=None,
    )


@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[None],
    summary="Complete password reset",
    description="Validates a one-time reset token, hashes the new password with Argon2, marks the token used, and revokes existing refresh sessions.",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    email_sender: Annotated[EmailSender, Depends(get_mail_sender)],
) -> ApiResponse[None]:
    PasswordResetService(db, settings, email_sender).reset_password(payload)
    return ApiResponse[None](
        success=True,
        message="Password has been reset successfully. Please log in with your new password.",
        data=None,
    )
