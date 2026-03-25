# API Documentation

## Base URL

```
Development: http://localhost:8000/api/v1
Production:  https://api.yourdomain.com/api/v1
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <access_token>
```

**Token Expiry:**
- Access Token: 30 minutes
- Refresh Token: 7 days

## Standard Response Format

```json
{
  "status": "success" | "error",
  "message": "Human-readable message",
  "data": { },
  "errors": [ ]
}
```

## Error Codes

| HTTP Code | Meaning               | Usage                                |
|-----------|-----------------------|--------------------------------------|
| 200       | OK                    | Successful request                   |
| 201       | Created               | Resource created successfully        |
| 400       | Bad Request           | Validation error / malformed request |
| 401       | Unauthorized          | Missing or invalid JWT token         |
| 403       | Forbidden             | Insufficient permissions             |
| 404       | Not Found             | Resource does not exist              |
| 409       | Conflict              | Duplicate resource / seat unavailable|
| 422       | Unprocessable Entity  | Request body validation failed       |
| 429       | Too Many Requests     | Rate limit exceeded                  |
| 500       | Internal Server Error | Unexpected server error              |

## Pagination

List endpoints support pagination via query parameters:

| Parameter | Type    | Default | Description         |
|-----------|---------|---------|---------------------|
| page      | integer | 1       | Page number         |
| limit     | integer | 20      | Items per page      |

**Paginated Response:**
```json
{
  "status": "success",
  "data": {
    "items": [ ],
    "total": 100,
    "page": 1,
    "limit": 20,
    "pages": 5
  }
}
```

---

## Auth APIs

### POST /auth/register

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecureP@ss123"
}
```

**Validation:**
- `name`: required, 2-255 characters
- `email`: required, valid email format, unique
- `password`: required, min 8 characters, must contain uppercase, lowercase, number, special character

**Response (201):**
```json
{
  "status": "success",
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "access_token": "eyJhbGci...",
    "refresh_token": "eyJhbGci...",
    "token_type": "bearer"
  }
}
```

### POST /auth/login

Authenticate a user and return JWT tokens.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecureP@ss123"
}
```

**Response (200):**
```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "access_token": "eyJhbGci...",
    "refresh_token": "eyJhbGci...",
    "token_type": "bearer"
  }
}
```

### POST /auth/refresh

Refresh an expired access token.

**Request Body:**
```json
{
  "refresh_token": "eyJhbGci..."
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "access_token": "eyJhbGci...",
    "token_type": "bearer"
  }
}
```

### POST /auth/logout

Invalidate the current token.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "status": "success",
  "message": "Logged out successfully"
}
```

### GET /auth/me

Get the current authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "is_active": true,
    "created_at": "2026-03-24T10:00:00Z"
  }
}
```

---

## Event APIs

### GET /events

List all published events with optional filters.

**Query Parameters:**

| Parameter | Type   | Description                         |
|-----------|--------|-------------------------------------|
| page      | int    | Page number (default: 1)            |
| limit     | int    | Items per page (default: 20)        |
| category  | string | Filter by event category            |
| date_from | date   | Filter events from this date        |
| date_to   | date   | Filter events up to this date       |
| location  | string | Filter by location (partial match)  |
| search    | string | Search in title and description     |
| sort_by   | string | Sort field: `date`, `title`, `price`|
| order     | string | Sort order: `asc`, `desc`           |

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": "uuid",
        "title": "Summer Music Festival",
        "description": "A weekend of live music...",
        "location": "Central Park, NY",
        "event_date": "2026-07-15",
        "event_time": "18:00",
        "category": "music",
        "image_url": "https://...",
        "status": "published",
        "seats_summary": {
          "VIP": { "available": 20, "total": 50, "price": 150.00 },
          "Premium": { "available": 80, "total": 200, "price": 75.00 },
          "General": { "available": 350, "total": 500, "price": 30.00 }
        }
      }
    ],
    "total": 45,
    "page": 1,
    "limit": 20,
    "pages": 3
  }
}
```

### GET /events/{id}

Get a single event with full details and seat availability.

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "title": "Summer Music Festival",
    "description": "A weekend of live music...",
    "location": "Central Park, NY",
    "event_date": "2026-07-15",
    "event_time": "18:00",
    "created_by": "uuid",
    "category": "music",
    "image_url": "https://...",
    "status": "published",
    "seats": [
      { "id": "uuid", "category": "VIP", "total_count": 50, "available_count": 20, "price": 150.00 },
      { "id": "uuid", "category": "Premium", "total_count": 200, "available_count": 80, "price": 75.00 },
      { "id": "uuid", "category": "General", "total_count": 500, "available_count": 350, "price": 30.00 }
    ],
    "created_at": "2026-03-01T10:00:00Z"
  }
}
```

### POST /events

Create a new event. **Requires: Admin or Super Admin role.**

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "title": "Summer Music Festival",
  "description": "A weekend of live music featuring top artists.",
  "location": "Central Park, NY",
  "event_date": "2026-07-15",
  "event_time": "18:00",
  "category": "music",
  "image_url": "https://...",
  "seats": [
    { "category": "VIP", "total_count": 50, "price": 150.00 },
    { "category": "Premium", "total_count": 200, "price": 75.00 },
    { "category": "General", "total_count": 500, "price": 30.00 }
  ]
}
```

**Response (201):**
```json
{
  "status": "success",
  "message": "Event created successfully",
  "data": { "id": "uuid", "title": "Summer Music Festival", "status": "draft" }
}
```

### PUT /events/{id}

Update an existing event. **Requires: Admin or Super Admin role.**

**Headers:** `Authorization: Bearer <token>`

**Request Body:** Same as POST (all fields optional).

**Response (200):**
```json
{
  "status": "success",
  "message": "Event updated successfully",
  "data": { "id": "uuid", "title": "Updated Title" }
}
```

### DELETE /events/{id}

Delete an event. **Requires: Admin or Super Admin role.**

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "status": "success",
  "message": "Event deleted successfully"
}
```

### GET /events/{id}/seats

Get seat availability for a specific event.

**Response (200):**
```json
{
  "status": "success",
  "data": [
    { "id": "uuid", "category": "VIP", "total_count": 50, "available_count": 20, "price": 150.00 },
    { "id": "uuid", "category": "Premium", "total_count": 200, "available_count": 80, "price": 75.00 },
    { "id": "uuid", "category": "General", "total_count": 500, "available_count": 350, "price": 30.00 }
  ]
}
```

---

## Booking APIs

### POST /bookings

Create a new booking. **Requires: Authenticated user.**

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "event_id": "uuid",
  "seat_id": "uuid",
  "quantity": 2
}
```

**Validation:**
- Seat must have sufficient `available_count`
- Event must be in `published` status
- Event date must be in the future

**Response (201):**
```json
{
  "status": "success",
  "message": "Booking created successfully",
  "data": {
    "id": "uuid",
    "booking_reference": "EVT-2026-ABCD12",
    "event": { "id": "uuid", "title": "Summer Music Festival" },
    "seat_category": "VIP",
    "quantity": 2,
    "total_amount": 300.00,
    "status": "pending",
    "created_at": "2026-03-24T12:00:00Z"
  }
}
```

### GET /bookings

List the authenticated user's bookings.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:** `page`, `limit`, `status`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": "uuid",
        "booking_reference": "EVT-2026-ABCD12",
        "event": { "id": "uuid", "title": "Summer Music Festival", "event_date": "2026-07-15" },
        "seat_category": "VIP",
        "quantity": 2,
        "total_amount": 300.00,
        "status": "confirmed",
        "created_at": "2026-03-24T12:00:00Z"
      }
    ],
    "total": 5,
    "page": 1,
    "limit": 20,
    "pages": 1
  }
}
```

### GET /bookings/{id}

Get booking details. **Requires: Booking owner or Admin.**

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "booking_reference": "EVT-2026-ABCD12",
    "user": { "id": "uuid", "name": "John Doe", "email": "john@example.com" },
    "event": { "id": "uuid", "title": "Summer Music Festival", "event_date": "2026-07-15", "location": "Central Park, NY" },
    "seat_category": "VIP",
    "quantity": 2,
    "total_amount": 300.00,
    "status": "confirmed",
    "payment": { "id": "uuid", "status": "success", "payment_method": "card" },
    "created_at": "2026-03-24T12:00:00Z"
  }
}
```

### DELETE /bookings/{id}

Cancel a booking. **Requires: Booking owner or Admin.**

**Headers:** `Authorization: Bearer <token>`

**Conditions:**
- Booking must be in `pending` or `confirmed` status
- Event date must be in the future

**Response (200):**
```json
{
  "status": "success",
  "message": "Booking cancelled successfully"
}
```

---

## Payment APIs

### POST /payments

Initiate payment for a booking. **Requires: Authenticated user.**

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "booking_id": "uuid",
  "payment_method": "card"
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "payment_id": "uuid",
    "gateway_url": "https://payment-gateway.com/checkout/...",
    "session_id": "sess_abc123"
  }
}
```

### GET /payments/{id}

Get payment status. **Requires: Payment owner or Admin.**

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "id": "uuid",
    "booking_id": "uuid",
    "amount": 300.00,
    "payment_method": "card",
    "transaction_id": "txn_abc123",
    "status": "success",
    "created_at": "2026-03-24T12:05:00Z"
  }
}
```

### POST /payments/webhook

Receive payment gateway callback. **No authentication required (verified via gateway signature).**

**Request Body:** Varies by payment gateway. The system validates the webhook signature before processing.

**Response (200):**
```json
{
  "status": "success",
  "message": "Webhook processed"
}
```

---

## Admin APIs

All admin endpoints require **Admin** or **Super Admin** role.

### GET /admin/users

List all users with filters.

**Query Parameters:** `page`, `limit`, `role`, `search`, `is_active`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "user",
        "is_active": true,
        "created_at": "2026-03-01T10:00:00Z",
        "bookings_count": 5
      }
    ],
    "total": 150,
    "page": 1,
    "limit": 20,
    "pages": 8
  }
}
```

### PUT /admin/users/{id}/role

Change a user's role. **Requires: Super Admin only.**

**Request Body:**
```json
{
  "role": "admin"
}
```

**Response (200):**
```json
{
  "status": "success",
  "message": "User role updated to admin"
}
```

### GET /admin/bookings

List all bookings across the platform.

**Query Parameters:** `page`, `limit`, `status`, `event_id`, `user_id`, `date_from`, `date_to`

### GET /admin/analytics

Get platform analytics and revenue data.

**Query Parameters:** `date_from`, `date_to`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "total_revenue": 125000.00,
    "total_bookings": 450,
    "total_events": 25,
    "total_users": 1200,
    "bookings_by_status": {
      "confirmed": 380,
      "pending": 30,
      "cancelled": 40
    },
    "revenue_by_category": {
      "VIP": 60000.00,
      "Premium": 40000.00,
      "General": 25000.00
    },
    "top_events": [
      { "id": "uuid", "title": "Summer Music Festival", "bookings": 120, "revenue": 45000.00 }
    ]
  }
}
```

---

## AI APIs

### GET /ai/recommendations

Get personalized event recommendations. **Requires: Authenticated user.**

**Query Parameters:** `limit` (default: 10)

**Response (200):**
```json
{
  "status": "success",
  "data": [
    {
      "event": { "id": "uuid", "title": "Jazz Night", "event_date": "2026-04-10" },
      "score": 0.92,
      "reason": "Based on your interest in music events"
    }
  ]
}
```

### GET /ai/pricing/{event_id}

Get AI-suggested dynamic pricing. **Requires: Admin role.**

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "event_id": "uuid",
    "suggestions": [
      { "category": "VIP", "current_price": 150.00, "suggested_price": 175.00, "reason": "High demand, 60% sold" },
      { "category": "Premium", "current_price": 75.00, "suggested_price": 75.00, "reason": "Pricing is optimal" },
      { "category": "General", "current_price": 30.00, "suggested_price": 25.00, "reason": "Low demand, consider discount" }
    ]
  }
}
```

### POST /ai/fraud-check

Run fraud detection on a transaction. **Internal use / Admin.**

**Request Body:**
```json
{
  "booking_id": "uuid",
  "user_id": "uuid",
  "amount": 300.00,
  "payment_method": "card"
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "risk_score": 15,
    "risk_level": "low",
    "flags": [],
    "recommendation": "allow"
  }
}
```

### POST /ai/content/generate

Generate event content using AI. **Requires: Admin role.**

**Request Body:**
```json
{
  "event_title": "Summer Music Festival",
  "category": "music",
  "location": "Central Park, NY",
  "date": "2026-07-15",
  "tone": "exciting"
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "description": "Get ready for the ultimate summer experience...",
    "tagline": "Where Music Meets Magic",
    "highlights": ["Live performances by top artists", "Food and beverage stalls", "VIP lounge access"]
  }
}
```

### GET /ai/analytics/insights

Get AI-generated analytics insights. **Requires: Admin role.**

**Query Parameters:** `date_from`, `date_to`

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "insights": [
      "VIP bookings increased 35% this month, driven by the Jazz Night series",
      "Weekend events generate 2.5x more revenue than weekday events",
      "Consider adding more music events — they have the highest conversion rate at 12%"
    ],
    "trends": {
      "booking_trend": "increasing",
      "revenue_trend": "stable",
      "popular_category": "music"
    }
  }
}
```

---

## Rate Limiting

| Endpoint Category | Limit             |
|-------------------|-------------------|
| Auth endpoints    | 10 requests/min   |
| Public endpoints  | 60 requests/min   |
| User endpoints    | 30 requests/min   |
| Admin endpoints   | 60 requests/min   |
| AI endpoints      | 10 requests/min   |
