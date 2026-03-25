import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.payment import Payment
from app.models.seat import Seat
from app.models.user import User
from app.dependencies.auth import require_role

router = APIRouter()


class RoleUpdate(BaseModel):
    role: str


def _serialize_user(user):
    """Serialize a user record."""
    return {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def _serialize_booking(booking):
    """Serialize a booking with event and seat info for admin views."""
    event_info = None
    if booking.event:
        event_info = {
            "id": str(booking.event.id),
            "title": booking.event.title,
            "event_date": booking.event.event_date.isoformat(),
            "location": booking.event.location,
        }
    seat_info = None
    if booking.seat:
        seat_info = {
            "id": str(booking.seat.id),
            "category": booking.seat.category,
            "price": float(booking.seat.price),
        }
    user_info = None
    if booking.user:
        user_info = {
            "id": str(booking.user.id),
            "name": booking.user.name,
            "email": booking.user.email,
        }
    return {
        "id": str(booking.id),
        "booking_reference": booking.booking_reference,
        "user_id": str(booking.user_id),
        "event_id": str(booking.event_id),
        "seat_id": str(booking.seat_id),
        "quantity": booking.quantity,
        "total_amount": float(booking.total_amount),
        "status": booking.status,
        "event": event_info,
        "seat": seat_info,
        "user": user_info,
        "created_at": booking.created_at.isoformat() if booking.created_at else None,
        "updated_at": booking.updated_at.isoformat() if booking.updated_at else None,
    }


@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    role: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """List all users with pagination and optional filters (admin only)."""
    query = db.query(User)

    if role:
        query = query.filter(User.role == role)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (User.name.ilike(search_pattern)) | (User.email.ilike(search_pattern))
        )

    total = query.count()
    total_pages = math.ceil(total / limit) if total > 0 else 1
    offset = (page - 1) * limit

    users = query.order_by(User.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "status": "success",
        "data": {
            "items": [_serialize_user(u) for u in users],
            "total": total,
            "page": page,
            "page_size": limit,
            "total_pages": total_pages,
        },
    }


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: str,
    role_data: RoleUpdate,
    current_user: User = Depends(require_role("super_admin")),
    db: Session = Depends(get_db),
):
    """Change a user's role (super_admin only)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    valid_roles = ("user", "admin", "super_admin")
    if role_data.role not in valid_roles:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role. Must be one of: {', '.join(valid_roles)}",
        )

    user.role = role_data.role
    db.commit()
    db.refresh(user)

    return {
        "status": "success",
        "message": "User role updated successfully",
        "data": _serialize_user(user),
    }


@router.get("/bookings")
def list_all_bookings(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    status: Optional[str] = None,
    event_id: Optional[str] = None,
    user_id: Optional[str] = None,
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """List all bookings with pagination and optional filters (admin only)."""
    query = db.query(Booking)

    if status:
        query = query.filter(Booking.status == status)
    if event_id:
        query = query.filter(Booking.event_id == event_id)
    if user_id:
        query = query.filter(Booking.user_id == user_id)

    total = query.count()
    total_pages = math.ceil(total / limit) if total > 0 else 1
    offset = (page - 1) * limit

    bookings = (
        query.order_by(Booking.created_at.desc()).offset(offset).limit(limit).all()
    )

    return {
        "status": "success",
        "data": {
            "items": [_serialize_booking(b) for b in bookings],
            "total": total,
            "page": page,
            "page_size": limit,
            "total_pages": total_pages,
        },
    }


@router.get("/analytics")
def get_analytics(
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """Get aggregate analytics data (admin only)."""
    # Total revenue from successful payments
    total_revenue_result = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.status == "success")
        .scalar()
    )
    total_revenue = float(total_revenue_result)

    # Totals
    total_bookings = db.query(func.count(Booking.id)).scalar()
    total_events = db.query(func.count(Event.id)).scalar()
    total_users = db.query(func.count(User.id)).scalar()

    # Bookings by status
    bookings_by_status_rows = (
        db.query(Booking.status, func.count(Booking.id))
        .group_by(Booking.status)
        .all()
    )
    bookings_by_status = {row[0]: row[1] for row in bookings_by_status_rows}

    # Revenue by event category
    revenue_by_category_rows = (
        db.query(Event.category, func.coalesce(func.sum(Payment.amount), 0))
        .join(Booking, Booking.event_id == Event.id)
        .join(Payment, Payment.booking_id == Booking.id)
        .filter(Payment.status == "success")
        .group_by(Event.category)
        .all()
    )
    revenue_by_category = {
        row[0] or "uncategorized": float(row[1]) for row in revenue_by_category_rows
    }

    # Top events by number of bookings
    top_events_rows = (
        db.query(
            Event.id,
            Event.title,
            Event.category,
            func.count(Booking.id).label("booking_count"),
            func.coalesce(func.sum(Booking.total_amount), 0).label("total_revenue"),
        )
        .join(Booking, Booking.event_id == Event.id)
        .group_by(Event.id, Event.title, Event.category)
        .order_by(func.count(Booking.id).desc())
        .limit(10)
        .all()
    )
    top_events = [
        {
            "id": str(row[0]),
            "title": row[1],
            "category": row[2],
            "booking_count": row[3],
            "total_revenue": float(row[4]),
        }
        for row in top_events_rows
    ]

    return {
        "status": "success",
        "data": {
            "total_revenue": total_revenue,
            "total_bookings": total_bookings,
            "total_events": total_events,
            "total_users": total_users,
            "bookings_by_status": bookings_by_status,
            "revenue_by_category": revenue_by_category,
            "top_events": top_events,
        },
    }
