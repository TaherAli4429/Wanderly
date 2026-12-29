from __future__ import annotations

from email.message import EmailMessage
import smtplib
from typing import Protocol

from app.core.config import Settings
from app.core.logging import get_logger

logger = get_logger(__name__)


def _mask_email(email: str) -> str:
    """Mask local part of an email address for safe operational logs."""
    local, _, domain = email.partition("@")
    if not domain:
        return "***"
    prefix = local[:2] if len(local) > 2 else local[:1]
    return f"{prefix}***@{domain}"


class EmailSender(Protocol):
    """Abstraction for transactional auth emails."""

    def send_password_reset(
        self,
        *,
        to_email: str,
        full_name: str,
        reset_token: str,
        expires_minutes: int,
    ) -> None: ...


class ConsoleEmailSender:
    """
    Development adapter for password reset emails.
    Logs a non-sensitive development notice without transmitting external mail
    and without exposing raw reset tokens in logs or API responses.
    """

    def send_password_reset(
        self,
        *,
        to_email: str,
        full_name: str,
        reset_token: str,
        expires_minutes: int,
    ) -> None:
        del full_name, reset_token
        logger.info(
            "[DEV EMAIL ADAPTER - NOT SENT VIA SMTP] Password reset instructions prepared for %s "
            "(valid for %d minutes). Configure EMAIL_PROVIDER=smtp for real email delivery.",
            _mask_email(to_email),
            expires_minutes,
        )


class SmtpEmailSender:
    """Production SMTP adapter for transactional emails."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send_password_reset(
        self,
        *,
        to_email: str,
        full_name: str,
        reset_token: str,
        expires_minutes: int,
    ) -> None:
        if not self._settings.smtp_host:
            raise RuntimeError("SMTP_HOST must be configured when EMAIL_PROVIDER=smtp.")

        message = EmailMessage()
        message["Subject"] = f"{self._settings.app_name} Password Reset Request"
        message["From"] = self._settings.smtp_from_email
        message["To"] = to_email
        message.set_content(
            f"Hello {full_name},\n\n"
            f"We received a request to reset your {self._settings.app_name} password.\n"
            f"Use this one-time reset token within {expires_minutes} minutes:\n\n"
            f"{reset_token}\n\n"
            f"If you did not request this, you can safely ignore this message.\n"
        )

        with smtplib.SMTP(self._settings.smtp_host, self._settings.smtp_port, timeout=10) as client:
            if self._settings.smtp_use_tls:
                client.starttls()
            if self._settings.smtp_username:
                client.login(self._settings.smtp_username, self._settings.smtp_password)
            client.send_message(message)


def get_email_sender(settings: Settings) -> EmailSender:
    """Resolve the active email adapter based on environment configuration."""
    if settings.email_provider == "smtp":
        return SmtpEmailSender(settings)
    return ConsoleEmailSender()
