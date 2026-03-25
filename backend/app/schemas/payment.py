from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class PaymentCreate(BaseModel):
    booking_id: str
    payment_method: str


class PaymentResponse(BaseModel):
    id: str
    booking_id: str
    amount: Decimal
    payment_method: str
    transaction_id: Optional[str] = None
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
