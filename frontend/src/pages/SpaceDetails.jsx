import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import AvailabilityGrid from '../components/AvailabilityGrid';
import { Users, Calendar, Clock, AlertTriangle, CheckCircle, ArrowLeft } from 'lucide-react';

const getTodayLocalDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const SpaceDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialDate = searchParams.get('date') || getTodayLocalDate();

  const [space, setSpace] = useState(null);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [availability, setAvailability] = useState({ bookings: [], maintenanceBlocks: [] });
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchSpace = async () => {
    try {
      const { data } = await axiosInstance.get(`/spaces/${id}`);
      setSpace(data);
    } catch (err) {
      setErrorMessage(err.response?.data?.error?.message || 'Failed to load space');
    }
  };

  const fetchAvailability = async (date) => {
    try {
      const { data } = await axiosInstance.get(`/spaces/${id}/availability`, {
        params: { date },
      });
      setAvailability(data);
    } catch (err) {
      console.error('Failed to fetch availability:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpace();
  }, [id]);

  useEffect(() => {
    if (selectedDate) {
      fetchAvailability(selectedDate);
    }
  }, [id, selectedDate]);

  const handleSelectSlot = (start, end) => {
    setStartTime(start);
    setEndTime(end);
    setErrorMessage('');
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await axiosInstance.post('/bookings', {
        spaceId: id,
        date: selectedDate,
        startTime,
        endTime,
      });

      setSuccessMessage('Booking submitted successfully! Status: Pending Approval');
      fetchAvailability(selectedDate); // Refresh availability grid
    } catch (err) {
      const apiErr = err.response?.data?.error;
      setErrorMessage(apiErr?.message || 'Booking request failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !space) {
    return <div className="container" style={{ textAlign: 'center', padding: '3rem' }}>Loading space details...</div>;
  }

  return (
    <div className="container animate-fade">
      <button onClick={() => navigate('/spaces')} className="btn btn-secondary" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} /> Back to Spaces
      </button>

      {space && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
          {/* Left Column: Space Info & Booking Form */}
          <div>
            <div className="glass-card" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span className="badge" style={{ background: 'var(--primary-gradient)', color: 'white', border: 'none' }}>
                  {space.type.toUpperCase()}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Users size={16} /> Capacity: {space.capacity}
                </span>
              </div>

              <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>{space.name}</h1>

              <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 700 }}>Amenities</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
                {space.amenities.map((amenity, idx) => (
                  <span key={idx} style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-color)', padding: '0.25rem 0.65rem', borderRadius: 'var(--radius-sm)' }}>
                    {amenity}
                  </span>
                ))}
              </div>
            </div>

            {/* Booking Form Card */}
            <div className="glass-card" style={{ padding: '2rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Calendar size={20} color="var(--primary)" /> Book Slot
              </h2>

              {errorMessage && (
                <div style={{ background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#fda4af', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <AlertTriangle size={18} /> {errorMessage}
                </div>
              )}

              {successMessage && (
                <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#6ee7b7', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                  <CheckCircle size={18} /> {successMessage}
                </div>
              )}

              <form onSubmit={handleBookSubmit}>
                <div className="form-group">
                  <label className="form-label">Booking Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={selectedDate}
                    min={getTodayLocalDate()}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Start Time</label>
                    <input
                      type="time"
                      className="form-control"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Time</label>
                    <input
                      type="time"
                      className="form-control"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                  disabled={submitting}
                >
                  {submitting ? 'Processing Booking...' : user ? 'Confirm & Request Slot' : 'Log In to Book'}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Availability Grid */}
          <div>
            <AvailabilityGrid
              bookings={availability.bookings}
              maintenanceBlocks={availability.maintenanceBlocks}
              onSelectSlot={handleSelectSlot}
              selectedDate={selectedDate}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default SpaceDetails;
