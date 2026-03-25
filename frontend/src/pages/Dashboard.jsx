import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookingsAPI } from '../services/api';
import { HiTicket, HiCalendar, HiCurrencyDollar } from 'react-icons/hi';

const statusBadge = (status) => {
  const styles = {
    confirmed: 'bg-green-100 text-green-800',
    pending: 'bg-yellow-100 text-yellow-800',
    cancelled: 'bg-red-100 text-red-800',
    failed: 'bg-red-100 text-red-800',
  };
  return styles[status] || 'bg-gray-100 text-gray-800';
};

export default function Dashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingsAPI.getAll({ limit: 100 })
      .then(res => {
        const data = res.data.data;
        setBookings(Array.isArray(data) ? data : data.bookings || data.items || []);
      })
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  const totalBookings = bookings.length;
  const upcomingEvents = bookings.filter(b => {
    const eventDate = new Date(b.event?.event_date || b.created_at);
    return eventDate > new Date() && b.status !== 'cancelled';
  }).length;
  const totalSpent = bookings
    .filter(b => b.status !== 'cancelled')
    .reduce((sum, b) => sum + parseFloat(b.total_amount || b.amount || 0), 0);

  const recentBookings = bookings.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        Welcome back, {user?.name}!
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mr-4">
              <HiTicket className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900">{loading ? '-' : totalBookings}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
              <HiCalendar className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Upcoming Events</p>
              <p className="text-2xl font-bold text-gray-900">{loading ? '-' : upcomingEvents}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <HiCurrencyDollar className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Spent</p>
              <p className="text-2xl font-bold text-gray-900">{loading ? '-' : `$${totalSpent.toFixed(2)}`}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Bookings</h2>
        {loading ? (
          <div className="animate-pulse space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 rounded" />
            ))}
          </div>
        ) : recentBookings.length === 0 ? (
          <p className="text-gray-500 py-4">No bookings yet. Start by browsing events!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="pb-3 text-sm font-semibold text-gray-600">Event</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Date</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Category</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Amount</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map(booking => (
                  <tr key={booking.id} className="border-b border-gray-100">
                    <td className="py-3 text-sm text-gray-900 font-medium">
                      <Link to={`/bookings/${booking.id}`} className="hover:text-indigo-600">
                        {booking.event?.title || booking.event_title || 'Event'}
                      </Link>
                    </td>
                    <td className="py-3 text-sm text-gray-600">
                      {new Date(booking.event?.event_date || booking.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-sm text-gray-600">
                      {booking.seat?.category || '-'}
                    </td>
                    <td className="py-3 text-sm text-gray-900 font-medium">
                      ${parseFloat(booking.total_amount || booking.amount || 0).toFixed(2)}
                    </td>
                    <td className="py-3">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(booking.status)}`}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <Link
          to="/events"
          className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
        >
          Browse Events
        </Link>
        <Link
          to="/bookings"
          className="px-6 py-2.5 border-2 border-indigo-600 text-indigo-600 rounded-lg font-medium hover:bg-indigo-600 hover:text-white transition-colors"
        >
          My Bookings
        </Link>
      </div>
    </div>
  );
}
