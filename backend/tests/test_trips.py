from __future__ import annotations

from datetime import date, timedelta
import uuid

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.trip import TripItineraryItem
from scripts.seed_destinations import seed_destinations
from tests.conftest import register_sample_user


def test_trips_require_authentication(client: TestClient) -> None:
    fake_id = str(uuid.uuid4())
    assert client.get("/api/v1/trips").status_code == 401
    assert client.post("/api/v1/trips", json={}).status_code == 401
    assert client.get(f"/api/v1/trips/{fake_id}").status_code == 401
    assert client.put(f"/api/v1/trips/{fake_id}", json={}).status_code == 401
    assert client.delete(f"/api/v1/trips/{fake_id}").status_code == 401
    assert client.post(f"/api/v1/trips/{fake_id}/itinerary", json={}).status_code == 401
    assert (
        client.put(f"/api/v1/trips/{fake_id}/itinerary/{fake_id}", json={}).status_code
        == 401
    )
    assert (
        client.delete(f"/api/v1/trips/{fake_id}/itinerary/{fake_id}").status_code
        == 401
    )


def test_trips_crud_validation_isolation_itinerary_notification_and_counts(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    user_a = register_sample_user(client, email="trip_a@example.com", full_name="Trip User A")
    user_b = register_sample_user(client, email="trip_b@example.com", full_name="Trip User B")
    hdr_a = {"Authorization": f"Bearer {user_a['accessToken']}"}
    hdr_b = {"Authorization": f"Bearer {user_b['accessToken']}"}

    future_start = (date.today() + timedelta(days=30)).isoformat()
    future_end = (date.today() + timedelta(days=35)).isoformat()
    past_start = (date.today() - timedelta(days=40)).isoformat()
    past_end = (date.today() - timedelta(days=35)).isoformat()

    # Unknown destination -> 404
    assert (
        client.post(
            "/api/v1/trips",
            headers=hdr_a,
            json={
                "destinationId": "missing_dest",
                "title": "Ghost Trip",
                "startDate": future_start,
                "endDate": future_end,
                "travelers": 2,
                "budgetTotal": 1200,
            },
        ).status_code
        == 404
    )

    # Validation errors: inverted dates, 0 travelers, negative budget
    assert (
        client.post(
            "/api/v1/trips",
            headers=hdr_a,
            json={
                "destinationId": "dest_1",
                "startDate": future_end,
                "endDate": future_start,
                "travelers": 2,
                "budgetTotal": 1200,
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/trips",
            headers=hdr_a,
            json={
                "destinationId": "dest_1",
                "startDate": future_start,
                "endDate": future_end,
                "travelers": 0,
                "budgetTotal": 1200,
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/trips",
            headers=hdr_a,
            json={
                "destinationId": "dest_1",
                "startDate": future_start,
                "endDate": future_end,
                "travelers": 2,
                "budgetTotal": -50,
            },
        ).status_code
        == 422
    )

    # Create upcoming trip -> adds Day 1 arrival activity + reminder notification + tripsCount=1
    create_up = client.post(
        "/api/v1/trips",
        headers=hdr_a,
        json={
            "destinationId": "dest_4",
            "title": "Kyoto Spring Journey",
            "startDate": future_start,
            "endDate": future_end,
            "travelers": 2,
            "budgetTotal": 2800,
        },
    )
    assert create_up.status_code == 201
    trip = create_up.json()["data"]
    trip_id = trip["id"]
    assert trip["destinationName"] == "Kyoto"
    assert trip["country"] == "Japan"
    assert trip["status"] == "upcoming"
    assert len(trip["itinerary"]) == 1
    assert trip["itinerary"][0]["time"] == "15:00"
    assert trip["itinerary"][0]["category"] == "stay"

    # Reminder notification emitted for upcoming trip
    notifs_a = client.get("/api/v1/notifications", headers=hdr_a).json()["data"]
    assert len(notifs_a) == 1
    assert notifs_a[0]["category"] == "reminder"
    assert notifs_a[0]["destinationId"] == "dest_4"
    assert len(client.get("/api/v1/notifications", headers=hdr_b).json()["data"]) == 0

    # Create past trip -> no extra reminder notification, status derived as 'past'
    create_past = client.post(
        "/api/v1/trips",
        headers=hdr_a,
        json={
            "destinationId": "dest_1",
            "title": "Bali Autumn Retreat",
            "startDate": past_start,
            "endDate": past_end,
            "travelers": 2,
            "budgetTotal": 1900,
        },
    )
    assert create_past.status_code == 201
    past_trip_id = create_past.json()["data"]["id"]
    assert create_past.json()["data"]["status"] == "past"
    assert len(client.get("/api/v1/notifications", headers=hdr_a).json()["data"]) == 1

    # Live UserResponse.tripsCount == 2
    assert client.get("/api/v1/auth/me", headers=hdr_a).json()["data"]["tripsCount"] == 2
    assert client.get("/api/v1/users/me", headers=hdr_a).json()["data"]["tripsCount"] == 2

    # Status filtering
    upcoming_list = client.get("/api/v1/trips?status=upcoming", headers=hdr_a).json()["data"]
    past_list = client.get("/api/v1/trips?status=past", headers=hdr_a).json()["data"]
    assert len(upcoming_list) == 1 and upcoming_list[0]["id"] == trip_id
    assert len(past_list) == 1 and past_list[0]["id"] == past_trip_id

    # Ownership isolation: User B cannot view, edit, delete, or mutate itinerary
    assert len(client.get("/api/v1/trips", headers=hdr_b).json()["data"]) == 0
    assert client.get(f"/api/v1/trips/{trip_id}", headers=hdr_b).status_code == 404
    assert (
        client.put(
            f"/api/v1/trips/{trip_id}",
            headers=hdr_b,
            json={
                "title": "Hijacked",
                "startDate": future_start,
                "endDate": future_end,
                "travelers": 1,
                "budgetTotal": 100,
                "status": "upcoming",
            },
        ).status_code
        == 404
    )
    assert client.delete(f"/api/v1/trips/{trip_id}", headers=hdr_b).status_code == 404

    # Update trip metadata
    upd = client.put(
        f"/api/v1/trips/{trip_id}",
        headers=hdr_a,
        json={
            "title": "Kyoto Tea & Temples",
            "startDate": future_start,
            "endDate": future_end,
            "travelers": 3,
            "budgetTotal": 3200,
            "status": "upcoming",
        },
    )
    assert upd.status_code == 200
    assert upd.json()["data"]["title"] == "Kyoto Tea & Temples"
    assert upd.json()["data"]["travelers"] == 3

    # Itinerary validation & ordering CRUD
    assert (
        client.post(
            f"/api/v1/trips/{trip_id}/itinerary",
            headers=hdr_a,
            json={
                "day": 1,
                "time": "25:99",
                "title": "Bad time",
                "location": "Gion",
                "category": "dining",
            },
        ).status_code
        == 422
    )
    add_early = client.post(
        f"/api/v1/trips/{trip_id}/itinerary",
        headers=hdr_a,
        json={
            "day": 1,
            "time": "08:30",
            "title": "Morning matcha at Uji",
            "location": "Uji",
            "category": "explore",
            "notes": "Take JR Nara line early.",
        },
    )
    assert add_early.status_code == 201
    act_id = add_early.json()["data"]["id"]

    # Confirm user B cannot modify or delete activity
    assert (
        client.delete(f"/api/v1/trips/{trip_id}/itinerary/{act_id}", headers=hdr_b).status_code
        == 404
    )

    add_day2 = client.post(
        f"/api/v1/trips/{trip_id}/itinerary",
        headers=hdr_a,
        json={
            "day": 2,
            "time": "07:00",
            "title": "Fushimi Inari gates",
            "location": "Fushimi Ward",
            "category": "explore",
        },
    )
    assert add_day2.status_code == 201

    detail = client.get(f"/api/v1/trips/{trip_id}", headers=hdr_a).json()["data"]
    assert [(a["day"], a["time"]) for a in detail["itinerary"]] == [
        (1, "08:30"),
        (1, "15:00"),
        (2, "07:00"),
    ]

    upd_act = client.put(
        f"/api/v1/trips/{trip_id}/itinerary/{act_id}",
        headers=hdr_a,
        json={
            "day": 1,
            "time": "09:00",
            "title": "Private matcha workshop",
            "location": "Uji District",
            "category": "dining",
            "notes": "Confirmed slot.",
        },
    )
    assert upd_act.status_code == 200
    assert upd_act.json()["data"]["time"] == "09:00"
    assert upd_act.json()["data"]["category"] == "dining"

    del_act = client.delete(f"/api/v1/trips/{trip_id}/itinerary/{act_id}", headers=hdr_a)
    assert del_act.status_code == 200
    assert len(client.get(f"/api/v1/trips/{trip_id}", headers=hdr_a).json()["data"]["itinerary"]) == 2

    # Delete trip -> cascades itinerary items in DB & decrements tripsCount
    assert client.delete(f"/api/v1/trips/{trip_id}", headers=hdr_a).status_code == 200
    remaining_items = db_session.scalar(
        select(func.count(TripItineraryItem.id)).where(
            TripItineraryItem.trip_id == uuid.UUID(trip_id)
        )
    )
    assert remaining_items == 0
    assert client.get("/api/v1/auth/me", headers=hdr_a).json()["data"]["tripsCount"] == 1
