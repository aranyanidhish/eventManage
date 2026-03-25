import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../services/api';
import { HiSearch, HiTicket, HiHeart } from 'react-icons/hi';

const categoryColors = {
  music: 'bg-pink-500',
  technology: 'bg-blue-500',
  sports: 'bg-green-500',
  comedy: 'bg-yellow-500',
  art: 'bg-purple-500',
};

function EventCard({ event }) {
  const color = categoryColors[event.category] || 'bg-indigo-500';
  const date = new Date(event.event_date + 'T00:00:00');
  const minPrice = event.seats_summary
    ? Math.min(...Object.values(event.seats_summary).map(s => s.price)).toFixed(2)
    : '0.00';

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className={`h-2 ${color}`} />
      <div className="p-6">
        <div className="flex items-center justify-between mb-3">
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${color}`}>
            {event.category}
          </span>
          <span className="text-sm text-gray-500">
            {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1">{event.title}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{event.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-indigo-600 font-semibold">
            From ${minPrice}
          </span>
          <Link
            to={`/events/${event.id}`}
            className="text-indigo-600 hover:text-indigo-700 font-medium text-sm transition-colors"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
      <div className="h-2 bg-gray-200" />
      <div className="p-6 space-y-3">
        <div className="flex justify-between">
          <div className="h-5 w-20 bg-gray-200 rounded-full" />
          <div className="h-4 w-24 bg-gray-200 rounded" />
        </div>
        <div className="h-5 w-3/4 bg-gray-200 rounded" />
        <div className="h-4 w-full bg-gray-200 rounded" />
        <div className="flex justify-between">
          <div className="h-5 w-16 bg-gray-200 rounded" />
          <div className="h-5 w-20 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsAPI.getAll({ limit: 4 })
      .then(res => {
        const data = res.data.data;
        setEvents(Array.isArray(data) ? data : data.events || data.items || []);
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">Discover Amazing Events</h1>
          <p className="text-xl md:text-2xl text-indigo-100 mb-10 max-w-2xl mx-auto">
            Find and book tickets for the best concerts, conferences, sports events, and more.
          </p>
          <Link
            to="/events"
            className="inline-block px-8 py-3.5 bg-white text-indigo-600 rounded-lg font-semibold text-lg hover:bg-indigo-50 transition-colors"
          >
            Browse Events
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Featured Events</h2>
          <p className="text-gray-600">Check out our most popular upcoming events</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : events.length > 0
              ? events.map(event => <EventCard key={event.id} event={event} />)
              : (
                <div className="col-span-full text-center py-12 text-gray-500">
                  No events available yet. Check back soon!
                </div>
              )
          }
        </div>
        {events.length > 0 && (
          <div className="text-center mt-10">
            <Link
              to="/events"
              className="inline-block px-6 py-2.5 border-2 border-indigo-600 text-indigo-600 rounded-lg font-medium hover:bg-indigo-600 hover:text-white transition-colors"
            >
              View All Events
            </Link>
          </div>
        )}
      </section>

      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">How It Works</h2>
            <p className="text-gray-600">Book your next event in 3 simple steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 rounded-xl bg-gray-50">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <HiSearch className="w-8 h-8 text-indigo-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Browse Events</h3>
              <p className="text-gray-600">Explore a wide variety of events across different categories and locations.</p>
            </div>
            <div className="text-center p-8 rounded-xl bg-gray-50">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <HiTicket className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Book Tickets</h3>
              <p className="text-gray-600">Select your preferred seats and complete the booking process securely.</p>
            </div>
            <div className="text-center p-8 rounded-xl bg-gray-50">
              <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <HiHeart className="w-8 h-8 text-pink-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Enjoy</h3>
              <p className="text-gray-600">Get your tickets and enjoy an unforgettable experience at the event.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
