# Deployment Guide

## Environments

| Environment | Purpose                        | URL                           |
|-------------|--------------------------------|-------------------------------|
| Development | Local development              | http://localhost:5173         |
| Staging     | Pre-production testing         | https://staging.yourdomain.com|
| Production  | Live application               | https://yourdomain.com        |

## Infrastructure Requirements

| Component     | Minimum Spec                     | Recommended                    |
|---------------|----------------------------------|--------------------------------|
| App Server    | 2 vCPU, 4 GB RAM                | 4 vCPU, 8 GB RAM              |
| Database      | 2 vCPU, 4 GB RAM, 50 GB SSD     | 4 vCPU, 8 GB RAM, 100 GB SSD  |
| Redis         | 1 vCPU, 1 GB RAM                | 2 vCPU, 2 GB RAM              |
| Storage       | 20 GB for application            | 50 GB with CDN for assets      |

## Docker Production Setup

### Backend Dockerfile

```dockerfile
# backend/Dockerfile
FROM python:3.11-slim AS base

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app ./app
COPY ./alembic ./alembic
COPY alembic.ini .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
```

### Frontend Dockerfile

```dockerfile
# frontend/Dockerfile
FROM node:18-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Production Docker Compose

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    env_file: .env.production
    ports:
      - "8000:8000"
    depends_on:
      - db
      - redis
    restart: always

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend
    restart: always

  db:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    env_file: .env.production
    restart: always

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: always

volumes:
  postgres_data:
  redis_data:
```

## Nginx Configuration

```nginx
# nginx.conf
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Frontend (React SPA)
    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Backend API proxy
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml;
    gzip_min_length 256;
}
```

## SSL/HTTPS Setup

### Using Let's Encrypt (Certbot)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal (added automatically by certbot)
sudo certbot renew --dry-run
```

## CI/CD Pipeline

### GitHub Actions Workflow

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Backend Tests
        run: |
          cd backend
          pip install -r requirements.txt
          pytest --cov=app

      - name: Frontend Tests
        run: |
          cd frontend
          npm ci
          npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4

      - name: Build and Push Docker Images
        run: |
          docker-compose -f docker-compose.prod.yml build
          docker-compose -f docker-compose.prod.yml push

      - name: Deploy to Server
        run: |
          ssh ${{ secrets.DEPLOY_HOST }} "cd /app && docker-compose -f docker-compose.prod.yml pull && docker-compose -f docker-compose.prod.yml up -d"
```

## Database Migration in Production

```bash
# Always backup before migrating
pg_dump -h localhost -U postgres eventmanage > backup_$(date +%Y%m%d_%H%M%S).sql

# Run migrations
docker-compose exec backend alembic upgrade head

# Verify migration
docker-compose exec backend alembic current
```

## Monitoring and Logging

| Tool              | Purpose                          | Setup                        |
|-------------------|----------------------------------|------------------------------|
| Application Logs  | Request/error logging            | Python logging + file output |
| Sentry            | Error tracking and alerting      | `sentry-sdk[fastapi]`       |
| Prometheus        | Metrics collection               | FastAPI middleware            |
| Grafana           | Metrics visualization            | Connect to Prometheus        |
| UptimeRobot       | Uptime monitoring                | External ping monitoring     |

## Backup Strategy

| What               | Frequency   | Retention | Method                       |
|--------------------|-------------|-----------|------------------------------|
| Database (full)    | Daily       | 30 days   | `pg_dump` to cloud storage   |
| Database (WAL)     | Continuous  | 7 days    | PostgreSQL WAL archiving     |
| Application state  | Per deploy  | 10 versions | Docker image tags          |
| Environment config | Per change  | Indefinite | Version controlled (encrypted)|

## Rollback Procedure

### Application Rollback

```bash
# List recent deployments (Docker image tags)
docker images | grep eventmanage

# Roll back to previous version
docker-compose -f docker-compose.prod.yml down
docker tag eventmanage-backend:previous eventmanage-backend:latest
docker-compose -f docker-compose.prod.yml up -d
```

### Database Rollback

```bash
# Revert last migration
docker-compose exec backend alembic downgrade -1

# Restore from backup (last resort)
psql -h localhost -U postgres eventmanage < backup_YYYYMMDD_HHMMSS.sql
```

## Performance Checklist

- [ ] Gzip compression enabled in Nginx
- [ ] Static assets served with long cache headers
- [ ] Database queries optimized with proper indexes
- [ ] Redis caching enabled for frequent queries
- [ ] API response time < 2 seconds (SRS requirement)
- [ ] Frontend bundle size < 500 KB (gzipped)
- [ ] CDN configured for static assets
- [ ] Database connection pooling configured
- [ ] Rate limiting active on all endpoints
