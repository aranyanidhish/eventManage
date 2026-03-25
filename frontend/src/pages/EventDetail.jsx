import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { eventsAPI, bookingsAPI, paymentsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiCalendar, HiClock, HiLocationMarker, HiTag } from 'react-icons/hi';

const categoryOrder = ['VIP', 'Premium', 'General'];

const categoryStyles = {
  VIP: { accent: 'bg-indigo-600', label: 'text-indigo-700', border: 'border-indigo-200', bg: 'bg-indigo-50' },
  Premium: { accent: 'bg-purple-600', label: 'text-purple-700', border: 'border-purple-200', bg: 'bg-purple-50' },
  General: { accent: 'bg-blue-600', label: 'text-blue-700', border: 'border-blue-200', bg: 'bg-blue-50' },
};

function buildSeatGrid(seat) {
  const total = seat.total_count;
  const available = seat.available_count;
  const booked = total - available;
  const cols = total <= 20 ? 5 : total <= 50 ? 8 : 10;
  const seatItems = [];
  for (let i = 1; i <= total; i++) {
    seatItems.push({
      number: i,
      label: `${seat.category[0]}${i}`,
      booked: i <= booked,
    });
  }
  return { seatItems, cols };
}

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState({});
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      eventsAPI.getById(id),
      eventsAPI.getSeats(id),
    ])
      .then(([eventRes, seatsRes]) => {
        setEvent(eventRes.data.data);
        const seatsData = seatsRes.data.data;
        setSeats(Array.isArray(seatsData) ? seatsData : []);
      })
      .catch(() => toast.error('Failed to load event details'))
      .finally(() => setLoading(false));
  }, [id]);

  const sortedSeats = useMemo(() => {
    return [...seats].sort((a, b) => {
      const ai = categoryOrder.indexOf(a.category);
      const bi = categoryOrder.indexOf(b.category);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [seats]);

  const toggleSeat = (seatCategoryId, seatNumber) => {
    setSelected(prev => {
      const key = `${seatCategoryId}-${seatNumber}`;
      const updated = { ...prev };
      if (updated[key]) {
        delete updated[key];
      } else {
        updated[key] = { seatCategoryId, seatNumber };
      }
      return updated;
    });
  };

  const selectedByCat = useMemo(() => {
    const map = {};
    Object.values(selected).forEach(({ seatCategoryId, seatNumber }) => {
      if (!map[seatCategoryId]) map[seatCategoryId] = [];
      map[seatCategoryId].push(seatNumber);
    });
    return map;
  }, [selected]);

  const summaryItems = useMemo(() => {
    return seats
      .filter(s => selectedByCat[s.id]?.length > 0)
      .map(s => ({
        seat: s,
        count: selectedByCat[s.id].length,
        seatLabels: selectedByCat[s.id].sort((a, b) => a - b).map(n => `${s.category[0]}${n}`),
        subtotal: selectedByCat[s.id].length * parseFloat(s.price),
      }));
  }, [seats, selectedByCat]);

  const grandTotal = summaryItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalSelected = Object.keys(selected).length;

  const handleBook = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to book');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }
    if (totalSelected === 0) {
      toast.error('Please select at least one seat');
      return;
    }

    setBooking(true);
    try {
      const bookingResults = [];
      for (const item of summaryItems) {
        const bookingRes = await bookingsAPI.create({
          event_id: id,
          seat_id: item.seat.id,
          quantity: item.count,
        });
        bookingResults.push(bookingRes.data.data);
      }

      for (const bookingData of bookingResults) {
        try {
          await paymentsAPI.create({
            booking_id: bookingData.id,
            payment_method: 'card',
          });
        } catch {
          // Payment may fail but booking was created
        }
      }

      toast.success(`${totalSelected} seat${totalSelected > 1 ? 's' : ''} booked successfully!`);
      navigate('/bookings');
    } catch (err) {
      const message = err.response?.data?.detail || err.response?.data?.message || 'Failed to create booking';
      toast.error(message);
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-2/3 bg-gray-200 rounded" />
          <div className="h-4 w-1/2 bg-gray-200 rounded" />
          <div className="h-32 bg-gray-200 rounded-xl" />
          <div className="h-64 bg-gray-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-700">Event not found</h2>
        <p className="text-gray-500 mt-2">The event you are looking for does not exist.</p>
      </div>
    );
  }

  const eventDate = new Date(event.event_date + 'T00:00:00');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Event Info */}
      <div className="bg-white rounded-xl shadow-md p-6 md:p-8 mb-8">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${
            categoryStyles[event.category]?.accent || 'bg-indigo-600'
          }`}>
            {event.category}
          </span>
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            event.status === 'published'
              ? 'bg-green-100 text-green-800'
              : 'bg-yellow-100 text-yellow-800'
          }`}>
            {event.status}
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{event.title}</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="flex items-center text-gray-600">
            <HiCalendar className="w-5 h-5 mr-2 text-indigo-500" />
            {eventDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
          <div className="flex items-center text-gray-600">
            <HiClock className="w-5 h-5 mr-2 text-indigo-500" />
            {event.event_time}
          </div>
          <div className="flex items-center text-gray-600">
            <HiLocationMarker className="w-5 h-5 mr-2 text-indigo-500" />
            {event.location}
          </div>
          <div className="flex items-center text-gray-600">
            <HiTag className="w-5 h-5 mr-2 text-indigo-500" />
            {event.category}
          </div>
        </div>

        <div className="prose max-w-none text-gray-700">
          <p>{event.description}</p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 mb-6 px-1">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-emerald-500 border-2 border-emerald-600" />
          <span className="text-sm text-gray-600 font-medium">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gray-300 border-2 border-gray-400" />
          <span className="text-sm text-gray-600 font-medium">Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-indigo-500 border-2 border-indigo-600" />
          <span className="text-sm text-gray-600 font-medium">Selected</span>
        </div>
      </div>

      {/* Stage */}
      <div className="mb-8">
        <div className="bg-gray-800 text-white text-center py-3 rounded-t-xl text-sm font-semibold tracking-widest uppercase">
          Stage
        </div>
        <div className="bg-gradient-to-b from-gray-100 to-white rounded-b-xl border border-t-0 border-gray-200 p-6 space-y-8">
          {sortedSeats.map(seat => {
            const style = categoryStyles[seat.category] || categoryStyles.General;
            const { seatItems, cols } = buildSeatGrid(seat);
            const selectedInCat = selectedByCat[seat.id] || [];

            return (
              <div key={seat.id}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${style.accent}`} />
                    <h3 className={`text-lg font-bold ${style.label}`}>{seat.category}</h3>
                    <span className="text-sm text-gray-500 font-medium">
                      ${parseFloat(seat.price).toFixed(2)} / seat
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    <span className="font-semibold text-gray-700">{seat.available_count}</span> / {seat.total_count} available
                    {selectedInCat.length > 0 && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">
                        {selectedInCat.length} selected
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                  {seatItems.map(item => {
                    const isSelected = selected[`${seat.id}-${item.number}`];
                    let btnClass = '';
                    let disabled = false;

                    if (item.booked) {
                      btnClass = 'bg-gray-300 border-gray-400 text-gray-500 cursor-not-allowed';
                      disabled = true;
                    } else if (isSelected) {
                      btnClass = 'bg-indigo-500 border-indigo-600 text-white shadow-md scale-105';
                    } else {
                      btnClass = 'bg-emerald-500 border-emerald-600 text-white hover:bg-emerald-400 hover:scale-105 cursor-pointer';
                    }

                    return (
                      <button
                        key={item.number}
                        disabled={disabled}
                        onClick={() => !disabled && toggleSeat(seat.id, item.number)}
                        title={item.booked ? `${item.label} - Booked` : isSelected ? `${item.label} - Click to deselect` : `${item.label} - Click to select`}
                        className={`aspect-square rounded-md border-2 text-[10px] sm:text-xs font-bold flex items-center justify-center transition-all duration-150 ${btnClass}`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Booking Summary */}
      {totalSelected > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Booking Summary
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({totalSelected} seat{totalSelected > 1 ? 's' : ''})
            </span>
          </h3>

          <div className="divide-y divide-gray-100 mb-4">
            {summaryItems.map(({ seat, count, seatLabels, subtotal }) => (
              <div key={seat.id} className="py-3">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold text-white ${categoryStyles[seat.category]?.accent || 'bg-indigo-600'} mr-2`}>
                      {seat.category}
                    </span>
                    <span className="text-sm text-gray-600">
                      ${parseFloat(seat.price).toFixed(2)} x {count}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-900">${subtotal.toFixed(2)}</p>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Seats: {seatLabels.join(', ')}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 border-t-2 border-gray-200 mb-5">
            <p className="text-base font-semibold text-gray-900">Grand Total</p>
            <p className="text-2xl font-bold text-gray-900">${grandTotal.toFixed(2)}</p>
          </div>

          {!isAuthenticated && (
            <p className="text-amber-600 text-sm mb-4 font-medium">
              Please login to book tickets.
            </p>
          )}

          <button
            onClick={handleBook}
            disabled={booking}
            className="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {booking ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </span>
            ) : !isAuthenticated ? (
              'Login to Book'
            ) : (
              `Book ${totalSelected} Seat${totalSelected > 1 ? 's' : ''} - $${grandTotal.toFixed(2)}`
            )}
          </button>
        </div>
      )}
    </div>
  );
}
