# Contributing Guidelines

Thank you for your interest in contributing to the AI-Powered Event Booking System. This guide will help you get started.

## Getting Started

1. Read the [Setup Guide](docs/SETUP.md) to configure your development environment
2. Familiarize yourself with the [Architecture](docs/ARCHITECTURE.md)
3. Check open issues for tasks labeled `good first issue` or `help wanted`

## Development Workflow

### 1. Branch Naming

Create a branch from `main` using the following convention:

| Prefix      | Usage                        | Example                        |
|-------------|------------------------------|--------------------------------|
| `feature/`  | New features                 | `feature/add-event-search`     |
| `bugfix/`   | Bug fixes                    | `bugfix/fix-seat-availability` |
| `hotfix/`   | Urgent production fixes      | `hotfix/payment-webhook-error` |
| `refactor/` | Code refactoring             | `refactor/booking-service`     |
| `docs/`     | Documentation changes        | `docs/update-api-docs`         |
| `test/`     | Adding or updating tests     | `test/add-booking-tests`       |

### 2. Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/) format:

```
<type>(<scope>): <description>

[optional body]
```

**Types:**
| Type       | Usage                              |
|------------|------------------------------------|
| `feat`     | New feature                        |
| `fix`      | Bug fix                            |
| `docs`     | Documentation only                 |
| `refactor` | Code change (no feature/fix)       |
| `test`     | Adding or updating tests           |
| `chore`    | Build, CI, dependency updates      |
| `style`    | Formatting, whitespace, etc.       |
| `perf`     | Performance improvement            |

**Examples:**
```
feat(booking): add seat selection validation
fix(auth): resolve JWT refresh token expiry issue
docs(api): update payment endpoint examples
test(events): add integration tests for event CRUD
```

### 3. Pull Request Process

1. Create your feature branch from `main`
2. Make your changes with appropriate tests
3. Ensure all tests pass: `pytest` (backend), `npm test` (frontend)
4. Ensure linting passes: `ruff check` (backend), `npm run lint` (frontend)
5. Update documentation if your changes affect API behavior or configuration
6. Submit a pull request with:
   - Clear title following commit message format
   - Description of what and why
   - Link to related issue (if applicable)
   - Screenshots for UI changes

## Code Standards

### Backend (Python / FastAPI)

- Follow **PEP 8** style guide
- Use **Ruff** for linting and formatting
- Use **type hints** for all function signatures
- Use **Pydantic** models for request/response validation
- Write **docstrings** for public functions and classes
- Keep functions small and focused (< 30 lines)
- Use dependency injection for database sessions and services

```python
# Good
async def get_event(event_id: UUID, db: Session = Depends(get_db)) -> EventResponse:
    """Retrieve an event by ID."""
    event = await event_service.get_by_id(db, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event

# Bad
async def get_event(id, db):
    e = db.query(Event).get(id)
    return e
```

### Frontend (React / TypeScript)

- Use **TypeScript** for all new files
- Use **ESLint + Prettier** for linting and formatting
- Use **functional components** with hooks
- Name components in **PascalCase**, utilities in **camelCase**
- Keep components focused -- extract when a component exceeds ~150 lines
- Use **Tailwind CSS** utility classes (avoid custom CSS unless necessary)

```tsx
// Good
interface EventCardProps {
  event: Event;
  onBook: (eventId: string) => void;
}

const EventCard: React.FC<EventCardProps> = ({ event, onBook }) => {
  return (
    <div className="rounded-lg shadow-md p-4">
      <h3 className="text-lg font-semibold">{event.title}</h3>
      <button onClick={() => onBook(event.id)}>Book Now</button>
    </div>
  );
};
```

### Database

- Use **Alembic** for all schema changes -- never modify the database directly
- Migration names: descriptive of the change (e.g., `add_category_to_events`)
- Always write `downgrade()` functions for reversibility
- Add indexes for columns used in WHERE clauses and JOIN conditions

## Testing Requirements

- All new features must include tests
- Bug fixes must include a test that reproduces the bug
- Maintain coverage targets: 80%+ (backend), 70%+ (frontend)
- See [Testing Strategy](docs/TESTING.md) for detailed guidelines

## AI Agent Development

When adding or modifying AI agents:

- Document the agent in [AI_AGENTS.md](docs/AI_AGENTS.md)
- Include mock responses for testing (never make real API calls in tests)
- Implement fallback behavior for when the AI service is unavailable
- Set appropriate rate limits and token budgets
- Never expose API keys in client-side code

## Review Process

All pull requests require:

1. **At least 1 approval** from a maintainer
2. **All CI checks passing** (tests, linting, build)
3. **No merge conflicts** with `main`

Reviewers will check for:
- Correctness and completeness
- Test coverage
- Code style and conventions
- Security considerations
- Documentation updates

## Reporting Issues

### Bug Reports

Include:
- Steps to reproduce
- Expected vs. actual behavior
- Browser/OS/environment details
- Screenshots or error logs (if applicable)

### Feature Requests

Include:
- Description of the feature
- Use case / motivation
- Suggested implementation approach (optional)
