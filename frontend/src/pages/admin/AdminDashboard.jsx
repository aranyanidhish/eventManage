import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import { HiCurrencyDollar, HiTicket, HiCalendar, HiUsers } from 'react-icons/hi';

const categoryBarColors = {
  VIP: 'bg-indigo-500',
  Premium: 'bg-purple-500',
  General: 'bg-blue-500',
};

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getAnalytics()
      .then(res => setAnalytics(res.data.data))
      .catch(() => setAnalytics(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-md p-6 animate-pulse">
              <div className="h-12 w-12 bg-gray-200 rounded-lg mb-3" />
              <div className="h-4 w-1/2 bg-gray-200 rounded mb-2" />
              <div className="h-6 w-1/3 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>
        <div className="bg-white rounded-xl shadow-md p-8 text-center">
          <p className="text-gray-500">Failed to load analytics data.</p>
        </div>
      </div>
    );
  }

  const totalRevenue = analytics.total_revenue || 0;
  const totalBookings = analytics.total_bookings || 0;
  const totalEvents = analytics.total_events || 0;
  const totalUsers = analytics.total_users || 0;
  const revenueByCategory = analytics.revenue_by_category || [];
  const topEvents = analytics.top_events || [];
  const bookingsByStatus = analytics.bookings_by_status || {};

  const maxRevenue = Math.max(...revenueByCategory.map(c => c.revenue || c.total || 0), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="flex gap-3">
          <Link to="/admin/events" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Manage Events
          </Link>
          <Link to="/admin/users" className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
            Manage Users
          </Link>
          <Link to="/admin/bookings" className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
            View Bookings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
              <HiCurrencyDollar className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">${parseFloat(totalRevenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mr-4">
              <HiTicket className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900">{totalBookings}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
              <HiCalendar className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Events</p>
              <p className="text-2xl font-bold text-gray-900">{totalEvents}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
              <HiUsers className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{totalUsers}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Revenue by Category</h2>
          {revenueByCategory.length === 0 ? (
            <p className="text-gray-500">No data available</p>
          ) : (
            <div className="space-y-4">
              {revenueByCategory.map((cat, idx) => {
                const rev = cat.revenue || cat.total || 0;
                const pct = (rev / maxRevenue) * 100;
                const color = categoryBarColors[cat.category || cat.type] || 'bg-gray-500';
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{cat.category || cat.type}</span>
                      <span className="text-sm font-semibold text-gray-900">${parseFloat(rev).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${color} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Bookings by Status</h2>
          {Object.keys(bookingsByStatus).length === 0 ? (
            <p className="text-gray-500">No data available</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(bookingsByStatus).map(([status, count]) => {
                const colors = {
                  confirmed: 'bg-green-500',
                  pending: 'bg-yellow-500',
                  cancelled: 'bg-red-500',
                };
                const badgeColors = {
                  confirmed: 'bg-green-100 text-green-800',
                  pending: 'bg-yellow-100 text-yellow-800',
                  cancelled: 'bg-red-100 text-red-800',
                };
                return (
                  <div key={status} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${colors[status] || 'bg-gray-400'}`} />
                      <span className="text-sm font-medium text-gray-700 capitalize">{status}</span>
                    </div>
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeColors[status] || 'bg-gray-100 text-gray-800'}`}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Top Events</h2>
        {topEvents.length === 0 ? (
          <p className="text-gray-500">No data available</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="pb-3 text-sm font-semibold text-gray-600">Rank</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Event</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Bookings</th>
                  <th className="pb-3 text-sm font-semibold text-gray-600">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topEvents.map((event, idx) => (
                  <tr key={event.id || idx} className="border-b border-gray-100 last:border-0">
                    <td className="py-3 text-sm text-gray-500 font-medium">#{idx + 1}</td>
                    <td className="py-3 text-sm text-gray-900 font-medium">{event.title || event.name}</td>
                    <td className="py-3 text-sm text-gray-600">{event.bookings_count || event.bookings || 0}</td>
                    <td className="py-3 text-sm text-gray-900 font-medium">
                      ${parseFloat(event.revenue || event.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
