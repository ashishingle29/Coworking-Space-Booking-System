import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { Search, Filter, Users, LayoutGrid, Calendar, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';

const getTodayLocalDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const SpaceList = () => {
  const [spaces, setSpaces] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 6, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [capacity, setCapacity] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchSpaces = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: pagination.limit };
      if (search) params.search = search;
      if (type) params.type = type;
      if (capacity) params.capacity = capacity;
      if (date) params.date = date;

      const { data } = await axiosInstance.get('/spaces', { params });
      setSpaces(data.spaces);
      setPagination(data.pagination);
    } catch (err) {
      console.error('Failed to fetch spaces:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSpaces(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, type, capacity, date]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSpaces(1);
  };

  return (
    <div className="container animate-fade">
      {/* Hero Banner */}
      <div className="glass-card" style={{ padding: '2.5rem', marginBottom: '2rem', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.75rem', background: 'linear-gradient(135deg, #fff 0%, #cbd5e1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Reserve Your Ideal Workspace
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: 600, margin: '0 auto 1.5rem' }}>
          Explore hot desks, quiet single pods, and fully-equipped collaborative meeting rooms.
        </p>

        {/* Search & Filter Bar */}
        <form onSubmit={handleSearchSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', maxWidth: 900, margin: '0 auto' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search name or type..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>

          <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All Space Types</option>
            <option value="desk">Dedicated Desk</option>
            <option value="room">Meeting Room</option>
          </select>

          <input
            type="number"
            placeholder="Min Capacity"
            min="1"
            className="form-control"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />

          <input
            type="date"
            className="form-control"
            value={date}
            min={getTodayLocalDate()}
            onChange={(e) => setDate(e.target.value)}
          />

          {(search || type || capacity || date) && (
            <button
              type="button"
              onClick={() => { setSearch(''); setType(''); setCapacity(''); setDate(''); }}
              className="btn btn-secondary"
              style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
            >
              Clear Filters
            </button>
          )}
        </form>
      </div>

      {/* Spaces Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading available spaces...</div>
      ) : spaces.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No spaces found matching your criteria</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Try clearing filters or choosing another date.</p>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {spaces.map((space) => (
              <div key={space._id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 160, background: space.type === 'room' ? 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' : 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)', padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge" style={{ background: 'rgba(0,0,0,0.4)', color: 'white', border: 'none' }}>
                      {space.type.toUpperCase()}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'white', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Users size={16} /> {space.capacity} {space.capacity === 1 ? 'person' : 'people'}
                    </span>
                  </div>
                  <h3 style={{ color: 'white', fontSize: '1.4rem', fontWeight: 800 }}>{space.name}</h3>
                </div>

                <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 700 }}>Amenities</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.5rem' }}>
                      {space.amenities.length > 0 ? (
                        space.amenities.map((amenity, idx) => (
                          <span key={idx} style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-color)', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <CheckCircle2 size={12} color="var(--accent-emerald)" /> {amenity}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Standard setup</span>
                      )}
                    </div>
                  </div>

                  <Link to={`/spaces/${space._id}${date ? `?date=${date}` : ''}`} className="btn btn-primary" style={{ width: '100%' }}>
                    <Calendar size={16} /> Check Availability & Book
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2rem' }}>
              <button
                className="btn btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => fetchSpaces(pagination.page - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                className="btn btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchSpaces(pagination.page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SpaceList;
