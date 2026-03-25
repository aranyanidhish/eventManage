# Testing Strategy

## Testing Philosophy

We follow the **test pyramid** approach: a strong base of unit tests, supported by integration tests, and a focused set of end-to-end tests for critical user journeys.

```
        /  E2E  \          Few, high-value
       /----------\
      / Integration \      Moderate coverage
     /----------------\
    /    Unit Tests     \  Comprehensive
   /____________________\
```

## Coverage Targets

| Layer        | Target | Description                          |
|--------------|--------|--------------------------------------|
| Unit Tests   | 80%+   | Business logic, utilities, models    |
| Integration  | 70%+   | API endpoints, database operations   |
| E2E          | Critical paths | Registration, booking, payment |

---

## Backend Testing

### Framework: pytest

### Directory Structure

```
backend/tests/
├── conftest.py              # Shared fixtures
├── unit/
│   ├── test_models.py       # ORM model validation
│   ├── test_schemas.py      # Pydantic schema validation
│   ├── test_services/
│   │   ├── test_auth.py     # Auth business logic
│   │   ├── test_events.py   # Event business logic
│   │   ├── test_bookings.py # Booking business logic
│   │   └── test_payments.py # Payment business logic
│   └── test_utils.py        # Utility function tests
├── integration/
│   ├── test_auth_api.py     # Auth endpoint tests
│   ├── test_events_api.py   # Event endpoint tests
│   ├── test_bookings_api.py # Booking endpoint tests
│   ├── test_payments_api.py # Payment endpoint tests
│   └── test_admin_api.py    # Admin endpoint tests
└── fixtures/
    ├── users.py             # User test data factories
    ├── events.py            # Event test data factories
    └── bookings.py          # Booking test data factories
```

### Running Backend Tests

```bash
cd backend
source venv/bin/activate

# Run all tests
pytest

# Run with verbose output
pytest -v

# Run specific test file
pytest tests/unit/test_services/test_bookings.py

# Run with coverage
pytest --cov=app --cov-report=html --cov-report=term

# Run only marked tests
pytest -m "not slow"

# Run in parallel
pytest -n auto
```

### Key Test Fixtures

```python
# conftest.py

@pytest.fixture
def test_db():
    """Create a fresh test database for each test."""
    # Uses a separate test database
    # Rolls back after each test

@pytest.fixture
def client(test_db):
    """FastAPI test client with test database."""
    return TestClient(app)

@pytest.fixture
def auth_headers(client):
    """Returns headers with valid JWT token for a test user."""

@pytest.fixture
def admin_headers(client):
    """Returns headers with valid JWT token for an admin user."""

@pytest.fixture
def sample_event(test_db):
    """Creates a sample event with VIP, Premium, General seats."""
```

### What to Test (Backend)

| Area               | Tests                                                    |
|--------------------|----------------------------------------------------------|
| Auth               | Registration validation, login, JWT generation/validation, password hashing, role checks |
| Events             | CRUD operations, seat availability tracking, status transitions, admin-only access |
| Bookings           | Seat availability check, concurrent booking handling, booking reference generation, cancellation |
| Payments           | Payment initiation, webhook processing, status updates, refund logic |
| Middleware         | CORS, rate limiting, JWT validation, error handling      |
| AI Agents          | Mock API responses, fallback behavior, input validation  |

---

## Frontend Testing

### Framework: Jest + React Testing Library

### Directory Structure

```
frontend/src/
├── components/
│   ├── __tests__/
│   │   ├── Button.test.tsx
│   │   ├── EventCard.test.tsx
│   │   └── BookingForm.test.tsx
├── pages/
│   ├── __tests__/
│   │   ├── Home.test.tsx
│   │   ├── EventDetail.test.tsx
│   │   └── Dashboard.test.tsx
├── hooks/
│   ├── __tests__/
│   │   ├── useAuth.test.ts
│   │   └── useBooking.test.ts
└── utils/
    ├── __tests__/
    │   ├── formatDate.test.ts
    │   └── validators.test.ts
```

### Running Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage

# Run specific test file
npx jest src/components/__tests__/EventCard.test.tsx
```

### API Mocking with MSW

```typescript
// src/mocks/handlers.ts
import { http, HttpResponse } from 'msw'

export const handlers = [
  http.get('/api/v1/events', () => {
    return HttpResponse.json({
      status: 'success',
      data: { items: [/* mock events */], total: 1, page: 1, limit: 20, pages: 1 }
    })
  }),

  http.post('/api/v1/auth/login', () => {
    return HttpResponse.json({
      status: 'success',
      data: { access_token: 'mock-token', user: { id: '1', name: 'Test User' } }
    })
  }),
]
```

### What to Test (Frontend)

| Area               | Tests                                                    |
|--------------------|----------------------------------------------------------|
| Components         | Rendering, user interactions, conditional display, props |
| Forms              | Validation, submission, error display, loading states    |
| Auth               | Login/logout flow, protected route redirect, token storage|
| Event Listing      | Filtering, pagination, empty states, loading states      |
| Booking Flow       | Seat selection, quantity validation, confirmation display |
| Admin Dashboard    | Data display, CRUD actions, analytics rendering          |

---

## End-to-End Testing

### Framework: Playwright

### Critical User Journeys

| Journey                    | Steps                                                          |
|----------------------------|----------------------------------------------------------------|
| User Registration & Login  | Register -> verify redirect -> logout -> login -> verify dashboard |
| Event Browsing & Booking   | Browse events -> filter -> view details -> select seats -> book |
| Payment Flow               | Create booking -> initiate payment -> complete -> confirmation  |
| Booking Management         | View bookings -> view detail -> cancel booking                  |
| Admin Event Management     | Login as admin -> create event -> edit -> publish -> verify     |

### Running E2E Tests

```bash
cd frontend

# Install Playwright browsers
npx playwright install

# Run all E2E tests
npx playwright test

# Run with UI mode
npx playwright test --ui

# Run specific test
npx playwright test tests/booking-flow.spec.ts

# Generate report
npx playwright show-report
```

---

## AI Agent Testing

### Strategy

AI agents use **mock responses** in test environments to ensure deterministic and cost-free testing.

| Test Type         | Approach                                        |
|-------------------|-------------------------------------------------|
| Unit Tests        | Mock LLM API calls, validate input/output format|
| Prompt Regression | Compare outputs against known-good baselines    |
| Fallback Tests    | Simulate API failure, verify graceful degradation|
| Integration Tests | Test full request flow with mocked AI responses |

### Mock Example

```python
@pytest.fixture
def mock_openai(monkeypatch):
    """Mock OpenAI API responses for testing."""
    def mock_completion(*args, **kwargs):
        return MockResponse(content='{"recommendations": [...]}')
    monkeypatch.setattr("openai.ChatCompletion.create", mock_completion)
```

---

## Performance Testing

### Framework: Locust

### Key Scenarios

| Scenario                  | Target                    | Users  |
|---------------------------|---------------------------|--------|
| Event listing page load   | < 500ms response time     | 100    |
| Event detail with seats   | < 1s response time        | 100    |
| Booking creation          | < 2s response time        | 50     |
| Concurrent seat booking   | No overselling            | 50     |
| Admin analytics dashboard | < 2s response time        | 10     |

### Running Load Tests

```bash
cd backend

# Start Locust web UI
locust -f tests/performance/locustfile.py --host=http://localhost:8000

# Run headless
locust -f tests/performance/locustfile.py --host=http://localhost:8000 --headless -u 100 -r 10 --run-time 5m
```

---

## Security Testing

| Test                      | Tool/Method                        | What to Verify                   |
|---------------------------|------------------------------------|----------------------------------|
| JWT Validation            | Unit tests                         | Expired/invalid/missing tokens   |
| Role-Based Access         | Integration tests                  | Each role's endpoint permissions |
| SQL Injection             | Integration tests                  | Parameterized queries via ORM    |
| XSS Prevention            | Frontend tests                     | Input sanitization, CSP headers  |
| CORS                      | Integration tests                  | Only allowed origins accepted    |
| Rate Limiting             | Integration tests                  | Requests blocked after limit     |
| Password Security         | Unit tests                         | Bcrypt hashing, min complexity   |

---

## CI Integration

### Pre-commit Hooks

```yaml
# .pre-commit-config.yaml
repos:
  - repo: local
    hooks:
      - id: backend-lint
        name: Backend Lint
        entry: ruff check backend/app/
        language: system
      - id: frontend-lint
        name: Frontend Lint
        entry: npm --prefix frontend run lint
        language: system
```

### GitHub Actions Test Job

```yaml
test:
  runs-on: ubuntu-latest
  services:
    postgres:
      image: postgres:15
      env:
        POSTGRES_DB: eventmanage_test
        POSTGRES_PASSWORD: test
      ports:
        - 5432:5432
    redis:
      image: redis:7
      ports:
        - 6379:6379
  steps:
    - uses: actions/checkout@v4
    - name: Backend Tests
      run: |
        cd backend
        pip install -r requirements.txt
        pytest --cov=app --cov-fail-under=80
    - name: Frontend Tests
      run: |
        cd frontend
        npm ci
        npm run test:coverage
```
