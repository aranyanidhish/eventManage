import uuid as uuid_mod

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.booking import Booking
from app.models.payment import Payment
from app.models.user import User
from app.schemas.payment import PaymentCreate
from app.dependencies.auth import get_current_user

router = APIRouter()


def _serialize_payment(payment):
    """Serialize a payment record."""
    return {
        "id": str(payment.id),
        "booking_id": str(payment.booking_id),
        "amount": float(payment.amount),
        "payment_method": payment.payment_method,
        "transaction_id": payment.transaction_id,
        "status": payment.status,
        "created_at": payment.created_at.isoformat() if payment.created_at else None,
    }


@router.post("", status_code=201)
def create_payment(
    payment_data: PaymentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Process a payment for a booking."""
    booking = db.query(Booking).filter(Booking.id == payment_data.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if booking.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to pay for this booking")
    if booking.status != "pending":
        raise HTTPException(
            status_code=400,
            detail=f"Booking is not in pending status (current: {booking.status})",
        )

    # Check if payment already exists
    existing_payment = (
        db.query(Payment).filter(Payment.booking_id == booking.id).first()
    )
    if existing_payment:
        raise HTTPException(status_code=400, detail="Payment already exists for this booking")

    # Create payment record
    payment = Payment(
        booking_id=booking.id,
        amount=booking.total_amount,
        payment_method=payment_data.payment_method,
        transaction_id=f"TXN-{uuid_mod.uuid4().hex[:12].upper()}",
        status="success",
    )
    db.add(payment)

    # Update booking status
    booking.status = "confirmed"

    db.commit()
    db.refresh(payment)

    return {
        "status": "success",
        "message": "Payment processed successfully",
        "data": _serialize_payment(payment),
    }


@router.get("/{payment_id}")
def get_payment(
    payment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get payment detail. Only the booking owner or admin can view."""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    # Check ownership via the associated booking
    booking = db.query(Booking).filter(Booking.id == payment.booking_id).first()
    if booking and booking.user_id != current_user.id and current_user.role not in (
        "admin",
        "super_admin",
    ):
        raise HTTPException(status_code=403, detail="Not authorized to view this payment")

    return {"status": "success", "data": _serialize_payment(payment)}


@router.post("/webhook")
def payment_webhook():
    """Receive payment gateway webhooks."""
    return {"status": "success", "message": "Webhook processed"}
