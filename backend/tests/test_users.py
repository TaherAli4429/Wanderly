from __future__ import annotations

from fastapi.testclient import TestClient

from tests.conftest import register_sample_user


def test_profile_get_update_duplicate_email_and_protected_fields(
    client: TestClient,
) -> None:
    # Unauthorized without token
    assert client.get("/api/v1/users/me").status_code == 401

    user_one = register_sample_user(client, email="alice@example.com", full_name="Alice Vance")
    register_sample_user(client, email="bob@example.com", full_name="Bob Mercer")
    token_one = str(user_one["accessToken"])
    headers = {"Authorization": f"Bearer {token_one}"}

    # Read profile
    get_res = client.get("/api/v1/users/me", headers=headers)
    assert get_res.status_code == 200
    profile = get_res.json()["data"]
    assert profile["fullName"] == "Alice Vance"
    assert profile["email"] == "alice@example.com"
    assert profile["tripsCount"] == 0

    # Update profile while attempting to forge protected fields isActive/isVerified
    update_res = client.put(
        "/api/v1/users/me",
        headers=headers,
        json={
            "fullName": "Alice Wanderly",
            "email": "Alice.Updated@Example.com",
            "homeCity": "Lisbon",
            "bio": "Slow coastlines & espresso.",
            "isVerified": True,
            "isActive": False,
        },
    )
    assert update_res.status_code == 200
    updated = update_res.json()["data"]
    assert updated["fullName"] == "Alice Wanderly"
    assert updated["email"] == "alice.updated@example.com"
    assert updated["homeCity"] == "Lisbon"
    assert updated["bio"] == "Slow coastlines & espresso."
    assert updated["isVerified"] is False
    assert updated["isActive"] is True

    # Duplicate email conflict
    dup_res = client.put(
        "/api/v1/users/me",
        headers=headers,
        json={
            "fullName": "Alice Wanderly",
            "email": "BOB@example.com",
        },
    )
    assert dup_res.status_code == 409


def test_change_password_and_session_revocation(client: TestClient) -> None:
    bundle = register_sample_user(
        client,
        email="pwchange@example.com",
        password="OriginalPassword123",
    )
    access_token = str(bundle["accessToken"])
    refresh_token = str(bundle["refreshToken"])
    headers = {"Authorization": f"Bearer {access_token}"}

    # Wrong current password rejected
    bad_current = client.patch(
        "/api/v1/users/me/change-password",
        headers=headers,
        json={
            "currentPassword": "NotThePassword123",
            "newPassword": "BrandNewPassword456",
            "confirmPassword": "BrandNewPassword456",
        },
    )
    assert bad_current.status_code == 401

    # Valid change succeeds and revokes refresh sessions
    ok_res = client.patch(
        "/api/v1/users/me/change-password",
        headers=headers,
        json={
            "currentPassword": "OriginalPassword123",
            "newPassword": "BrandNewPassword456",
            "confirmPassword": "BrandNewPassword456",
        },
    )
    assert ok_res.status_code == 200

    assert (
        client.post("/api/v1/auth/refresh", json={"refreshToken": refresh_token}).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "pwchange@example.com", "password": "BrandNewPassword456"},
        ).status_code
        == 200
    )
