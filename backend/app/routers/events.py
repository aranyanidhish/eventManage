import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.event import Event
from app.models.seat import Seat
from app.models.user import User
from app.schemas.event import EventCreate, EventUpdate, SeatResponse
from app.dependencies.auth import get_current_user, require_role

router = APIRouter()


def _build_seats_summary(seats):
    """Build a summary dict from a list of seat objects."""
    summary = {}
    for seat in seats:
        summary[seat.category] = {
            "total": seat.total_count,
            "available": seat.available_count,
            "price": float(seat.price),
        }
    return summary


def _serialize_event_detail(event):
    """Serialize a single event with full seat details."""
    return {
        "id": str(event.id),
        "title": event.title,
        "description": event.description,
        "location": event.location,
        "event_date": event.event_date.isoformat(),
        "event_time": event.event_time.isoformat(),
        "category": event.category,
        "image_url": event.image_url,
        "status": event.status,
        "created_by": str(event.created_by),
        "seats": [
            {
                "id": str(s.id),
                "category": s.category,
                "total_count": s.total_count,
                "available_count": s.available_count,
                "price": float(s.price),
            }
            for s in event.seats
        ],
        "created_at": event.created_at.isoformat() if event.created_at else None,
        "updated_at": event.updated_at.isoformat() if event.updated_at else None,
    }


def _serialize_event_list_item(event):
    """Serialize an event for list view with seats_summary."""
    return {
        "id": str(event.id),
        "title": event.title,
        "description": event.description,
        "location": event.location,
        "event_date": event.event_date.isoformat(),
        "event_time": event.event_time.isoformat(),
        "category": event.category,
        "image_url": event.image_url,
        "status": event.status,
        "seats_summary": _build_seats_summary(event.seats),
        "created_at": event.created_at.isoformat() if event.created_at else None,
    }


@router.get("")
def list_events(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    category: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    location: Optional[str] = None,
    sort_by: Optional[str] = Query("event_date", regex="^(event_date|title|created_at)$"),
    order: Optional[str] = Query("asc", regex="^(asc|desc)$"),
    db: Session = Depends(get_db),
):
    """List published events with pagination, filtering, and sorting."""
    query = db.query(Event).options(joinedload(Event.seats)).filter(
        Event.status == "published"
    )

    if category:
        query = query.filter(Event.category == category)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (Event.title.ilike(search_pattern))
            | (Event.description.ilike(search_pattern))
        )
    if date_from:
        query = query.filter(Event.event_date >= date_from)
    if date_to:
        query = query.filter(Event.event_date <= date_to)
    if location:
        query = query.filter(Event.location.ilike(f"%{location}%"))

    # Sorting
    sort_column = getattr(Event, sort_by, Event.event_date)
    if order == "desc":
        sort_column = sort_column.desc()
    else:
        sort_column = sort_column.asc()
    query = query.order_by(sort_column)

    # Count total before pagination (use a subquery to avoid issues with joinedload)
    total = query.with_entities(Event.id).distinct().count()
    total_pages = math.ceil(total / limit) if total > 0 else 1

    # Paginate
    offset = (page - 1) * limit
    events = query.offset(offset).limit(limit).all()

    # Deduplicate events caused by joinedload producing extra rows
    seen = set()
    unique_events = []
    for event in events:
        if event.id not in seen:
            seen.add(event.id)
            unique_events.append(event)

    items = [_serialize_event_list_item(e) for e in unique_events]

    return {
        "status": "success",
        "data": {
            "items": items,
            "total": total,
            "page": page,
            "page_size": limit,
            "total_pages": total_pages,
        },
    }


@router.get("/{event_id}")
def get_event(event_id: str, db: Session = Depends(get_db)):
    """Get a single event with full seat details."""
    event = (
        db.query(Event)
        .options(joinedload(Event.seats))
        .filter(Event.id == event_id)
        .first()
    )
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"status": "success", "data": _serialize_event_detail(event)}


@router.post("", status_code=201)
def create_event(
    event_data: EventCreate,
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """Create a new event with seats (admin only)."""
    event = Event(
        title=event_data.title,
        description=event_data.description,
        location=event_data.location,
        event_date=event_data.event_date,
        event_time=event_data.event_time,
        category=event_data.category,
        image_url=event_data.image_url,
        status="published",
        created_by=current_user.id,
    )
    db.add(event)
    db.flush()

    for seat_data in event_data.seats:
        seat = Seat(
            event_id=event.id,
            category=seat_data.category,
            total_count=seat_data.total_count,
            available_count=seat_data.total_count,
            price=seat_data.price,
        )
        db.add(seat)

    db.commit()
    db.refresh(event)
    return {
        "status": "success",
        "message": "Event created successfully",
        "data": _serialize_event_detail(event),
    }


@router.put("/{event_id}")
def update_event(
    event_id: str,
    event_data: EventUpdate,
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """Update an event (admin only). Accepts partial fields."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    update_fields = event_data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return {
        "status": "success",
        "message": "Event updated successfully",
        "data": _serialize_event_detail(event),
    }


@router.delete("/{event_id}")
def delete_event(
    event_id: str,
    current_user: User = Depends(require_role("admin", "super_admin")),
    db: Session = Depends(get_db),
):
    """Delete an event (admin only)."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()
    return {"status": "success", "message": "Event deleted successfully"}


@router.get("/{event_id}/seats")
def get_event_seats(event_id: str, db: Session = Depends(get_db)):
    """Get seat availability for an event."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    seats = db.query(Seat).filter(Seat.event_id == event_id).all()
    return {
        "status": "success",
        "data": [
            {
                "id": str(s.id),
                "category": s.category,
                "total_count": s.total_count,
                "available_count": s.available_count,
                "price": float(s.price),
            }
            for s in seats
        ],
    }
