# Database Schema Design

## Overview

This document defines the database schema for the AI-Powered Event Booking System. The database uses **PostgreSQL** as the primary relational database management system.

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ EVENTS : creates
    USERS ||--o{ BOOKINGS : makes
    EVENTS ||--o{ SEATS : has
    EVENTS ||--o{ BOOKINGS : "is booked in"
    SEATS ||--o{ BOOKINGS : "is reserved in"
    BOOKINGS ||--|| PAYMENTS : "is paid via"

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    EVENTS {
        uuid id PK
        varchar title
        text description
        varchar location
        date event_date
        time event_time
        uuid created_by FK
        varchar category
        varchar image_url
        enum status
        timestamp created_at
        timestamp updated_at
    }

    SEATS {
        uuid id PK
        uuid event_id FK
        enum category
        integer total_count
        integer available_count
        decimal price
        timestamp created_at
    }

    BOOKINGS {
        uuid id PK
        varchar booking_reference UK
        uuid user_id FK
        uuid event_id FK
        uuid seat_id FK
        integer quantity
        decimal total_amount
        enum status
        timestamp created_at
        timestamp updated_at
    }

    PAYMENTS {
        uuid id PK
        uuid booking_id FK
        decimal amount
        varchar payment_method
        varchar transaction_id UK
        enum status
        jsonb gateway_response
        timestamp created_at
    }
```

## Tables

### 1. Users

Stores registered user accounts and their roles.

| Column        | Type                     | Constraints                          | Description                      |
|---------------|--------------------------|--------------------------------------|----------------------------------|
| id            | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique user identifier          |
| name          | VARCHAR(255)             | NOT NULL                             | Full name                        |
| email         | VARCHAR(255)             | NOT NULL, UNIQUE                     | Email address (used for login)   |
| password_hash | VARCHAR(255)             | NOT NULL                             | Bcrypt hashed password           |
| role          | ENUM('guest', 'user', 'admin', 'super_admin') | NOT NULL, DEFAULT 'user' | User role for RBAC     |
| is_active     | BOOLEAN                  | NOT NULL, DEFAULT TRUE               | Soft delete / account status     |
| created_at    | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Account creation timestamp       |
| updated_at    | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Last update timestamp            |

### 2. Events

Stores event listings created by admins.

| Column      | Type                     | Constraints                          | Description                      |
|-------------|--------------------------|--------------------------------------|----------------------------------|
| id          | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique event identifier         |
| title       | VARCHAR(255)             | NOT NULL                             | Event title                      |
| description | TEXT                     |                                      | Detailed event description       |
| location    | VARCHAR(255)             | NOT NULL                             | Event venue/location             |
| event_date  | DATE                     | NOT NULL                             | Date of the event                |
| event_time  | TIME                     | NOT NULL                             | Start time of the event          |
| created_by  | UUID                     | NOT NULL, FK -> Users(id)            | Admin who created the event      |
| category    | VARCHAR(100)             |                                      | Event category (concert, sports, etc.) |
| image_url   | VARCHAR(500)             |                                      | Event banner/image URL           |
| status      | ENUM('draft', 'published', 'cancelled', 'completed') | NOT NULL, DEFAULT 'draft' | Event lifecycle status |
| created_at  | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Creation timestamp               |
| updated_at  | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Last update timestamp            |

### 3. Seats

Defines seating categories and availability per event.

| Column          | Type                     | Constraints                          | Description                      |
|-----------------|--------------------------|--------------------------------------|----------------------------------|
| id              | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique seat category identifier |
| event_id        | UUID                     | NOT NULL, FK -> Events(id) ON DELETE CASCADE | Associated event        |
| category        | ENUM('VIP', 'Premium', 'General') | NOT NULL                    | Seating tier                     |
| total_count     | INTEGER                  | NOT NULL, CHECK (total_count > 0)    | Total seats in this category     |
| available_count | INTEGER                  | NOT NULL, CHECK (available_count >= 0) | Currently available seats      |
| price           | DECIMAL(10, 2)           | NOT NULL, CHECK (price >= 0)         | Price per seat                   |
| created_at      | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Creation timestamp               |

**Constraint:** `UNIQUE(event_id, category)` -- one row per category per event.

### 4. Bookings

Tracks ticket reservations made by users.

| Column            | Type                     | Constraints                          | Description                      |
|-------------------|--------------------------|--------------------------------------|----------------------------------|
| id                | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique booking identifier       |
| booking_reference | VARCHAR(20)              | NOT NULL, UNIQUE                     | Human-readable booking code      |
| user_id           | UUID                     | NOT NULL, FK -> Users(id)            | User who made the booking        |
| event_id          | UUID                     | NOT NULL, FK -> Events(id)           | Booked event                     |
| seat_id           | UUID                     | NOT NULL, FK -> Seats(id)            | Selected seat category           |
| quantity          | INTEGER                  | NOT NULL, CHECK (quantity > 0)       | Number of tickets                |
| total_amount      | DECIMAL(10, 2)           | NOT NULL, CHECK (total_amount >= 0)  | Total cost (quantity x price)    |
| status            | ENUM('pending', 'confirmed', 'cancelled', 'completed') | NOT NULL, DEFAULT 'pending' | Booking lifecycle status |
| created_at        | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Booking creation timestamp       |
| updated_at        | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Last update timestamp            |

### 5. Payments

Records payment transactions for bookings.

| Column           | Type                     | Constraints                          | Description                      |
|------------------|--------------------------|--------------------------------------|----------------------------------|
| id               | UUID                     | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique payment identifier       |
| booking_id       | UUID                     | NOT NULL, FK -> Bookings(id)         | Associated booking               |
| amount           | DECIMAL(10, 2)           | NOT NULL, CHECK (amount >= 0)        | Payment amount                   |
| payment_method   | VARCHAR(50)              | NOT NULL                             | Method (card, upi, wallet, etc.) |
| transaction_id   | VARCHAR(255)             | UNIQUE                               | Gateway transaction reference    |
| status           | ENUM('pending', 'success', 'failed', 'refunded') | NOT NULL, DEFAULT 'pending' | Payment status          |
| gateway_response | JSONB                    |                                      | Raw response from payment gateway|
| created_at       | TIMESTAMP WITH TIME ZONE | NOT NULL, DEFAULT NOW()              | Payment timestamp                |

## Indexes

| Table    | Index Name                    | Columns               | Type   | Purpose                          |
|----------|-------------------------------|-----------------------|--------|----------------------------------|
| Users    | idx_users_email               | email                 | UNIQUE | Fast login lookup                |
| Events   | idx_events_date               | event_date            | BTREE  | Filter events by date            |
| Events   | idx_events_status             | status                | BTREE  | Filter by event status           |
| Events   | idx_events_created_by         | created_by            | BTREE  | Admin's events lookup            |
| Seats    | idx_seats_event_category      | event_id, category    | UNIQUE | One category per event           |
| Bookings | idx_bookings_user             | user_id               | BTREE  | User's booking history           |
| Bookings | idx_bookings_event            | event_id              | BTREE  | Event's bookings lookup          |
| Bookings | idx_bookings_reference        | booking_reference     | UNIQUE | Fast booking lookup by reference |
| Payments | idx_payments_booking          | booking_id            | BTREE  | Payment lookup by booking        |
| Payments | idx_payments_transaction      | transaction_id        | UNIQUE | Gateway reconciliation           |

## Relationships Summary

| Relationship         | Type        | Description                                  |
|----------------------|-------------|----------------------------------------------|
| Users -> Events      | One-to-Many | An admin creates many events                 |
| Events -> Seats      | One-to-Many | Each event has up to 3 seat categories       |
| Users -> Bookings    | One-to-Many | A user can have many bookings                |
| Events -> Bookings   | One-to-Many | An event can have many bookings              |
| Seats -> Bookings    | One-to-Many | A seat category can appear in many bookings  |
| Bookings -> Payments | One-to-One  | Each booking has one payment record          |

## Migration Strategy

- **Tool:** Alembic (SQLAlchemy migration framework)
- **Naming Convention:** `YYYY_MM_DD_HHMM_description.py` (e.g., `2026_03_24_1400_create_users_table.py`)
- **Policy:** All migrations must be reversible with proper `downgrade()` functions
- **Production:** Always backup the database before running migrations

## Seed Data

For development environments, seed the following:

1. **Super Admin account** -- default admin user for initial access
2. **Sample events** -- 5-10 events across different categories
3. **Seat configurations** -- VIP, Premium, and General seats per event
4. **Test users** -- accounts for each role (guest, user, admin)
