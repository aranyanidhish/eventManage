import math

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.seat import Seat
from app.models.user import User
from app.schemas.booking import BookingCreate
from app.dependencies.auth import get_current_user
from app.utils.helpers import generate_booking_reference

router = APIRouter()


def _serialize_booking(booking):
    """Serialize a booking with event and seat info."""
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
        "created_at": booking.created_at.isoformat() if booking.created_at else None,
        "updated_at": booking.updated_at.isoformat() if booking.updated_at else None,
    }


@router.post("", status_code=201)
def create_booking(
    booking_data: BookingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new booking. Locks the seat row and decrements availability."""
    # Verify event exists
    event = db.query(Event).filter(Event.id == booking_data.event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.status != "published":
        raise HTTPException(status_code=400, detail="Event is not available for booking")

    # Query seat (use row lock for PostgreSQL, skip for SQLite)
    seat_query = db.query(Seat).filter(
        Seat.id == booking_data.seat_id, Seat.event_id == booking_data.event_id
    )
    try:
        seat = seat_query.with_for_update().first()
    except Exception:
        seat = seat_query.first()
    if not seat:
        raise HTTPException(status_code=404, detail="Seat not found for this event")
    if seat.available_count < booking_data.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Only {seat.available_count} seats available",
        )

    # Decrement available count
    seat.available_count -= booking_data.quantity

    # Calculate total
    total_amount = seat.price * booking_data.quantity

    # Create booking
    booking = Booking(
        booking_reference=generate_booking_reference(),
        user_id=current_user.id,
        event_id=booking_data.event_id,
        seat_id=booking_data.seat_id,
        quantity=booking_data.quantity,
        total_amount=total_amount,
        status="pending",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    return {
        "status": "success",
        "message": "Booking created successfully",
        "data": _serialize_booking(booking),
    }


@router.get("")
def list_bookings(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List current user's bookings with pagination."""
    query = db.query(Booking).filter(Booking.user_id == current_user.id)

    total = query.count()
    total_pages = math.ceil(total / limit) if total > 0 else 1
    offset = (page - 1) * limit

    bookings = (
        query.order_by(Booking.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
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


@router.get("/{booking_id}")
def get_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get booking detail. Only the owner or admin can view."""
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != current_user.id and current_user.role not in (
        "admin",
        "super_admin",
    ):
        raise HTTPException(status_code=403, detail="Not authorized to view this booking")
    return {"status": "success", "data": _serialize_booking(booking)}


@router.delete("/{booking_id}")
def cancel_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel a booking. Only the owner or admin can cancel. Restores seat availability."""
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != current_user.id and current_user.role not in (
        "admin",
        "super_admin",
    ):
        raise HTTPException(status_code=403, detail="Not authorized to cancel this booking")
    if booking.status not in ("pending", "confirmed"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel booking with status '{booking.status}'",
        )

    # Restore seat availability
    seat_q = db.query(Seat).filter(Seat.id == booking.seat_id)
    try:
        seat = seat_q.with_for_update().first()
    except Exception:
        seat = seat_q.first()
    if seat:
        seat.available_count += booking.quantity

    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)

    return {
        "status": "success",
        "message": "Booking cancelled successfully",
        "data": _serialize_booking(booking),
    }
