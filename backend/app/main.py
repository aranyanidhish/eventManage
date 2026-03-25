from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: create tables on startup (dev mode)."""
    if settings.APP_ENV == "development":
        # Import all models so Base.metadata knows about them
        import app.models  # noqa: F401

        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Event Booking API",
    description="AI-Powered Event Booking System",
    version="1.0.0",
    lifespan=lifespan,
    redirect_slashes=False,
)

# CORS middleware
origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers (created by another agent in app/routers/)
try:
    from app.routers import auth, events, bookings, payments, admin

    app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
    app.include_router(events.router, prefix="/api/v1/events", tags=["Events"])
    app.include_router(bookings.router, prefix="/api/v1/bookings", tags=["Bookings"])
    app.include_router(payments.router, prefix="/api/v1/payments", tags=["Payments"])
    app.include_router(admin.router, prefix="/api/v1/admin", tags=["Admin"])
except ImportError:
    # Routers not yet created by the other agent; app still starts for testing
    pass


@app.get("/")
async def root():
    return {"status": "ok", "message": "Event Booking API"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
