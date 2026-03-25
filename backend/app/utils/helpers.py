from __future__ import annotations

import random
import string
from datetime import datetime, timezone
from typing import Any, Optional


def generate_booking_reference() -> str:
    """Generate a unique booking reference in the format EVT-{YEAR}-{RANDOM}."""
    year = datetime.now(timezone.utc).year
    random_chars = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"EVT-{year}-{random_chars}"


def api_response(
    status: str,
    message: str,
    data: Optional[Any] = None,
    errors: Optional[Any] = None,
) -> dict:
    """Standard API response wrapper."""
    response = {
        "status": status,
        "message": message,
    }
    if data is not None:
        response["data"] = data
    if errors is not None:
        response["errors"] = errors
    return response
