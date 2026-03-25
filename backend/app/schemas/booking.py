from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Generic, Optional, TypeVar

from pydantic import BaseModel, ConfigDict, Field


class BookingCreate(BaseModel):
    event_id: str
    seat_id: str
    quantity: int = Field(..., gt=0)


class BookingEventInfo(BaseModel):
    id: str
    title: str
    event_date: str
    location: str

    model_config = ConfigDict(from_attributes=True)


class BookingSeatInfo(BaseModel):
    id: str
    category: str
    price: Decimal

    model_config = ConfigDict(from_attributes=True)


class BookingResponse(BaseModel):
    id: str
    booking_reference: str
    user_id: str
    event_id: str
    seat_id: str
    quantity: int
    total_amount: Decimal
    status: str
    event: Optional[BookingEventInfo] = None
    seat: Optional[BookingSeatInfo] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int
