from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from functools import lru_cache
import hashlib
import secrets
from typing import Literal
import uuid

import jwt
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

from app.core.config import Settings
from app.core.exceptions import UnauthorizedError

_password_hasher = PasswordHash((Argon2Hasher(),))


@dataclass(frozen=True, slots=True)
class TokenClaims:
    """Validated claims extracted from an application JWT."""

    user_id: uuid.UUID
    token_type: Literal["access", "refresh"]
    jti: uuid.UUID
    family_id: uuid.UUID | None
    expires_at: datetime


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored Argon2 hash safely."""
    if not plain_password or not password_hash:
        return False
    try:
        return _password_hasher.verify(plain_password, password_hash)
    except Exception:
        return False


@lru_cache(maxsize=1)
def get_dummy_password_hash() -> str:
    """Cached random Argon2 hash used to mitigate timing leaks for unknown login emails."""
    return hash_password(secrets.token_urlsafe(32))


def generate_opaque_token(num_bytes: int = 32) -> str:
    """Generate a URL-safe cryptographically random token."""
    return secrets.token_urlsafe(num_bytes)


def hash_token(raw_token: str) -> str:
    """Compute hex SHA-256 digest of a raw refresh or password-reset token."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(user_id: uuid.UUID, settings: Settings) -> tuple[str, datetime]:
    """Sign a short-lived JWT access token."""
    if not settings.jwt_secret_key:
        raise RuntimeError("JWT_SECRET_KEY must be set before signing tokens.")

    now = datetime.now(UTC)
    expires_at = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": str(user_id),
        "type": "access",
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, expires_at


def create_refresh_token(
    user_id: uuid.UUID,
    family_id: uuid.UUID,
    settings: Settings,
) -> tuple[str, datetime]:
    """Sign a rotatable refresh JWT tied to a persisted session family."""
    if not settings.jwt_secret_key:
        raise RuntimeError("JWT_SECRET_KEY must be set before signing tokens.")

    now = datetime.now(UTC)
    expires_at = now + timedelta(days=settings.refresh_token_expire_days)
    payload = {
        "sub": str(user_id),
        "type": "refresh",
        "family_id": str(family_id),
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, expires_at


def decode_jwt_token(
    token: str,
    expected_type: Literal["access", "refresh"],
    settings: Settings,
) -> TokenClaims:
    """Decode, verify signature/expiration, and validate token type."""
    if not token:
        raise UnauthorizedError("Authentication token is required")

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "type", "jti", "exp"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Token has expired") from exc
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid authentication token") from exc

    token_type = payload.get("type")
    if token_type != expected_type:
        raise UnauthorizedError("Invalid token type")

    try:
        user_id = uuid.UUID(str(payload["sub"]))
        jti = uuid.UUID(str(payload["jti"]))
        raw_family_id = payload.get("family_id")
        family_id = uuid.UUID(str(raw_family_id)) if raw_family_id else None
        expires_at = datetime.fromtimestamp(int(payload["exp"]), tz=UTC)
    except (ValueError, KeyError, TypeError) as exc:
        raise UnauthorizedError("Malformed authentication token") from exc

    if expected_type == "refresh" and family_id is None:
        raise UnauthorizedError("Malformed refresh token")

    return TokenClaims(
        user_id=user_id,
        token_type=expected_type,
        jti=jti,
        family_id=family_id,
        expires_at=expires_at,
    )
