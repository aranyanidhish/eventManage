"""
Unit tests for the admin router  (/api/v1/admin/*)

Covered endpoints:
  GET /api/v1/admin/users
  GET /api/v1/admin/analytics
  GET /api/v1/admin/bookings

Access-control assertions:
  - Regular users (role='user') must receive 403 Forbidden on all admin endpoints.
  - Unauthenticated requests must receive 401 Unauthorized.
"""

import pytest


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# GET /api/v1/admin/users
# ---------------------------------------------------------------------------


def test_admin_get_users(test_client, admin_token, regular_user, admin_user):
    """An admin can fetch the user list and receives a paginated response."""
    resp = test_client.get("/api/v1/admin/users", headers=_auth(admin_token))

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    for key in ("items", "total", "page", "page_size", "total_pages"):
        assert key in data, f"Missing pagination key: {key}"

    # At minimum our two seeded users should be present
    assert data["total"] >= 2
    emails = [u["email"] for u in data["items"]]
    assert "testuser@example.com" in emails
    assert "adminuser@example.com" in emails


def test_admin_get_users_response_shape(test_client, admin_token, regular_user):
    """Each user record contains the expected fields."""
    resp = test_client.get("/api/v1/admin/users", headers=_auth(admin_token))

    user_record = resp.json()["data"]["items"][0]
    for field in ("id", "name", "email", "role", "is_active", "created_at"):
        assert field in user_record, f"Missing field in user record: {field}"


def test_non_admin_access_users_denied(test_client, auth_token):
    """A regular user receives 403 Forbidden when accessing admin/users."""
    resp = test_client.get("/api/v1/admin/users", headers=_auth(auth_token))

    assert resp.status_code == 403


def test_unauthenticated_access_users_denied(test_client):
    """An unauthenticated request to admin/users returns 401 Unauthorized."""
    resp = test_client.get("/api/v1/admin/users")

    assert resp.status_code == 401


def test_admin_get_users_search_filter(test_client, admin_token, regular_user, admin_user):
    """The search query parameter filters users by name or email."""
    resp = test_client.get(
        "/api/v1/admin/users?search=adminuser",
        headers=_auth(admin_token),
    )

    assert resp.status_code == 200
    items = resp.json()["data"]["items"]
    assert all("admin" in u["email"].lower() for u in items)


def test_admin_get_users_role_filter(test_client, admin_token, regular_user, admin_user):
    """The role query parameter filters users by role."""
    resp = test_client.get(
        "/api/v1/admin/users?role=user",
        headers=_auth(admin_token),
    )

    assert resp.status_code == 200
    items = resp.json()["data"]["items"]
    assert all(u["role"] == "user" for u in items)


# ---------------------------------------------------------------------------
# GET /api/v1/admin/analytics
# ---------------------------------------------------------------------------


def test_admin_get_analytics(test_client, admin_token):
    """An admin can fetch the analytics endpoint with the expected keys."""
    resp = test_client.get("/api/v1/admin/analytics", headers=_auth(admin_token))

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    for key in (
        "total_revenue",
        "total_bookings",
        "total_events",
        "total_users",
        "bookings_by_status",
        "revenue_by_category",
        "top_events",
    ):
        assert key in data, f"Missing analytics key: {key}"


def test_admin_get_analytics_numeric_values(test_client, admin_token):
    """The numeric analytics fields are non-negative numbers."""
    data = test_client.get(
        "/api/v1/admin/analytics", headers=_auth(admin_token)
    ).json()["data"]

    assert data["total_revenue"] >= 0
    assert data["total_bookings"] >= 0
    assert data["total_events"] >= 0
    assert data["total_users"] >= 0


def test_non_admin_access_analytics_denied(test_client, auth_token):
    """A regular user receives 403 Forbidden when accessing admin/analytics."""
    resp = test_client.get("/api/v1/admin/analytics", headers=_auth(auth_token))

    assert resp.status_code == 403


def test_unauthenticated_access_analytics_denied(test_client):
    """An unauthenticated request to admin/analytics returns 401 Unauthorized."""
    resp = test_client.get("/api/v1/admin/analytics")

    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/v1/admin/bookings
# ---------------------------------------------------------------------------


def test_admin_get_bookings(test_client, admin_token):
    """An admin can fetch the bookings list with the expected pagination shape."""
    resp = test_client.get("/api/v1/admin/bookings", headers=_auth(admin_token))

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    for key in ("items", "total", "page", "page_size", "total_pages"):
        assert key in data, f"Missing pagination key: {key}"


def test_admin_get_bookings_contains_created_booking(
    test_client, admin_token, auth_token, seeded_event
):
    """After a booking is created, it appears in the admin bookings list."""
    event_id = seeded_event["id"]
    seat_id = next(
        s["id"] for s in seeded_event["seats"] if s["category"] == "General"
    )

    # Create a booking as the regular user
    book_resp = test_client.post(
        "/api/v1/bookings",
        json={"event_id": event_id, "seat_id": seat_id, "quantity": 1},
        headers=_auth(auth_token),
    )
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["data"]["id"]

    # Admin should see this booking
    list_resp = test_client.get("/api/v1/admin/bookings", headers=_auth(admin_token))
    booking_ids = [b["id"] for b in list_resp.json()["data"]["items"]]
    assert booking_id in booking_ids


def test_non_admin_access_bookings_denied(test_client, auth_token):
    """A regular user receives 403 Forbidden when accessing admin/bookings."""
    resp = test_client.get("/api/v1/admin/bookings", headers=_auth(auth_token))

    assert resp.status_code == 403


def test_unauthenticated_access_bookings_denied(test_client):
    """An unauthenticated request to admin/bookings returns 401 Unauthorized."""
    resp = test_client.get("/api/v1/admin/bookings")

    assert resp.status_code == 401


def test_admin_get_bookings_status_filter(
    test_client, admin_token, auth_token, seeded_event
):
    """The status query parameter filters admin bookings by status."""
    event_id = seeded_event["id"]
    seat_id = next(
        s["id"] for s in seeded_event["seats"] if s["category"] == "General"
    )

    test_client.post(
        "/api/v1/bookings",
        json={"event_id": event_id, "seat_id": seat_id, "quantity": 1},
        headers=_auth(auth_token),
    )

    resp = test_client.get(
        "/api/v1/admin/bookings?status=pending",
        headers=_auth(admin_token),
    )

    assert resp.status_code == 200
    items = resp.json()["data"]["items"]
    assert all(b["status"] == "pending" for b in items)
