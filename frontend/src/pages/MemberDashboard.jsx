import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import StatusBadge from '../components/StatusBadge';
import { Calendar, Clock, MapPin, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

const MemberDashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/bookings/me');
      setBookings(data);
    } catch (err) {
      console.error('Failed to fetch user bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const handleCancelBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await axiosInstance.patch(`/bookings/${id}/cancel`);
      setActionMessage('Booking cancelled successfully');
      fetchMyBookings();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to cancel booking');
    }
  };

  const isFutureBooking = (booking) => {
    const now = new Date();
    const dateObj = new Date(booking.date);
    const dateStr = dateObj.toISOString().split('T')[0];
    const bookingStart = new Date(`${dateStr}T${booking.startTime.padStart(5, '0')}:00`);
    return bookingStart > now;
  };

  return (
    <div className="container animate-fade">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>My Bookings</h1>
          <p style={{ color: 'var(--text-muted)' }}>View and manage your desk and room reservations</p>
        </div>
        <button onClick={fetchMyBookings} className="btn btn-secondary">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {actionMessage && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#6ee7b7', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
          {actionMessage}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <Calendar size={48} color="var(--text-dim)" style={{ marginBottom: '1rem' }} />
          <h3>No bookings found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>You haven't made any space reservations yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {bookings.map((b) => {
            const canCancel = ['pending', 'approved'].includes(b.status) && isFutureBooking(b);
            const dateStr = new Date(b.date).toLocaleDateString('en-US', {
              weekday: 'short',
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            });

            return (
              <div key={b._id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                  <div style={{ background: 'var(--primary-gradient)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex' }}>
                    <MapPin size={24} color="white" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{b.spaceId?.name || 'Space'}</h3>
                    <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Calendar size={14} /> {dateStr}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={14} /> {b.startTime} - {b.endTime}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <StatusBadge status={b.status} />

                  {canCancel && (
                    <button onClick={() => handleCancelBooking(b._id)} className="btn btn-danger" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}>
                      <XCircle size={14} /> Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MemberDashboard;
