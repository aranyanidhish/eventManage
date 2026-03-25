from __future__ import annotations

from datetime import date, datetime, time
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SeatCreate(BaseModel):
    category: str = Field(..., max_length=20)
    total_count: int = Field(..., gt=0)
    price: Decimal = Field(..., ge=0, decimal_places=2)


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str
    location: str = Field(..., min_length=1, max_length=255)
    event_date: date
    event_time: time
    category: str = Field(..., max_length=100)
    image_url: Optional[str] = Field(None, max_length=500)
    seats: list[SeatCreate]


class EventUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    location: Optional[str] = Field(None, max_length=255)
    event_date: Optional[date] = None
    event_time: Optional[time] = None
    category: Optional[str] = Field(None, max_length=100)
    image_url: Optional[str] = Field(None, max_length=500)
    status: Optional[str] = Field(None, max_length=20)


class SeatResponse(BaseModel):
    id: str
    category: str
    total_count: int
    available_count: int
    price: Decimal

    model_config = ConfigDict(from_attributes=True)


class EventResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    location: str
    event_date: date
    event_time: time
    category: Optional[str] = None
    image_url: Optional[str] = None
    status: str
    seats: list[SeatResponse] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EventListResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    location: str
    event_date: date
    event_time: time
    category: Optional[str] = None
    image_url: Optional[str] = None
    status: str
    seats_summary: dict = {}
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
