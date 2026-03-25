# Development Environment Setup

## Prerequisites

| Tool           | Minimum Version | Installation                        |
|----------------|-----------------|-------------------------------------|
| Node.js        | v18+            | https://nodejs.org/                 |
| npm             | v9+             | Comes with Node.js                  |
| Python         | 3.10+           | https://www.python.org/             |
| pip            | Latest          | Comes with Python                   |
| PostgreSQL     | 15+             | https://www.postgresql.org/         |
| Redis          | 7+              | https://redis.io/                   |
| Git            | 2.30+           | https://git-scm.com/               |
| Docker (optional) | 24+          | https://www.docker.com/             |

## Clone the Repository

```bash
git clone https://github.com/your-org/eventManage.git
cd eventManage
```

## Environment Variables

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

### `.env.example`

```env
# Application
APP_ENV=development
DEBUG=true
SECRET_KEY=your-secret-key-here

# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/eventmanage
DB_POOL_SIZE=10

# Redis
REDIS_URL=redis://localhost:6379/0

# JWT
JWT_SECRET_KEY=your-jwt-secret-key
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# AI Services
AI_PRIMARY_PROVIDER=openai
OPENAI_API_KEY=sk-your-openai-key
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key

# Payment Gateway
PAYMENT_GATEWAY_KEY=your-gateway-key
PAYMENT_GATEWAY_SECRET=your-gateway-secret
PAYMENT_GATEWAY_WEBHOOK_SECRET=your-webhook-secret

# Frontend
VITE_API_BASE_URL=http://localhost:8000/api/v1

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Backend Setup

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Linux/Mac
# venv\Scripts\activate    # Windows
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Set Up Database

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE eventmanage;"

# Run migrations
alembic upgrade head

# Seed development data
python scripts/seed.py
```

### 4. Start the Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`. Interactive docs at `http://localhost:8000/docs` (Swagger UI).

## Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Start the Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`.

## Docker Setup (Recommended)

Start all services with a single command:

```bash
docker-compose up -d
```

### `docker-compose.yml` Services

| Service    | Port  | Description                     |
|------------|-------|---------------------------------|
| frontend   | 5173  | React development server        |
| backend    | 8000  | FastAPI application             |
| db         | 5432  | PostgreSQL database             |
| redis      | 6379  | Redis cache                     |

### Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Run migrations inside container
docker-compose exec backend alembic upgrade head

# Seed database
docker-compose exec backend python scripts/seed.py

# Stop all services
docker-compose down

# Reset database (destructive)
docker-compose down -v
docker-compose up -d
```

## Running Tests

### Backend Tests

```bash
cd backend
source venv/bin/activate
pytest                          # Run all tests
pytest tests/unit/              # Unit tests only
pytest tests/integration/       # Integration tests only
pytest --cov=app --cov-report=html  # With coverage report
```

### Frontend Tests

```bash
cd frontend
npm test                        # Run all tests
npm run test:coverage           # With coverage report
```

## Code Quality

### Backend

```bash
# Linting
ruff check app/

# Formatting
ruff format app/

# Type checking
mypy app/
```

### Frontend

```bash
# Linting
npm run lint

# Formatting
npm run format

# Type checking
npm run type-check
```

## Common Issues & Troubleshooting

### Port Already in Use

```bash
# Find and kill the process using the port
lsof -i :8000
kill -9 <PID>
```

### Database Connection Error

- Verify PostgreSQL is running: `pg_isready`
- Check `DATABASE_URL` in `.env` matches your PostgreSQL credentials
- Ensure the `eventmanage` database exists

### CORS Errors in Browser

- Verify `CORS_ORIGINS` in `.env` includes your frontend URL
- Ensure the backend is running and accessible

### AI API Errors

- Verify API keys are set correctly in `.env`
- Check API key quotas and billing status
- AI features gracefully degrade when keys are missing (see [AI Agents docs](AI_AGENTS.md#fallback-behavior))

### Redis Connection Error

- Verify Redis is running: `redis-cli ping` (should return `PONG`)
- Check `REDIS_URL` in `.env`
- The app can run without Redis (caching will be disabled)

## IDE Recommendations

### VS Code Extensions

- **Python:** `ms-python.python`, `ms-python.vscode-pylance`
- **React:** `dsznajder.es7-react-js-snippets`
- **Tailwind CSS:** `bradlc.vscode-tailwindcss`
- **ESLint:** `dbaeumer.vscode-eslint`
- **Prettier:** `esbenp.prettier-vscode`
- **Docker:** `ms-azuretools.vscode-docker`
