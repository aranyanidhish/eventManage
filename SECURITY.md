# Security Policy

## Reporting Vulnerabilities

If you discover a security vulnerability, please report it responsibly:

- **Email:** security@yourdomain.com
- **Response time:** We aim to acknowledge reports within 48 hours
- **Disclosure:** Please allow 90 days for a fix before public disclosure

Do **not** open a public GitHub issue for security vulnerabilities.

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.1.x   | Yes       |

## Security Measures

### Authentication & Authorization

| Measure                  | Implementation                                  |
|--------------------------|------------------------------------------------|
| Password Hashing         | bcrypt with salt rounds                         |
| Token Authentication     | JWT with RS256/HS256 signing                    |
| Token Expiry             | Access: 30 min, Refresh: 7 days                |
| Role-Based Access Control| 4 roles: Guest, User, Admin, Super Admin        |
| Session Management       | Stateless JWT (no server-side session storage)  |

### Transport Security

| Measure           | Implementation                                   |
|-------------------|--------------------------------------------------|
| HTTPS             | Enforced in production via Nginx redirect         |
| SSL/TLS           | TLS 1.2+ required, Let's Encrypt certificates     |
| HSTS              | Strict-Transport-Security header enabled          |

### Input Validation & Injection Prevention

| Measure               | Implementation                                |
|-----------------------|-----------------------------------------------|
| SQL Injection         | SQLAlchemy ORM with parameterized queries     |
| XSS Prevention        | React's built-in escaping + CSP headers       |
| CSRF Protection       | SameSite cookie attributes + token validation |
| Input Validation      | Pydantic models (backend), form validation (frontend) |
| File Upload           | Type validation, size limits, malware scanning|

### API Security

| Measure           | Implementation                                   |
|-------------------|--------------------------------------------------|
| CORS              | Restricted to allowed origins only               |
| Rate Limiting     | Per-endpoint limits (10-60 req/min by category)  |
| Request Size      | Maximum payload size enforced                     |
| API Versioning    | Versioned endpoints (`/api/v1/`)                 |

### Data Protection

| Measure                   | Implementation                              |
|---------------------------|---------------------------------------------|
| Sensitive Data Storage    | Passwords hashed, API keys server-side only |
| PCI Compliance            | No raw card data stored; delegated to payment gateway |
| Environment Variables     | Secrets stored in `.env`, never committed   |
| Database Access           | Least-privilege database users per service  |
| Logging                   | Sensitive data (passwords, tokens) excluded from logs |

### AI Service Security

| Measure               | Implementation                                |
|-----------------------|-----------------------------------------------|
| API Key Storage       | Server-side only, never exposed to frontend   |
| Prompt Injection      | Input sanitization before AI processing       |
| Response Validation   | AI outputs validated against expected schemas |
| Rate Limiting         | 10 requests/min per user for AI endpoints     |
| Cost Controls         | Token budgets and daily spending limits        |

### Fraud Detection

The system includes an AI-powered Fraud Detection Agent that monitors:

- New accounts making high-value bookings
- Multiple rapid bookings from the same user
- Geographic mismatches between session and billing
- Unusual payment patterns
- Bulk ticket purchases

See [AI Agents - Fraud Detection](docs/AI_AGENTS.md#3-fraud-detection-agent) for details.

## Security Checklist for Contributors

When submitting code changes, verify:

- [ ] No secrets or API keys in committed code
- [ ] User input is validated on both frontend and backend
- [ ] New endpoints have appropriate authentication and authorization checks
- [ ] Database queries use the ORM (no raw SQL without parameterization)
- [ ] Error messages do not expose internal system details
- [ ] New dependencies are from trusted sources and up to date
- [ ] Sensitive data is not logged

## Dependency Management

- Dependencies are regularly audited for known vulnerabilities
- Backend: `pip-audit` for Python package scanning
- Frontend: `npm audit` for Node.js package scanning
- Automated alerts via GitHub Dependabot
