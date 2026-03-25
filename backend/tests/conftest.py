"""
Test configuration and shared fixtures for the EventManage backend test suite.

Strategy:
- An in-memory SQLite database is created once per test session.
- Each test gets a fresh, isolated database state via a transaction rollback.
- The FastAPI TestClient's `get_db` dependency is overridden to use the test DB.
- Auth token fixtures log in via the API so the full token pipeline is exercised.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# ---------------------------------------------------------------------------
# Engine & session factory pointing at an isolated in-memory SQLite database
# ---------------------------------------------------------------------------
TEST_DATABASE_URL = "sqlite:///./test_eventmanage.db"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    """Create all database tables once at the start of the test session and
    drop them afterwards."""
    # Import all models so Base.metadata is populated
    import app.models  # noqa: F401
    from app.database import Base

    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def test_db(create_tables):
    """Provide a transactional database session that is rolled back after each
    test, keeping tests fully isolated from one another."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture()
def test_client(test_db):
    """Return a TestClient whose `get_db` dependency is wired to the
    transactional test session supplied by `test_db`."""
    from app.main import app
    from app.database import get_db

    def override_get_db():
        try:
            yield test_db
        finally:
            pass  # rollback handled by the test_db fixture

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app, raise_server_exceptions=True) as client:
        yield client

    # Remove the override after the test so other tests are not affected
    app.dependency_overrides.pop(get_db, None)


# ---------------------------------------------------------------------------
# Helper: seed a user directly into the DB
# ---------------------------------------------------------------------------

def _create_user(db, *, name: str, email: str, password: str, role: str = "user"):
    """Insert a user record with a bcrypt-hashed password."""
    from app.models.user import User
    from app.dependencies.auth import hash_password

    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Auth token fixtures
# ---------------------------------------------------------------------------

_REGULAR_USER = {
    "name": "Test User",
    "email": "testuser@example.com",
    "password": "SecurePass123!",
    "role": "user",
}

_ADMIN_USER = {
    "name": "Admin User",
    "email": "adminuser@example.com",
    "password": "AdminPass123!",
    "role": "admin",
}


@pytest.fixture()
def regular_user(test_db):
    """Seed and return a regular (role='user') test user."""
    return _create_user(test_db, **_REGULAR_USER)


@pytest.fixture()
def admin_user(test_db):
    """Seed and return an admin (role='admin') test user."""
    return _create_user(test_db, **_ADMIN_USER)


@pytest.fixture()
def auth_token(test_client, regular_user):
    """Return a Bearer token string for the regular test user."""
    resp = test_client.post(
        "/api/v1/auth/login",
        json={
            "email": _REGULAR_USER["email"],
            "password": _REGULAR_USER["password"],
        },
    )
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["data"]["access_token"]


@pytest.fixture()
def admin_token(test_client, admin_user):
    """Return a Bearer token string for the admin test user."""
    resp = test_client.post(
        "/api/v1/auth/login",
        json={
            "email": _ADMIN_USER["email"],
            "password": _ADMIN_USER["password"],
        },
    )
    assert resp.status_code == 200, f"Admin login failed: {resp.text}"
    return resp.json()["data"]["access_token"]


# ---------------------------------------------------------------------------
# Reusable event payload & factory
# ---------------------------------------------------------------------------

EVENT_PAYLOAD = {
    "title": "Test Concert",
    "description": "A great test concert",
    "location": "Test Venue, City",
    "event_date": "2027-06-15",
    "event_time": "19:00:00",
    "category": "music",
    "image_url": None,
    "seats": [
        {"category": "VIP", "total_count": 50, "price": "150.00"},
        {"category": "General", "total_count": 200, "price": "50.00"},
    ],
}


@pytest.fixture()
def seeded_event(test_client, admin_token):
    """Create a published event via the API and return the full event dict."""
    resp = test_client.post(
        "/api/v1/events",
        json=EVENT_PAYLOAD,
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp.status_code == 201, f"Event creation failed: {resp.text}"
    return resp.json()["data"]
