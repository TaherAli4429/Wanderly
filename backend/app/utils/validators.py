from __future__ import annotations

import re

# Matches frontend LEGACY_EMAIL_REGEX in src/utils/validation.ts
EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


def normalize_email(email: str) -> str:
    """Trim whitespace and normalize email address to lowercase."""
    return email.strip().lower()


def validate_email_format(email: str) -> str:
    """Normalize and validate an email address against Wanderly rules."""
    normalized = normalize_email(email)
    if not normalized:
        raise ValueError("Please enter your email address")
    if not EMAIL_REGEX.match(normalized):
        raise ValueError("Please enter a valid email address")
    return normalized


def validate_full_name(full_name: str) -> str:
    """Normalize and validate a user's full name."""
    cleaned = full_name.strip()
    if not cleaned:
        raise ValueError("Please enter your full name")
    if len(cleaned) < 2:
        raise ValueError("Full name must be at least 2 characters")
    if len(cleaned) > 120:
        raise ValueError("Full name must be at most 120 characters")
    return cleaned


def validate_password_strength(password: str) -> str:
    """Enforce Wanderly's minimum 8-character password requirement."""
    if not password:
        raise ValueError("Please enter a password")
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters")
    if len(password) > 128:
        raise ValueError("Password must be at most 128 characters")
    return password
