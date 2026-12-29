from __future__ import annotations

from datetime import UTC, datetime, timedelta
import secrets
import uuid

import jwt
import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_jwt_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)


def test_argon2_hashing_and_verification() -> None:
    raw = "WanderlySecret2026!"
    hashed = hash_password(raw)

    assert hashed.startswith("$argon2")
    assert raw not in hashed
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False
    assert verify_password(raw, "corrupted-hash") is False


def test_token_hashing_is_deterministic_and_irreversible() -> None:
    raw = generate_opaque_token(32)
    digest_one = hash_token(raw)
    digest_two = hash_token(raw)

    assert len(digest_one) == 64
    assert digest_one == digest_two
    assert raw not in digest_one


def test_access_and_refresh_jwt_roundtrip_and_type_isolation(
    test_settings: Settings,
) -> None:
    user_id = uuid.uuid4()
    family_id = uuid.uuid4()

    access_token, _ = create_access_token(user_id, test_settings)
    refresh_token, _ = create_refresh_token(user_id, family_id, test_settings)

    access_claims = decode_jwt_token(access_token, "access", test_settings)
    assert access_claims.user_id == user_id
    assert access_claims.token_type == "access"

    refresh_claims = decode_jwt_token(refresh_token, "refresh", test_settings)
    assert refresh_claims.user_id == user_id
    assert refresh_claims.family_id == family_id
    assert refresh_claims.token_type == "refresh"

    # Refresh tokens cannot be accepted as Bearer access tokens, and vice versa.
    with pytest.raises(UnauthorizedError):
        decode_jwt_token(refresh_token, "access", test_settings)
    with pytest.raises(UnauthorizedError):
        decode_jwt_token(access_token, "refresh", test_settings)


def test_expired_jwt_is_rejected(test_settings: Settings) -> None:
    expired_payload = {
        "sub": str(uuid.uuid4()),
        "type": "access",
        "jti": str(uuid.uuid4()),
        "iat": int((datetime.now(UTC) - timedelta(hours=2)).timestamp()),
        "exp": int((datetime.now(UTC) - timedelta(minutes=5)).timestamp()),
    }
    expired_token = jwt.encode(
        expired_payload,
        test_settings.jwt_secret_key,
        algorithm=test_settings.jwt_algorithm,
    )

    with pytest.raises(UnauthorizedError, match="expired"):
        decode_jwt_token(expired_token, "access", test_settings)


def test_production_config_rejects_weak_secrets() -> None:
    with pytest.raises(ValidationError):
        Settings(
            app_env="production",
            database_url="postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/wanderly_db",
            jwt_secret_key="REPLACE_WITH_A_SECURE_RANDOM_SECRET",
        )

    valid_prod = Settings(
        app_env="production",
        database_url="postgresql+psycopg://wanderly:real_db_pass_123@db.internal:5432/wanderly_db",
        jwt_secret_key=secrets.token_urlsafe(48),
        cors_origins=["https://wanderly.vercel.app"],
    )
    assert valid_prod.app_env == "production"

    normalized_old = Settings(
        app_env="production",
        database_url="postgres://wanderly:real_db_pass_123@db.internal:5432/wanderly_v2_db",
        jwt_secret_key=secrets.token_urlsafe(48),
        cors_origins=["https://wanderly.vercel.app"],
    )
    assert normalized_old.database_url.startswith("postgresql+psycopg://")

    normalized_pg = Settings(
        app_env="production",
        database_url="postgresql://wanderly:real_db_pass_123@db.internal:5432/wanderly_v2_db",
        jwt_secret_key=secrets.token_urlsafe(48),
        cors_origins=["https://wanderly.vercel.app"],
    )
    assert normalized_pg.database_url.startswith("postgresql+psycopg://")

    with pytest.raises(ValidationError, match="Wildcard CORS_ORIGINS"):
        Settings(
            app_env="production",
            database_url="postgresql://wanderly:real_db_pass_123@db.internal:5432/wanderly_v2_db",
            jwt_secret_key=secrets.token_urlsafe(48),
            cors_origins=["*"],
        )
