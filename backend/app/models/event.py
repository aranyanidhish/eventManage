import uuid

from sqlalchemy import Column, Date, DateTime, ForeignKey, String, Text, Time
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Event(Base):
    __tablename__ = "events"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    location = Column(String(255), nullable=False)
    event_date = Column(Date, nullable=False)
    event_time = Column(Time, nullable=False)
    created_by = Column(
        String(36), ForeignKey("users.id"), nullable=False
    )
    category = Column(String(100), nullable=True)
    image_url = Column(String(500), nullable=True)
    status = Column(String(20), nullable=False, default="draft")
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    creator = relationship("User", back_populates="events")
    seats = relationship(
        "Seat", back_populates="event", cascade="all, delete-orphan"
    )
    bookings = relationship("Booking", back_populates="event")
