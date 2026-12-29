from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from scripts.seed_destinations import seed_destinations


def _register_user(client: TestClient, email: str, name: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": name,
            "email": email,
            "password": "StrongPassword123!",
            "confirmPassword": "StrongPassword123!",
            "termsAccepted": True,
            "termsVersion": "1.0",
        },
    )
    assert res.status_code == 201
    token = res.json()["data"]["accessToken"]
    return {"Authorization": f"Bearer {token}"}


def test_cod_bookings_require_authentication(client: TestClient) -> None:
    assert client.get("/api/v1/bookings").status_code == 401
    assert client.get("/api/v1/bookings/admin/all").status_code == 401
    assert client.get("/api/v1/bookings/admin/stats").status_code == 401
    assert (
        client.post(
            "/api/v1/bookings",
            json={
                "destinationId": "dest_1",
                "startDate": "2027-06-01",
                "endDate": "2027-06-05",
                "travelers": 2,
                "paymentMethod": "cash_on_delivery",
            },
        ).status_code
        == 401
    )


def test_cod_booking_full_lifecycle_isolation_and_admin_confirmation(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    # Register customer A, customer B, and an admin user (promoted strictly via DB)
    headers_a = _register_user(client, "cod-a@example.com", "Asha Rao")
    headers_b = _register_user(client, "cod-b@example.com", "Ravi Nair")
    headers_admin = _register_user(client, "cod-admin@example.com", "Admin Desk")

    # Regular users cannot self-escalate isAdmin via profile update
    esc = client.put(
        "/api/v1/users/me",
        headers=headers_a,
        json={
            "fullName": "Asha Rao",
            "email": "cod-a@example.com",
            "isAdmin": True,
        },
    )
    assert esc.status_code == 200
    assert esc.json()["data"]["isAdmin"] is False

    # Promote admin directly in DB (simulating scripts/promote_admin.py)
    admin_row = db_session.scalar(
        select(User).where(User.email == "cod-admin@example.com")
    )
    assert admin_row is not None
    admin_row.is_admin = True
    db_session.commit()

    # Reject non-COD payment method
    bad_method = client.post(
        "/api/v1/bookings",
        headers=headers_a,
        json={
            "destinationId": "dest_1",
            "startDate": "2027-06-01",
            "endDate": "2027-06-05",
            "travelers": 2,
            "paymentMethod": "credit_card",
        },
    )
    assert bad_method.status_code == 422

    # Step 1 & 2 & 3: Create COD booking -> authoritative server INR amount & Payment Pending
    created_res = client.post(
        "/api/v1/bookings",
        headers=headers_a,
        json={
            "destinationId": "dest_1",  # Bali: pricePerPerson = 450
            "title": "Bali Summer COD",
            "startDate": "2027-06-01",
            "endDate": "2027-06-05",
            "travelers": 2,
            "paymentMethod": "cash_on_delivery",
            "notes": "Pay cash at check-in desk",
        },
    )
    assert created_res.status_code == 201
    booking = created_res.json()["data"]
    booking_id = booking["id"]
    assert booking["totalAmount"] == 900  # 450 * 2 computed server-side
    assert booking["currency"] == "INR"
    assert booking["paymentMethod"] == "cash_on_delivery"
    assert booking["bookingStatus"] == "confirmed"
    assert booking["paymentStatus"] == "pending"
    assert booking["bookingReference"].startswith("WDR-")
    assert booking["tripId"] is not None

    # Duplicate active COD booking on the same trip is rejected
    dup = client.post(
        "/api/v1/bookings",
        headers=headers_a,
        json={
            "destinationId": "dest_1",
            "tripId": booking["tripId"],
            "startDate": "2027-06-01",
            "endDate": "2027-06-05",
            "travelers": 2,
            "paymentMethod": "cash_on_delivery",
        },
    )
    assert dup.status_code == 409

    # User isolation: Customer B cannot see or complete Customer A's booking
    assert client.get("/api/v1/bookings", headers=headers_b).json()["data"] == []
    assert client.get(f"/api/v1/bookings/{booking_id}", headers=headers_b).status_code == 404
    assert (
        client.patch(f"/api/v1/bookings/{booking_id}/complete", headers=headers_b).status_code
        == 404
    )

    # Non-admin users cannot access admin list, stats, or confirm cash payment
    assert client.get("/api/v1/bookings/admin/all", headers=headers_a).status_code == 403
    assert client.get("/api/v1/bookings/admin/stats", headers=headers_a).status_code == 403
    assert (
        client.patch(
            f"/api/v1/bookings/admin/{booking_id}/confirm-payment",
            headers=headers_a,
        ).status_code
        == 403
    )

    # Admin cannot confirm cash payment BEFORE trip completion
    early_confirm = client.patch(
        f"/api/v1/bookings/admin/{booking_id}/confirm-payment",
        headers=headers_admin,
    )
    assert early_confirm.status_code == 409

    # Dashboard stats before confirmation
    stats_before = client.get("/api/v1/bookings/admin/stats", headers=headers_admin)
    assert stats_before.status_code == 200
    assert stats_before.json()["data"] == {
        "totalBookings": 1,
        "pendingCodPayments": 1,
        "paidPayments": 0,
        "totalCashCollected": 0,
    }

    # Step 4: Customer marks trip completed -> payment still pending
    comp = client.patch(
        f"/api/v1/bookings/{booking_id}/complete",
        headers=headers_a,
    )
    assert comp.status_code == 200
    assert comp.json()["data"]["bookingStatus"] == "completed"
    assert comp.json()["data"]["paymentStatus"] == "pending"
    assert comp.json()["data"]["completedAt"] is not None

    # Step 5: Admin lists pending bookings and confirms cash received -> Payment Paid
    admin_list = client.get(
        "/api/v1/bookings/admin/all?paymentStatus=pending",
        headers=headers_admin,
    )
    assert admin_list.status_code == 200
    rows = admin_list.json()["data"]
    assert len(rows) == 1
    assert rows[0]["customerEmail"] == "cod-a@example.com"

    confirm = client.patch(
        f"/api/v1/bookings/admin/{booking_id}/confirm-payment",
        headers=headers_admin,
    )
    assert confirm.status_code == 200
    paid = confirm.json()["data"]
    assert paid["paymentStatus"] == "paid"
    assert paid["cashReceivedAt"] is not None

    # Double-confirm rejected
    dup_confirm = client.patch(
        f"/api/v1/bookings/admin/{booking_id}/confirm-payment",
        headers=headers_admin,
    )
    assert dup_confirm.status_code == 409

    # Dashboard stats reflect paid cash collection from PostgreSQL
    stats_after = client.get("/api/v1/bookings/admin/stats", headers=headers_admin)
    assert stats_after.status_code == 200
    assert stats_after.json()["data"] == {
        "totalBookings": 1,
        "pendingCodPayments": 0,
        "paidPayments": 1,
        "totalCashCollected": 900,
    }

    # Customer now sees Payment Paid and received notifications for every step
    mine = client.get(f"/api/v1/bookings/{booking_id}", headers=headers_a)
    assert mine.status_code == 200
    assert mine.json()["data"]["paymentStatus"] == "paid"

    notifs = client.get("/api/v1/notifications", headers=headers_a).json()["data"]
    assert len(notifs) == 3
    titles = [n["title"] for n in notifs]
    assert any("Booking confirmed" in t for t in titles)
    assert any("Trip completed" in t for t in titles)
    assert any("Payment received" in t for t in titles)
