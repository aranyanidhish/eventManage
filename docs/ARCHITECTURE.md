# System Architecture

## High-Level Architecture

```mermaid
graph TB
    subgraph Client
        A[React + Tailwind CSS<br/>Frontend SPA]
    end

    subgraph API Gateway
        B[Nginx Reverse Proxy]
    end

    subgraph Backend Services
        C[Auth Service]
        D[Event Service]
        E[Booking Service]
        F[Payment Service]
        G[AI Service]
        H[Notification Service]
    end

    subgraph Data Layer
        I[(PostgreSQL<br/>Database)]
        J[(Redis<br/>Cache)]
    end

    subgraph External Services
        K[Payment Gateway]
        L[OpenAI / Claude API]
        M[Email Service]
    end

    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G

    C --> I
    C --> J
    D --> I
    D --> J
    E --> I
    E --> D
    F --> I
    F --> K
    G --> L
    G --> I
    H --> M

    E --> F
    E --> H
```

## Microservices Breakdown

| Service              | Responsibility                                    | Port  |
|----------------------|---------------------------------------------------|-------|
| Auth Service         | User registration, login, JWT management, RBAC    | 8001  |
| Event Service        | Event CRUD, seat management, availability tracking | 8002  |
| Booking Service      | Booking lifecycle, seat reservation, confirmation  | 8003  |
| Payment Service      | Payment gateway integration, transaction tracking  | 8004  |
| AI Service           | All 5 AI agents (recommendation, pricing, etc.)   | 8005  |
| Notification Service | Email notifications, booking confirmations         | 8006  |

## Frontend Architecture

### Technology Stack
- **Framework:** React 18+
- **Styling:** Tailwind CSS
- **Routing:** React Router v6
- **State Management:** React Context API + useReducer
- **HTTP Client:** Axios
- **Build Tool:** Vite

### Page Structure

```mermaid
graph TD
    A[App Layout] --> B[Public Pages]
    A --> C[Protected Pages]
    A --> D[Admin Pages]

    B --> B1[Home / Landing]
    B --> B2[Event Listing]
    B --> B3[Event Detail]
    B --> B4[Login / Register]

    C --> C1[User Dashboard]
    C --> C2[My Bookings]
    C --> C3[Booking Flow]
    C --> C4[Payment]
    C --> C5[Booking Confirmation]

    D --> D1[Admin Dashboard]
    D --> D2[Manage Events]
    D --> D3[Manage Users]
    D --> D4[Analytics]
    D --> D5[Revenue Reports]
```

### Component Architecture
```
src/
├── components/          # Reusable UI components
│   ├── common/          # Button, Input, Modal, Card, etc.
│   ├── layout/          # Header, Footer, Sidebar, Layout
│   └── features/        # Feature-specific components
├── pages/               # Page-level components
├── hooks/               # Custom React hooks
├── context/             # React Context providers
├── services/            # API service layer (Axios)
├── utils/               # Helper functions
├── types/               # TypeScript type definitions
└── assets/              # Static assets (images, icons)
```

## Backend Architecture

### Technology Stack
- **Framework:** FastAPI (Python 3.10+)
- **ORM:** SQLAlchemy 2.0
- **Migration:** Alembic
- **Validation:** Pydantic v2
- **Auth:** python-jose (JWT), passlib (bcrypt)
- **Server:** Uvicorn (ASGI)

### Application Structure
```
backend/
├── app/
│   ├── main.py              # FastAPI application entry point
│   ├── config.py            # Configuration and settings
│   ├── database.py          # Database connection and session
│   ├── models/              # SQLAlchemy ORM models
│   │   ├── user.py
│   │   ├── event.py
│   │   ├── seat.py
│   │   ├── booking.py
│   │   └── payment.py
│   ├── schemas/             # Pydantic request/response schemas
│   ├── routers/             # API route handlers
│   │   ├── auth.py
│   │   ├── events.py
│   │   ├── bookings.py
│   │   ├── payments.py
│   │   ├── admin.py
│   │   └── ai.py
│   ├── services/            # Business logic layer
│   ├── repositories/        # Data access layer
│   ├── middleware/           # CORS, auth, rate limiting, logging
│   ├── dependencies/        # FastAPI dependency injection
│   └── utils/               # Helpers, constants
├── alembic/                 # Database migrations
├── tests/                   # Test suite
├── requirements.txt
└── Dockerfile
```

### Middleware Stack

```mermaid
graph LR
    A[Request] --> B[CORS]
    B --> C[Rate Limiter]
    C --> D[Request Logger]
    D --> E[JWT Auth]
    E --> F[Route Handler]
    F --> G[Response]
```

## Data Flow Diagrams

### User Registration & Login

```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend
    participant A as Auth Service
    participant DB as Database

    U->>F: Fill registration form
    F->>A: POST /api/v1/auth/register
    A->>A: Validate input
    A->>A: Hash password (bcrypt)
    A->>DB: Insert user record
    DB-->>A: User created
    A-->>F: 201 Created + JWT token
    F-->>U: Redirect to dashboard

    U->>F: Fill login form
    F->>A: POST /api/v1/auth/login
    A->>DB: Find user by email
    DB-->>A: User record
    A->>A: Verify password hash
    A->>A: Generate JWT token
    A-->>F: 200 OK + JWT token
    F->>F: Store token in memory
    F-->>U: Redirect to dashboard
```

### Event Booking Flow

```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend
    participant ES as Event Service
    participant BS as Booking Service
    participant PS as Payment Service
    participant NS as Notification Service
    participant DB as Database

    U->>F: Browse events
    F->>ES: GET /api/v1/events
    ES->>DB: Query events
    DB-->>ES: Event list
    ES-->>F: Event list with availability

    U->>F: Select event + seats
    F->>ES: GET /api/v1/events/{id}/seats
    ES->>DB: Query seat availability
    DB-->>ES: Seat data
    ES-->>F: Available seats by category

    U->>F: Confirm booking
    F->>BS: POST /api/v1/bookings
    BS->>DB: Check seat availability
    BS->>DB: Decrement available_count
    BS->>DB: Create booking (pending)
    BS-->>F: Booking created (pending payment)

    F->>PS: POST /api/v1/payments
    PS->>PS: Initiate payment gateway
    PS-->>F: Payment gateway redirect

    U->>F: Complete payment
    PS->>PS: Receive webhook callback
    PS->>DB: Update payment status
    PS->>BS: Confirm booking
    BS->>DB: Update booking status (confirmed)
    BS->>NS: Trigger confirmation email
    NS-->>U: Booking confirmation email
    F-->>U: Booking confirmation page
```

## Security Architecture

### Authentication Flow (JWT)

```mermaid
graph LR
    A[Client] -->|1. Login credentials| B[Auth Service]
    B -->|2. Validate + Generate JWT| B
    B -->|3. Return access + refresh tokens| A
    A -->|4. Request + Bearer token| C[API Gateway]
    C -->|5. Validate JWT| C
    C -->|6. Forward to service| D[Backend Service]
    D -->|7. Response| A
```

### Role-Based Access Control (RBAC)

| Resource               | Guest | User | Admin | Super Admin |
|------------------------|-------|------|-------|-------------|
| View events            | Yes   | Yes  | Yes   | Yes         |
| Register / Login       | Yes   | --   | --    | --          |
| Book tickets           | No    | Yes  | Yes   | Yes         |
| View own bookings      | No    | Yes  | Yes   | Yes         |
| Create/Edit events     | No    | No   | Yes   | Yes         |
| Delete events          | No    | No   | Yes   | Yes         |
| View all bookings      | No    | No   | Yes   | Yes         |
| View analytics         | No    | No   | Yes   | Yes         |
| Manage users           | No    | No   | No    | Yes         |
| Assign admin roles     | No    | No   | No    | Yes         |

## Scalability Considerations

- **Horizontal Scaling:** Stateless backend services behind a load balancer
- **Database Connection Pooling:** SQLAlchemy connection pool with configurable pool size
- **Caching:** Redis for session data, frequently accessed events, and AI response caching
- **CDN:** Static frontend assets served via CDN
- **Async Processing:** Background tasks for email notifications and AI processing using FastAPI BackgroundTasks or Celery
- **Database Read Replicas:** For read-heavy analytics queries
