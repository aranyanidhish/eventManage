"""
Unit tests for the authentication router  (/api/v1/auth/*)

Covered endpoints:
  POST /api/v1/auth/register
  POST /api/v1/auth/login
  GET  /api/v1/auth/me
"""

import pytest


# ---------------------------------------------------------------------------
# POST /api/v1/auth/register
# ---------------------------------------------------------------------------


def test_register_new_user(test_client):
    """Registering with a fresh email returns 200 and a valid token payload."""
    payload = {
        "name": "Alice Smith",
        "email": "alice@example.com",
        "password": "StrongPass99!",
    }
    resp = test_client.post("/api/v1/auth/register", json=payload)

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["role"] == "user"
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


def test_register_duplicate_email(test_client, regular_user):
    """Registering with an email that already exists returns 409 Conflict."""
    payload = {
        "name": "Duplicate",
        "email": "testuser@example.com",  # same as regular_user fixture
        "password": "AnotherPass99!",
    }
    resp = test_client.post("/api/v1/auth/register", json=payload)

    assert resp.status_code == 409
    assert "already registered" in resp.json()["detail"].lower()


def test_register_short_password_rejected(test_client):
    """Passwords shorter than 8 characters are rejected by Pydantic validation."""
    payload = {
        "name": "Bob",
        "email": "bob@example.com",
        "password": "short",
    }
    resp = test_client.post("/api/v1/auth/register", json=payload)

    assert resp.status_code == 422  # Unprocessable Entity


# ---------------------------------------------------------------------------
# POST /api/v1/auth/login
# ---------------------------------------------------------------------------


def test_login_valid_credentials(test_client, regular_user):
    """Logging in with correct credentials returns a token pair."""
    resp = test_client.post(
        "/api/v1/auth/login",
        json={"email": "testuser@example.com", "password": "SecurePass123!"},
    )

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    assert data["user"]["email"] == "testuser@example.com"
    assert "access_token" in data
    assert "refresh_token" in data


def test_login_invalid_password(test_client, regular_user):
    """Logging in with the wrong password returns 401 Unauthorized."""
    resp = test_client.post(
        "/api/v1/auth/login",
        json={"email": "testuser@example.com", "password": "WrongPassword!"},
    )

    assert resp.status_code == 401
    assert "invalid" in resp.json()["detail"].lower()


def test_login_unknown_email(test_client):
    """Logging in with a non-existent email returns 401 Unauthorized."""
    resp = test_client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "SomePassword1!"},
    )

    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# GET /api/v1/auth/me
# ---------------------------------------------------------------------------


def test_get_me_authenticated(test_client, auth_token):
    """An authenticated request to /me returns the current user's profile."""
    resp = test_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"

    data = body["data"]
    assert data["email"] == "testuser@example.com"
    assert data["role"] == "user"
    assert data["is_active"] is True


def test_get_me_unauthenticated(test_client):
    """Requesting /me without a token returns 401 Unauthorized."""
    resp = test_client.get("/api/v1/auth/me")

    assert resp.status_code == 401


def test_get_me_invalid_token(test_client):
    """Requesting /me with a garbage token returns 401 Unauthorized."""
    resp = test_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer this.is.not.valid"},
    )

    assert resp.status_code == 401
