"""
Unit tests for the events router  (/api/v1/events/*)

Covered endpoints:
  GET    /api/v1/events
  GET    /api/v1/events/{event_id}
  GET    /api/v1/events/{event_id}/seats
  POST   /api/v1/events            (admin only)
  PUT    /api/v1/events/{event_id} (admin only)
  DELETE /api/v1/events/{event_id} (admin only)
"""

import pytest

from tests.conftest import EVENT_PAYLOAD


# ---------------------------------------------------------------------------
# GET /api/v1/events  — public list
# ---------------------------------------------------------------------------


def test_list_events_empty(test_client):
    """Event list returns a successful paginated response even when there are
    no events in the database."""
    resp = test_client.get("/api/v1/events")

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"
    assert "items" in body["data"]
    assert isinstance(body["data"]["items"], list)


def test_list_events(test_client, seeded_event):
    """Seeding one event causes it to appear in the public list."""
    resp = test_client.get("/api/v1/events")

    assert resp.status_code == 200
    items = resp.json()["data"]["items"]
    assert len(items) >= 1

    titles = [e["title"] for e in items]
    assert "Test Concert" in titles


def test_list_events_pagination_fields(test_client, seeded_event):
    """The response always contains the expected pagination metadata keys."""
    resp = test_client.get("/api/v1/events?page=1&limit=5")

    data = resp.json()["data"]
    for key in ("items", "total", "page", "page_size", "total_pages"):
        assert key in data, f"Missing key: {key}"


# ---------------------------------------------------------------------------
# GET /api/v1/events/{event_id}
# ---------------------------------------------------------------------------


def test_get_event_by_id(test_client, seeded_event):
    """Fetching an event by its ID returns the correct record."""
    event_id = seeded_event["id"]
    resp = test_client.get(f"/api/v1/events/{event_id}")

    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["id"] == event_id
    assert data["title"] == "Test Concert"
    assert data["status"] == "published"


def test_get_event_by_id_not_found(test_client):
    """Fetching a non-existent event returns 404."""
    resp = test_client.get("/api/v1/events/00000000-0000-0000-0000-000000000000")

    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# GET /api/v1/events/{event_id}/seats
# ---------------------------------------------------------------------------


def test_get_event_seats(test_client, seeded_event):
    """The seats endpoint returns all seat categories for an event."""
    event_id = seeded_event["id"]
    resp = test_client.get(f"/api/v1/events/{event_id}/seats")

    assert resp.status_code == 200
    seats = resp.json()["data"]
    assert isinstance(seats, list)
    assert len(seats) == 2  # VIP + General from EVENT_PAYLOAD

    categories = {s["category"] for s in seats}
    assert categories == {"VIP", "General"}


def test_get_event_seats_not_found(test_client):
    """Requesting seats for a non-existent event returns 404."""
    resp = test_client.get(
        "/api/v1/events/00000000-0000-0000-0000-000000000000/seats"
    )
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# POST /api/v1/events  — admin only
# ---------------------------------------------------------------------------


def test_create_event_as_admin(test_client, admin_token):
    """An admin can create an event; the response contains the new event data."""
    resp = test_client.post(
        "/api/v1/events",
        json=EVENT_PAYLOAD,
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert resp.status_code == 201
    body = resp.json()
    assert body["status"] == "success"
    assert body["data"]["title"] == EVENT_PAYLOAD["title"]
    assert body["data"]["status"] == "published"
    assert len(body["data"]["seats"]) == 2


def test_create_event_as_user(test_client, auth_token):
    """A regular user cannot create an event — expects 403 Forbidden."""
    resp = test_client.post(
        "/api/v1/events",
        json=EVENT_PAYLOAD,
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 403


def test_create_event_unauthenticated(test_client):
    """Creating an event without any token returns 401 Unauthorized."""
    resp = test_client.post("/api/v1/events", json=EVENT_PAYLOAD)

    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# PUT /api/v1/events/{event_id}  — admin only
# ---------------------------------------------------------------------------


def test_update_event_as_admin(test_client, admin_token, seeded_event):
    """An admin can partially update an event's fields."""
    event_id = seeded_event["id"]
    update = {"title": "Updated Concert Title", "location": "New Venue"}

    resp = test_client.put(
        f"/api/v1/events/{event_id}",
        json=update,
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["title"] == "Updated Concert Title"
    assert data["location"] == "New Venue"


def test_update_event_as_user(test_client, auth_token, seeded_event):
    """A regular user cannot update an event — expects 403 Forbidden."""
    event_id = seeded_event["id"]
    resp = test_client.put(
        f"/api/v1/events/{event_id}",
        json={"title": "Hacker Title"},
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 403


def test_update_nonexistent_event(test_client, admin_token):
    """Updating a non-existent event returns 404."""
    resp = test_client.put(
        "/api/v1/events/00000000-0000-0000-0000-000000000000",
        json={"title": "Ghost"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# DELETE /api/v1/events/{event_id}  — admin only
# ---------------------------------------------------------------------------


def test_delete_event_as_admin(test_client, admin_token, seeded_event):
    """An admin can delete an event; subsequent fetch returns 404."""
    event_id = seeded_event["id"]

    del_resp = test_client.delete(
        f"/api/v1/events/{event_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert del_resp.status_code == 200
    assert del_resp.json()["status"] == "success"

    # Verify the event is gone
    get_resp = test_client.get(f"/api/v1/events/{event_id}")
    assert get_resp.status_code == 404


def test_delete_event_as_user(test_client, auth_token, seeded_event):
    """A regular user cannot delete an event — expects 403 Forbidden."""
    event_id = seeded_event["id"]
    resp = test_client.delete(
        f"/api/v1/events/{event_id}",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 403
