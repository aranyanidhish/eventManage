# AI-Powered Event Booking System

An event booking web application with AI-assisted features including personalized recommendations, dynamic pricing, fraud detection, automated content generation, and intelligent analytics.

## Key Features

- **User Authentication** -- JWT-based signup/login with role-based access control
- **Event Management** -- Create, edit, publish, and manage events with rich details
- **3-Tier Seating** -- VIP, Premium, and General categories with real-time availability tracking
- **Ticket Booking** -- Seat selection, booking confirmation, and booking management
- **Payment Processing** -- Secure payment gateway integration with transaction tracking
- **Admin Dashboard** -- Event management, booking oversight, revenue analytics
- **AI-Powered Agents** -- Recommendation, pricing, fraud detection, content generation, and analytics

## Tech Stack

| Layer      | Technology                    |
|------------|-------------------------------|
| Frontend   | React 18, Tailwind CSS, Vite  |
| Backend    | Python, FastAPI, SQLAlchemy   |
| Database   | PostgreSQL                    |
| Cache      | Redis                         |
| AI         | OpenAI GPT-4 / Anthropic Claude |
| Auth       | JWT (python-jose, bcrypt)     |
| Testing    | pytest, Jest, Playwright      |

## User Roles

| Role        | Capabilities                                              |
|-------------|-----------------------------------------------------------|
| Guest       | Browse and view events                                    |
| User        | Book tickets, manage bookings, view recommendations       |
| Admin       | Create/manage events, view all bookings, access analytics |
| Super Admin | All admin permissions + manage users and assign roles     |

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-org/eventManage.git
cd eventManage

# Start with Docker (recommended)
cp .env.example .env
docker-compose up -d

# Or set up manually -- see docs/SETUP.md
```

**Application URLs:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs (Swagger): http://localhost:8000/docs

## Project Structure

```
eventManage/
├── frontend/                # React + Tailwind frontend
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page-level components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── context/         # State management
│   │   ├── services/        # API service layer
│   │   └── utils/           # Helpers and utilities
│   └── package.json
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── routers/         # API route handlers
│   │   ├── services/        # Business logic
│   │   └── middleware/      # Auth, CORS, rate limiting
│   ├── alembic/             # Database migrations
│   ├── tests/               # Backend test suite
│   └── requirements.txt
├── docs/                    # Project documentation
└── docker-compose.yml
```

## Documentation

| Document                                              | Description                          |
|-------------------------------------------------------|--------------------------------------|
| [Setup Guide](docs/SETUP.md)                         | Development environment setup        |
| [Architecture](docs/ARCHITECTURE.md)                 | System design and data flows         |
| [API Documentation](docs/API_DOCUMENTATION.md)       | REST API reference with examples     |
| [Database Schema](docs/DATABASE_SCHEMA.md)           | Tables, relationships, and indexes   |
| [AI Agents](docs/AI_AGENTS.md)                       | AI agent design and configuration    |
| [Testing Strategy](docs/TESTING.md)                  | Testing approach and guidelines      |
| [Deployment Guide](docs/DEPLOYMENT.md)               | Production deployment instructions   |
| [Contributing](CONTRIBUTING.md)                      | Contribution guidelines              |
| [Security Policy](SECURITY.md)                       | Security measures and reporting      |
| [Changelog](CHANGELOG.md)                            | Version history                      |

## Contributing

We welcome contributions. Please read our [Contributing Guidelines](CONTRIBUTING.md) before submitting a pull request.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
