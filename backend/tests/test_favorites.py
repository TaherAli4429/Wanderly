from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from scripts.seed_destinations import seed_destinations
from tests.conftest import register_sample_user


def test_favorites_require_authentication(client: TestClient) -> None:
    assert client.get("/api/v1/favorites").status_code == 401
    assert client.get("/api/v1/favorites/check/dest_1").status_code == 401
    assert client.post("/api/v1/favorites/dest_1").status_code == 401
    assert client.delete("/api/v1/favorites/dest_1").status_code == 401


def test_favorites_crud_idempotency_isolation_and_saved_count(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    user_a = register_sample_user(client, email="fav_a@example.com", full_name="Traveler A")
    user_b = register_sample_user(client, email="fav_b@example.com", full_name="Traveler B")
    hdr_a = {"Authorization": f"Bearer {user_a['accessToken']}"}
    hdr_b = {"Authorization": f"Bearer {user_b['accessToken']}"}

    # Unknown destination returns 404
    assert client.post("/api/v1/favorites/unknown_dest", headers=hdr_a).status_code == 404
    assert client.delete("/api/v1/favorites/unknown_dest", headers=hdr_a).status_code == 404

    # Initially not saved
    chk0 = client.get("/api/v1/favorites/check/dest_1", headers=hdr_a)
    assert chk0.status_code == 200
    assert chk0.json()["data"]["isSaved"] is False

    # Add favorite -> 201 Created
    add1 = client.post("/api/v1/favorites/dest_1", headers=hdr_a)
    assert add1.status_code == 201
    assert add1.json()["data"]["isSaved"] is True
    assert add1.json()["data"]["destinationId"] == "dest_1"

    # Duplicate add -> idempotent 200 OK without duplicate rows
    add_dup = client.post("/api/v1/favorites/dest_1", headers=hdr_a)
    assert add_dup.status_code == 200
    assert add_dup.json()["data"]["isSaved"] is True

    # Live savedCount reflected in /auth/me and /users/me
    assert client.get("/api/v1/auth/me", headers=hdr_a).json()["data"]["savedCount"] == 1
    assert client.get("/api/v1/users/me", headers=hdr_a).json()["data"]["savedCount"] == 1

    # Add second favorite for user A
    assert client.post("/api/v1/favorites/dest_4", headers=hdr_a).status_code == 201
    list_a = client.get("/api/v1/favorites", headers=hdr_a)
    assert list_a.status_code == 200
    assert len(list_a.json()["data"]) == 2
    assert list_a.json()["data"][0]["destination"]["id"] in ("dest_1", "dest_4")

    # User isolation: User B sees 0 favorites and deleting dest_1 does not touch User A
    assert len(client.get("/api/v1/favorites", headers=hdr_b).json()["data"]) == 0
    assert (
        client.get("/api/v1/favorites/check/dest_1", headers=hdr_b).json()["data"]["isSaved"]
        is False
    )
    del_b = client.delete("/api/v1/favorites/dest_1", headers=hdr_b)
    assert del_b.status_code == 200
    assert (
        client.get("/api/v1/favorites/check/dest_1", headers=hdr_a).json()["data"]["isSaved"]
        is True
    )

    # User A removes dest_1 -> savedCount drops to 1
    del_a = client.delete("/api/v1/favorites/dest_1", headers=hdr_a)
    assert del_a.status_code == 200
    assert del_a.json()["data"]["isSaved"] is False
    assert (
        client.get("/api/v1/favorites/check/dest_1", headers=hdr_a).json()["data"]["isSaved"]
        is False
    )
    assert client.get("/api/v1/users/me", headers=hdr_a).json()["data"]["savedCount"] == 1

    # Repeated delete is idempotent 200 OK
    assert client.delete("/api/v1/favorites/dest_1", headers=hdr_a).status_code == 200
