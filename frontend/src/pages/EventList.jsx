import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsAPI } from '../services/api';
import { HiSearch } from 'react-icons/hi';

const categories = ['All', 'music', 'technology', 'sports', 'comedy', 'art'];

const categoryColors = {
  music: 'bg-pink-500',
  technology: 'bg-blue-500',
  sports: 'bg-green-500',
  comedy: 'bg-yellow-500',
  art: 'bg-purple-500',
};

const categoryLabels = {
  music: 'Music',
  technology: 'Technology',
  sports: 'Sports',
  comedy: 'Comedy',
  art: 'Art',
};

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
        <div className="h-4 w-1/2 bg-gray-200 rounded" />
        <div className="flex justify-between">
          <div className="h-5 w-16 bg-gray-200 rounded" />
          <div className="h-5 w-20 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}

function getMinPrice(event) {
  if (event.seats_summary) {
    const prices = Object.values(event.seats_summary).map(s => s.price);
    if (prices.length > 0) return Math.min(...prices).toFixed(2);
  }
  return '0.00';
}

export default function EventList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    const params = { page, limit: 9 };
    if (search) params.search = search;
    if (category !== 'All') params.category = category;

    eventsAPI.getAll(params)
      .then(res => {
        const data = res.data.data;
        if (Array.isArray(data)) {
          setEvents(data);
          setTotalPages(1);
        } else {
          setEvents(data.items || []);
          setTotalPages(data.total_pages || Math.ceil((data.total || 0) / 9) || 1);
        }
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [search, category, page]);

  useEffect(() => {
    setPage(1);
  }, [search, category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Events</h1>

      <div className="mb-6">
        <div className="relative">
          <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded-lg pl-12 pr-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors capitalize ${
              category === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            {cat === 'All' ? 'All' : categoryLabels[cat] || cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <HiSearch className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No events found</h3>
          <p className="text-gray-500">Try adjusting your search or filter to find what you are looking for.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(event => {
              const color = categoryColors[event.category] || 'bg-indigo-500';
              const date = new Date(event.event_date + 'T00:00:00');
              return (
                <div key={event.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  <div className={`h-2 ${color}`} />
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${color}`}>
                        {categoryLabels[event.category] || event.category}
                      </span>
                      <span className="text-sm text-gray-500">
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1">{event.title}</h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{event.description}</p>
                    <p className="text-gray-500 text-sm mb-4">{event.location}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-indigo-600 font-semibold">
                        From ${getMinPrice(event)}
                      </span>
                      <Link
                        to={`/events/${event.id}`}
                        className="text-indigo-600 hover:text-indigo-700 font-medium text-sm transition-colors"
                      >
                        View Details &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center space-x-4 mt-10">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-6 py-2.5 rounded-lg font-medium transition-colors bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-6 py-2.5 rounded-lg font-medium transition-colors bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
