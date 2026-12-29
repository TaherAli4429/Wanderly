from __future__ import annotations

import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.repositories.notification_repository import NotificationRepository
from scripts.seed_destinations import seed_destinations
from tests.conftest import register_sample_user


def test_notifications_require_authentication(client: TestClient) -> None:
    sample_id = str(uuid.uuid4())
    assert client.get("/api/v1/notifications").status_code == 401
    assert client.get("/api/v1/notifications/unread-count").status_code == 401
    assert client.patch("/api/v1/notifications/read-all").status_code == 401
    assert client.patch(f"/api/v1/notifications/{sample_id}/read").status_code == 401
    assert client.delete(f"/api/v1/notifications/{sample_id}").status_code == 401


def test_notifications_category_constraint(
    client: TestClient,
    db_session: Session,
) -> None:
    user = register_sample_user(client, email="notif_chk@example.com")
    user_uuid = uuid.UUID(str(user["user"]["id"]))

    db_session.add(
        Notification(
            user_id=user_uuid,
            category="invalid_category",
            title="Bad category",
            message="Should violate check constraint.",
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_notifications_isolation_unread_read_all_and_delete(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    user_a = register_sample_user(client, email="notif_a@example.com", full_name="Notif A")
    user_b = register_sample_user(client, email="notif_b@example.com", full_name="Notif B")
    hdr_a = {"Authorization": f"Bearer {user_a['accessToken']}"}
    hdr_b = {"Authorization": f"Bearer {user_b['accessToken']}"}

    repo = NotificationRepository(db_session)
    uid_a = uuid.UUID(str(user_a["user"]["id"]))
    uid_b = uuid.UUID(str(user_b["user"]["id"]))

    n1 = repo.create(
        user_id=uid_a,
        category="reminder",
        title="Pack passport",
        message="Check validity before departure.",
        destination_id="dest_1",
    )
    n2 = repo.create(
        user_id=uid_a,
        category="wishlist",
        title="Saved place update",
        message="Dry season window approaching.",
        destination_id="dest_3",
    )
    nb = repo.create(
        user_id=uid_b,
        category="recommendation",
        title="Private pick",
        message="Visible only to user B.",
    )
    db_session.commit()

    # Isolation check on list & unread-count
    list_a = client.get("/api/v1/notifications", headers=hdr_a).json()["data"]
    assert len(list_a) == 2
    assert {item["id"] for item in list_a} == {str(n1.id), str(n2.id)}
    assert (
        client.get("/api/v1/notifications/unread-count", headers=hdr_a).json()["data"][
            "unreadCount"
        ]
        == 2
    )
    assert (
        client.get("/api/v1/notifications/unread-count", headers=hdr_b).json()["data"][
            "unreadCount"
        ]
        == 1
    )

    # Cross-user read/delete blocked with 404
    assert client.patch(f"/api/v1/notifications/{nb.id}/read", headers=hdr_a).status_code == 404
    assert client.delete(f"/api/v1/notifications/{nb.id}", headers=hdr_a).status_code == 404
    assert client.patch("/api/v1/notifications/not-a-uuid/read", headers=hdr_a).status_code == 422

    # Mark one read
    mark_one = client.patch(f"/api/v1/notifications/{n1.id}/read", headers=hdr_a)
    assert mark_one.status_code == 200
    assert mark_one.json()["data"]["isRead"] is True
    assert (
        client.get("/api/v1/notifications/unread-count", headers=hdr_a).json()["data"][
            "unreadCount"
        ]
        == 1
    )
    unread_only = client.get("/api/v1/notifications?unreadOnly=true", headers=hdr_a).json()["data"]
    assert len(unread_only) == 1 and unread_only[0]["id"] == str(n2.id)

    # Mark all read for A (does not affect B)
    mark_all = client.patch("/api/v1/notifications/read-all", headers=hdr_a)
    assert mark_all.status_code == 200
    assert mark_all.json()["data"]["updatedCount"] == 1
    assert (
        client.get("/api/v1/notifications/unread-count", headers=hdr_a).json()["data"][
            "unreadCount"
        ]
        == 0
    )
    assert (
        client.get("/api/v1/notifications/unread-count", headers=hdr_b).json()["data"][
            "unreadCount"
        ]
        == 1
    )

    # Delete owned notification
    assert client.delete(f"/api/v1/notifications/{n1.id}", headers=hdr_a).status_code == 200
    assert client.delete(f"/api/v1/notifications/{n1.id}", headers=hdr_a).status_code == 404
    assert len(client.get("/api/v1/notifications", headers=hdr_a).json()["data"]) == 1
