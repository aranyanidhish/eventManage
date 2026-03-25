import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { bookingsAPI } from '../services/api';
import toast from 'react-hot-toast';
import { HiCalendar, HiLocationMarker, HiTicket, HiCreditCard } from 'react-icons/hi';

const statusBadge = (status) => {
  const styles = {
    confirmed: 'bg-green-100 text-green-800',
    pending: 'bg-yellow-100 text-yellow-800',
    cancelled: 'bg-red-100 text-red-800',
    failed: 'bg-red-100 text-red-800',
    paid: 'bg-green-100 text-green-800',
  };
  return styles[status] || 'bg-gray-100 text-gray-800';
};

export default function BookingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    bookingsAPI.getById(id)
      .then(res => setBooking(res.data.data))
      .catch(() => toast.error('Failed to load booking'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(true);
    try {
      await bookingsAPI.cancel(id);
      toast.success('Booking cancelled successfully');
      setBooking(prev => ({ ...prev, status: 'cancelled' }));
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-1/3 bg-gray-200 rounded" />
          <div className="bg-white rounded-xl shadow-md p-8 space-y-4">
            <div className="h-6 w-2/3 bg-gray-200 rounded" />
            <div className="h-4 w-1/2 bg-gray-200 rounded" />
            <div className="h-4 w-1/3 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-700">Booking not found</h2>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Booking Details</h1>
        <Link to="/bookings" className="text-indigo-600 hover:text-indigo-700 font-medium">
          Back to Bookings
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-md p-8 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-sm text-gray-500 mb-1">Booking Reference</p>
            <p className="text-2xl font-bold text-indigo-600 font-mono">
              {booking.booking_reference || booking.id}
            </p>
          </div>
          <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${statusBadge(booking.status)}`}>
            {booking.status}
          </span>
        </div>

        <hr className="border-gray-200 mb-6" />

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <HiCalendar className="w-5 h-5 mr-2 text-indigo-500" />
            Event Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Event</p>
              <p className="font-medium text-gray-900">{booking.event?.title || booking.event_title || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Date</p>
              <p className="font-medium text-gray-900">
                {new Date(booking.event?.event_date || booking.created_at).toLocaleDateString('en-US', {
                  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Location</p>
              <p className="font-medium text-gray-900">{booking.event?.location || booking.location || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Category</p>
              <p className="font-medium text-gray-900">{booking.event?.category || '-'}</p>
            </div>
          </div>
        </div>

        <hr className="border-gray-200 mb-6" />

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <HiTicket className="w-5 h-5 mr-2 text-indigo-500" />
            Ticket Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500">Seat Type</p>
              <p className="font-medium text-gray-900">{booking.seat?.category || '-'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Quantity</p>
              <p className="font-medium text-gray-900">{booking.quantity}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Price per Ticket</p>
              <p className="font-medium text-gray-900">
                ${parseFloat(booking.seat?.price || booking.price || (booking.total_amount || booking.amount || 0) / (booking.quantity || 1)).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <hr className="border-gray-200 mb-6" />

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <HiCreditCard className="w-5 h-5 mr-2 text-indigo-500" />
            Payment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900">
                ${parseFloat(booking.total_amount || booking.amount || 0).toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Payment Status</p>
              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(booking.payment_status || booking.payment?.status || 'pending')}`}>
                {booking.payment_status || booking.payment?.status || 'pending'}
              </span>
            </div>
          </div>
        </div>

        {(booking.status === 'pending' || booking.status === 'confirmed') && (
          <>
            <hr className="border-gray-200 mb-6" />
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="px-6 py-2.5 text-red-600 border-2 border-red-300 rounded-lg font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Booking'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
