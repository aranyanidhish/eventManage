"""
Unit tests for the bookings router  (/api/v1/bookings/*)

Covered endpoints:
  POST   /api/v1/bookings
  GET    /api/v1/bookings
  GET    /api/v1/bookings/{booking_id}
  DELETE /api/v1/bookings/{booking_id}  (cancel)
"""

import pytest


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _get_seat_id(seeded_event: dict, category: str) -> str:
    """Extract a seat ID from a seeded event by category name."""
    for seat in seeded_event["seats"]:
        if seat["category"] == category:
            return seat["id"]
    raise ValueError(f"Seat category '{category}' not found in seeded event")


def _book(test_client, auth_token, event_id: str, seat_id: str, quantity: int = 1):
    """Helper that creates a booking and asserts it succeeded."""
    resp = test_client.post(
        "/api/v1/bookings",
        json={
            "event_id": event_id,
            "seat_id": seat_id,
            "quantity": quantity,
        },
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    return resp


# ---------------------------------------------------------------------------
# POST /api/v1/bookings
# ---------------------------------------------------------------------------


def test_create_booking(test_client, auth_token, seeded_event):
    """A logged-in user can create a booking for a published event."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    resp = _book(test_client, auth_token, event_id, seat_id, quantity=2)

    assert resp.status_code == 201
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    assert data["event_id"] == event_id
    assert data["seat_id"] == seat_id
    assert data["quantity"] == 2
    assert data["status"] == "pending"
    assert data["booking_reference"].startswith("EVT-")


def test_create_booking_unauthenticated(test_client, seeded_event):
    """Creating a booking without a token returns 401 Unauthorized."""
    resp = test_client.post(
        "/api/v1/bookings",
        json={
            "event_id": seeded_event["id"],
            "seat_id": _get_seat_id(seeded_event, "General"),
            "quantity": 1,
        },
    )

    assert resp.status_code == 401


def test_create_booking_seat_not_found(test_client, auth_token, seeded_event):
    """Booking with an invalid seat ID for an event returns 404."""
    resp = test_client.post(
        "/api/v1/bookings",
        json={
            "event_id": seeded_event["id"],
            "seat_id": "00000000-0000-0000-0000-000000000000",
            "quantity": 1,
        },
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 404


def test_create_booking_exceeds_available_seats(test_client, auth_token, seeded_event):
    """Attempting to book more seats than available returns 400."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "VIP")  # 50 total from fixture

    resp = _book(test_client, auth_token, event_id, seat_id, quantity=999)

    assert resp.status_code == 400
    assert "available" in resp.json()["detail"].lower()


def test_seat_count_decremented_after_booking(test_client, auth_token, admin_token, seeded_event):
    """After a successful booking, the seat's available_count decreases."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    # Capture initial available count
    seats_resp = test_client.get(f"/api/v1/events/{event_id}/seats")
    initial_available = next(
        s["available_count"]
        for s in seats_resp.json()["data"]
        if s["id"] == seat_id
    )

    _book(test_client, auth_token, event_id, seat_id, quantity=3)

    seats_after = test_client.get(f"/api/v1/events/{event_id}/seats")
    new_available = next(
        s["available_count"]
        for s in seats_after.json()["data"]
        if s["id"] == seat_id
    )

    assert new_available == initial_available - 3


# ---------------------------------------------------------------------------
# GET /api/v1/bookings  — user's own bookings
# ---------------------------------------------------------------------------


def test_list_user_bookings_empty(test_client, auth_token):
    """Listing bookings when none exist returns an empty items list."""
    resp = test_client.get(
        "/api/v1/bookings",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["items"] == []
    assert data["total"] == 0


def test_list_user_bookings(test_client, auth_token, seeded_event):
    """After creating a booking it appears in the user's booking list."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    _book(test_client, auth_token, event_id, seat_id)

    resp = test_client.get(
        "/api/v1/bookings",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["total"] >= 1
    assert any(b["event_id"] == event_id for b in data["items"])


def test_list_user_bookings_unauthenticated(test_client):
    """Listing bookings without a token returns 401 Unauthorized."""
    resp = test_client.get("/api/v1/bookings")
    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# DELETE /api/v1/bookings/{booking_id}  — cancel
# ---------------------------------------------------------------------------


def test_cancel_booking(test_client, auth_token, seeded_event):
    """A user can cancel their own pending booking."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    book_resp = _book(test_client, auth_token, event_id, seat_id)
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["data"]["id"]

    cancel_resp = test_client.delete(
        f"/api/v1/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert cancel_resp.status_code == 200
    body = cancel_resp.json()
    assert body["status"] == "success"
    assert body["data"]["status"] == "cancelled"


def test_cancel_booking_restores_seat_count(test_client, auth_token, seeded_event):
    """Cancelling a booking restores the seat's available_count."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    # Record available seats before booking
    seats_before = {
        s["id"]: s["available_count"]
        for s in test_client.get(f"/api/v1/events/{event_id}/seats").json()["data"]
    }

    book_resp = _book(test_client, auth_token, event_id, seat_id, quantity=2)
    booking_id = book_resp.json()["data"]["id"]

    # Cancel the booking
    test_client.delete(
        f"/api/v1/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    # Seats should be restored
    seats_after = {
        s["id"]: s["available_count"]
        for s in test_client.get(f"/api/v1/events/{event_id}/seats").json()["data"]
    }

    assert seats_after[seat_id] == seats_before[seat_id]


def test_cancel_booking_not_found(test_client, auth_token):
    """Cancelling a non-existent booking returns 404."""
    resp = test_client.delete(
        "/api/v1/bookings/00000000-0000-0000-0000-000000000000",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 404


def test_cancel_booking_unauthorized_user(test_client, auth_token, admin_token, seeded_event):
    """A different user cannot cancel another user's booking — expects 403."""
    event_id = seeded_event["id"]
    seat_id = _get_seat_id(seeded_event, "General")

    # Admin creates a booking
    book_resp = _book(test_client, admin_token, event_id, seat_id)
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["data"]["id"]

    # Regular user tries to cancel admin's booking
    resp = test_client.delete(
        f"/api/v1/bookings/{booking_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 403
