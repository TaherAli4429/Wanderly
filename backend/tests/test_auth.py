from __future__ import annotations

from datetime import UTC, datetime, timedelta
import uuid

from fastapi.testclient import TestClient
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_token
from app.models.password_reset_token import PasswordResetToken
from app.models.refresh_token import RefreshToken
from app.models.user import User
from tests.conftest import SpyEmailSender, register_sample_user


def test_health_and_openapi_endpoints(client: TestClient) -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True

    docs = client.get("/api/v1/docs")
    assert docs.status_code == 200

    spec = client.get("/api/v1/openapi.json")
    assert spec.status_code == 200
    assert "/api/v1/auth/login" in spec.json()["paths"]


def test_register_success_and_db_persistence(
    client: TestClient,
    db_session: Session,
) -> None:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": "  John Doe  ",
            "email": "  John.Doe@Example.COM ",
            "password": "SecurePassword123",
            "confirmPassword": "SecurePassword123",
            "termsAccepted": True,
            "termsVersion": "1.0",
        },
    )
    assert res.status_code == 201
    payload = res.json()
    assert payload["success"] is True
    data = payload["data"]
    assert data["accessToken"]
    assert data["refreshToken"]
    user_json = data["user"]
    assert user_json["fullName"] == "John Doe"
    assert user_json["email"] == "john.doe@example.com"
    assert user_json["isActive"] is True
    assert user_json["isVerified"] is False
    assert user_json["tripsCount"] == 0
    assert user_json["savedCount"] == 0
    assert user_json["reviewsCount"] == 0
    assert "passwordHash" not in user_json

    db_user = db_session.scalar(select(User).where(User.email == "john.doe@example.com"))
    assert db_user is not None
    assert db_user.accepted_terms is True
    assert db_user.accepted_terms_version == "1.0"
    assert db_user.terms_accepted_at is not None
    assert db_user.password_hash != "SecurePassword123"


def test_register_duplicate_email_returns_conflict(client: TestClient) -> None:
    register_sample_user(client, email="traveler@example.com")
    res = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": "Duplicate Traveler",
            "email": "TRAVELER@example.com",
            "password": "SecurePassword123",
            "confirmPassword": "SecurePassword123",
            "termsAccepted": True,
            "termsVersion": "1.0",
        },
    )
    assert res.status_code == 409
    assert res.json()["success"] is False


def test_register_validation_failures(client: TestClient) -> None:
    base = {
        "fullName": "Clara Lindqvist",
        "email": "clara@example.com",
        "password": "SecurePassword123",
        "confirmPassword": "SecurePassword123",
        "termsAccepted": True,
    }

    cases = [
        ({**base, "email": "not-an-email"}, 422),
        ({**base, "fullName": ""}, 422),
        ({**base, "password": "short", "confirmPassword": "short"}, 422),
        ({**base, "confirmPassword": "DifferentPassword123"}, 422),
        ({**base, "termsAccepted": False}, 422),
    ]
    for bad_payload, expected_status in cases:
        res = client.post("/api/v1/auth/register", json=bad_payload)
        assert res.status_code == expected_status
        body = res.json()
        assert body["success"] is False
        assert body["data"] is None
        assert isinstance(body["message"], str) and len(body["message"]) > 0


def test_login_flows_and_security(client: TestClient, db_session: Session) -> None:
    register_sample_user(client, email="explorer@example.com", password="SecurePassword123")

    # Normalized email login succeeds
    ok_res = client.post(
        "/api/v1/auth/login",
        json={"email": "  EXPLORER@Example.COM ", "password": "SecurePassword123"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["data"]["accessToken"]

    # Wrong password & unknown email return identical non-leaking 401 message
    wrong_pw = client.post(
        "/api/v1/auth/login",
        json={"email": "explorer@example.com", "password": "WrongPassword999"},
    )
    unknown_email = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "SecurePassword123"},
    )
    assert wrong_pw.status_code == 401
    assert unknown_email.status_code == 401
    assert wrong_pw.json()["message"] == unknown_email.json()["message"]

    # Inactive user rejected with 403
    user = db_session.scalar(select(User).where(User.email == "explorer@example.com"))
    assert user is not None
    user.is_active = False
    db_session.commit()

    inactive_res = client.post(
        "/api/v1/auth/login",
        json={"email": "explorer@example.com", "password": "SecurePassword123"},
    )
    assert inactive_res.status_code == 403


def test_login_rate_limiting(client: TestClient) -> None:
    for _ in range(5):
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "ratelimit@example.com", "password": "WrongPassword1"},
        )
        assert res.status_code == 401

    limited = client.post(
        "/api/v1/auth/login",
        json={"email": "ratelimit@example.com", "password": "WrongPassword1"},
    )
    assert limited.status_code == 429


def test_access_refresh_rotation_reuse_detection_and_logout(
    client: TestClient,
    test_settings: Settings,
    db_session: Session,
) -> None:
    bundle = register_sample_user(client, email="tokens@example.com")
    access_1 = str(bundle["accessToken"])
    refresh_1 = str(bundle["refreshToken"])

    # Valid access token resolves /auth/me
    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {access_1}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["data"]["email"] == "tokens@example.com"

    # Invalid & expired access tokens fail
    assert client.get("/api/v1/auth/me").status_code == 401
    assert (
        client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer invalid.jwt.token"},
        ).status_code
        == 401
    )
    expired_access = jwt.encode(
        {
            "sub": str(bundle["user"]["id"]),
            "type": "access",
            "jti": str(uuid.uuid4()),
            "exp": int((datetime.now(UTC) - timedelta(minutes=1)).timestamp()),
        },
        test_settings.jwt_secret_key,
        algorithm=test_settings.jwt_algorithm,
    )
    assert (
        client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired_access}"},
        ).status_code
        == 401
    )

    # Refresh token rotates cleanly: refresh_1 -> refresh_2
    rot_res = client.post("/api/v1/auth/refresh", json={"refreshToken": refresh_1})
    assert rot_res.status_code == 200
    access_2 = str(rot_res.json()["data"]["accessToken"])
    refresh_2 = str(rot_res.json()["data"]["refreshToken"])
    assert refresh_2 != refresh_1

    # Raw refresh tokens must NEVER be stored directly in database
    raw_match = db_session.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == refresh_2)
    )
    assert raw_match is None
    hashed_match = db_session.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_2))
    )
    assert hashed_match is not None

    # Reuse of revoked refresh_1 triggers family revocation -> blocks refresh_2 too!
    reuse_res = client.post("/api/v1/auth/refresh", json={"refreshToken": refresh_1})
    assert reuse_res.status_code == 401
    family_blocked = client.post("/api/v1/auth/refresh", json={"refreshToken": refresh_2})
    assert family_blocked.status_code == 401

    # Log in fresh and test logout revokes session
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "tokens@example.com", "password": "SecurePassword123"},
    )
    assert login_res.status_code == 200
    access_3 = login_res.json()["data"]["accessToken"]
    refresh_3 = login_res.json()["data"]["refreshToken"]

    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {access_3}"},
        json={"refreshToken": refresh_3},
    )
    assert logout_res.status_code == 200
    after_logout = client.post("/api/v1/auth/refresh", json={"refreshToken": refresh_3})
    assert after_logout.status_code == 401


def test_expired_refresh_token_rejected(
    client: TestClient,
    test_settings: Settings,
) -> None:
    bundle = register_sample_user(client, email="exprefresh@example.com")
    expired_refresh = jwt.encode(
        {
            "sub": str(bundle["user"]["id"]),
            "type": "refresh",
            "family_id": str(uuid.uuid4()),
            "jti": str(uuid.uuid4()),
            "exp": int((datetime.now(UTC) - timedelta(days=1)).timestamp()),
        },
        test_settings.jwt_secret_key,
        algorithm=test_settings.jwt_algorithm,
    )
    res = client.post("/api/v1/auth/refresh", json={"refreshToken": expired_refresh})
    assert res.status_code == 401


def test_password_reset_full_lifecycle(
    client: TestClient,
    db_session: Session,
    spy_email_sender: SpyEmailSender,
) -> None:
    bundle = register_sample_user(client, email="resetme@example.com")
    old_refresh = str(bundle["refreshToken"])

    # Non-existent email returns same constant 200 without creating tokens or sending email
    unknown = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "ghost@example.com"},
    )
    assert unknown.status_code == 200
    assert len(spy_email_sender.sent_resets) == 0

    # Registered email sends reset instruction via EmailSender abstraction (never returned in HTTP body)
    known = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "resetme@example.com"},
    )
    assert known.status_code == 200
    assert known.json()["data"] is None
    assert len(spy_email_sender.sent_resets) == 1
    raw_reset_token = str(spy_email_sender.sent_resets[0]["reset_token"])
    assert raw_reset_token not in known.text

    # Confirm invalid token rejected
    bad_reset = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": "completely-invalid-token",
            "newPassword": "NewPassword456",
            "confirmPassword": "NewPassword456",
        },
    )
    assert bad_reset.status_code == 400

    # Valid reset succeeds, updates password, invalidates old refresh tokens
    ok_reset = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_reset_token,
            "newPassword": "NewPassword456",
            "confirmPassword": "NewPassword456",
        },
    )
    assert ok_reset.status_code == 200

    # Reusing the same reset token fails
    reuse_reset = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_reset_token,
            "newPassword": "AnotherPassword789",
            "confirmPassword": "AnotherPassword789",
        },
    )
    assert reuse_reset.status_code == 400

    # Old refresh session is revoked after password reset
    old_session = client.post("/api/v1/auth/refresh", json={"refreshToken": old_refresh})
    assert old_session.status_code == 401

    # Old password fails, new password works
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "resetme@example.com", "password": "SecurePassword123"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "resetme@example.com", "password": "NewPassword456"},
        ).status_code
        == 200
    )

    # Expired reset token test
    req2 = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "resetme@example.com"},
    )
    assert req2.status_code == 200
    raw_token_2 = str(spy_email_sender.sent_resets[-1]["reset_token"])
    record = db_session.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == hash_token(raw_token_2)
        )
    )
    assert record is not None
    record.expires_at = datetime.now(UTC) - timedelta(minutes=5)
    db_session.commit()

    exp_res = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token_2,
            "newPassword": "ExpiredFlowPassword1",
            "confirmPassword": "ExpiredFlowPassword1",
        },
    )
    assert exp_res.status_code == 400


def test_forgot_password_rate_limiting(client: TestClient) -> None:
    for _ in range(3):
        res = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "someone@example.com"},
        )
        assert res.status_code == 200

    limited = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "someone@example.com"},
    )
    assert limited.status_code == 429

