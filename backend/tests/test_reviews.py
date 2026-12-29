from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User
from scripts.seed_destinations import seed_destinations
from scripts.seed_reviews import seed_reviews
from tests.conftest import register_sample_user


def test_seed_reviews_idempotent_without_fake_users(db_session: Session) -> None:
    seed_destinations(db_session)

    first = seed_reviews(db_session)
    assert first["inserted"] == 7
    assert first["skipped"] == 0
    assert first["total"] == 7
    assert db_session.scalar(select(func.count(User.id))) == 0

    second = seed_reviews(db_session)
    assert second["inserted"] == 0
    assert second["skipped"] == 7
    assert second["total"] == 7


def test_reviews_auth_validation_crud_ownership_and_recalculation(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)
    seed_reviews(db_session)

    # Auth required for protected review endpoints
    assert client.get("/api/v1/reviews/my-reviews").status_code == 401
    assert (
        client.post(
            "/api/v1/reviews",
            json={
                "destinationId": "dest_1",
                "rating": 5,
                "title": "Great trip",
                "comment": "Wonderful scenery and food.",
            },
        ).status_code
        == 401
    )
    assert client.delete("/api/v1/reviews/rev_1").status_code == 401

    # Public reads
    all_res = client.get("/api/v1/reviews")
    assert all_res.status_code == 200
    assert all_res.json()["meta"]["total"] == 7

    dest_res = client.get("/api/v1/reviews/destination/dest_1")
    assert dest_res.status_code == 200
    assert len(dest_res.json()["data"]) == 3
    assert client.get("/api/v1/reviews/destination/no_such_dest").status_code == 404

    user_a = register_sample_user(client, email="rev_a@example.com", full_name="Reviewer A")
    user_b = register_sample_user(client, email="rev_b@example.com", full_name="Reviewer B")
    hdr_a = {"Authorization": f"Bearer {user_a['accessToken']}"}
    hdr_b = {"Authorization": f"Bearer {user_b['accessToken']}"}

    # Validation failures
    assert (
        client.post(
            "/api/v1/reviews",
            headers=hdr_a,
            json={
                "destinationId": "dest_1",
                "rating": 6,
                "title": "Too high",
                "comment": "Rating out of bounds.",
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/reviews",
            headers=hdr_a,
            json={
                "destinationId": "dest_1",
                "rating": 4,
                "title": "Hi",
                "comment": "Valid comment text here.",
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/reviews",
            headers=hdr_a,
            json={
                "destinationId": "missing_dest",
                "rating": 4,
                "title": "Missing place",
                "comment": "Destination should not exist.",
            },
        ).status_code
        == 404
    )

    # Confirm baseline stats on dest_1 after seeding: (5+5+4)/3 = 4.67, count=3
    base_dest = client.get("/api/v1/destinations/dest_1").json()["data"]
    assert base_dest["reviewsCount"] == 3
    assert base_dest["rating"] == 4.67

    # Create review (rating=3) -> atomic update to count=4, rating=(5+5+4+3)/4 = 4.25
    created_res = client.post(
        "/api/v1/reviews",
        headers=hdr_a,
        json={
            "destinationId": "dest_1",
            "rating": 3,
            "title": "Balanced stay",
            "comment": "Beautiful temples though traffic was busy.",
            "travelSeason": "December 2026",
        },
    )
    assert created_res.status_code == 201
    created = created_res.json()["data"]
    review_id = created["id"]
    assert created["userName"] == "Reviewer A"

    updated_dest = client.get("/api/v1/destinations/dest_1").json()["data"]
    assert updated_dest["reviewsCount"] == 4
    assert updated_dest["rating"] == 4.25

    # Live UserResponse.reviewsCount updated
    assert client.get("/api/v1/auth/me", headers=hdr_a).json()["data"]["reviewsCount"] == 1
    assert client.get("/api/v1/users/me", headers=hdr_a).json()["data"]["reviewsCount"] == 1
    assert len(client.get("/api/v1/reviews/my-reviews", headers=hdr_a).json()["data"]) == 1
    assert len(client.get("/api/v1/reviews/my-reviews", headers=hdr_b).json()["data"]) == 0

    # Ownership isolation: cannot delete other user's review or curated seed review
    assert client.delete(f"/api/v1/reviews/{review_id}", headers=hdr_b).status_code == 403
    assert client.delete("/api/v1/reviews/rev_1", headers=hdr_a).status_code == 403
    assert client.delete("/api/v1/reviews/nonexistent_review", headers=hdr_a).status_code == 404

    # Owner deletes review -> stats revert atomically to 3 @ 4.67, reviewsCount -> 0
    del_res = client.delete(f"/api/v1/reviews/{review_id}", headers=hdr_a)
    assert del_res.status_code == 200
    reverted_dest = client.get("/api/v1/destinations/dest_1").json()["data"]
    assert reverted_dest["reviewsCount"] == 3
    assert reverted_dest["rating"] == 4.67
    assert client.get("/api/v1/auth/me", headers=hdr_a).json()["data"]["reviewsCount"] == 0
