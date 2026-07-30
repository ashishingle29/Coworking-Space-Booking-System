import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import StatusBadge from '../components/StatusBadge';
import { Shield, Plus, Edit2, Trash2, Check, X, Wrench, Filter, LayoutGrid, Calendar, Users, RefreshCw } from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('spaces'); // 'spaces' | 'bookings' | 'maintenance'

  // Spaces state
  const [spaces, setSpaces] = useState([]);
  const [showSpaceModal, setShowSpaceModal] = useState(false);
  const [editingSpace, setEditingSpace] = useState(null);
  const [spaceForm, setSpaceForm] = useState({ name: '', type: 'desk', capacity: 1, amenities: '' });

  // Bookings state
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [spaceFilter, setSpaceFilter] = useState('');

  // Maintenance state
  const [maintenanceBlocks, setMaintenanceBlocks] = useState([]);
  const [mForm, setMForm] = useState({ spaceId: '', startDatetime: '', endDatetime: '', reason: '' });
  const [mMessage, setMMessage] = useState('');
  const [mError, setMError] = useState('');

  const fetchSpaces = async () => {
    try {
      const { data } = await axiosInstance.get('/spaces?limit=100');
      setSpaces(data.spaces);
    } catch (err) {
      console.error('Failed to fetch spaces:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (dateFilter) params.date = dateFilter;
      if (spaceFilter) params.spaceId = spaceFilter;

      const { data } = await axiosInstance.get('/bookings', { params });
      setBookings(data);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    }
  };

  const fetchMaintenance = async () => {
    try {
      const { data } = await axiosInstance.get('/maintenance');
      setMaintenanceBlocks(data);
    } catch (err) {
      console.error('Failed to fetch maintenance:', err);
    }
  };

  useEffect(() => {
    fetchSpaces();
  }, []);

  useEffect(() => {
    if (activeTab === 'bookings') fetchBookings();
    if (activeTab === 'maintenance') fetchMaintenance();
  }, [activeTab, statusFilter, dateFilter, spaceFilter]);

  // Space CRUD handlers
  const handleOpenSpaceModal = (space = null) => {
    if (space) {
      setEditingSpace(space);
      setSpaceForm({
        name: space.name,
        type: space.type,
        capacity: space.capacity,
        amenities: space.amenities.join(', '),
      });
    } else {
      setEditingSpace(null);
      setSpaceForm({ name: '', type: 'desk', capacity: 1, amenities: '' });
    }
    setShowSpaceModal(true);
  };

  const handleSaveSpace = async (e) => {
    e.preventDefault();
    const payload = {
      name: spaceForm.name,
      type: spaceForm.type,
      capacity: parseInt(spaceForm.capacity, 10),
      amenities: spaceForm.amenities ? spaceForm.amenities.split(',').map((s) => s.trim()) : [],
    };

    try {
      if (editingSpace) {
        await axiosInstance.put(`/spaces/${editingSpace._id}`, payload);
      } else {
        await axiosInstance.post('/spaces', payload);
      }
      setShowSpaceModal(false);
      fetchSpaces();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to save space');
    }
  };

  const handleDeleteSpace = async (id) => {
    if (!window.confirm('Delete space? This will cascade cancel future bookings for this space.')) return;
    try {
      await axiosInstance.delete(`/spaces/${id}`);
      fetchSpaces();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to delete space');
    }
  };

  // Booking Approve/Reject handlers
  const handleApproveBooking = async (id) => {
    try {
      const { data } = await axiosInstance.patch(`/bookings/${id}/approve`);
      alert(`Booking approved! ${data.autoRejectedCount} overlapping pending requests auto-rejected.`);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to approve booking');
    }
  };

  const handleRejectBooking = async (id) => {
    try {
      await axiosInstance.patch(`/bookings/${id}/reject`);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to reject booking');
    }
  };

  // Maintenance block handlers
  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    setMMessage('');
    setMError('');
    try {
      const { data } = await axiosInstance.post('/maintenance', mForm);
      setMMessage(`Maintenance block created! Auto-rejected ${data.autoRejectedPendingBookingsCount} pending bookings.`);
      setMForm({ spaceId: '', startDatetime: '', endDatetime: '', reason: '' });
      fetchMaintenance();
    } catch (err) {
      setMError(err.response?.data?.error?.message || 'Failed to create maintenance block');
    }
  };

  const handleDeleteMaintenance = async (id) => {
    try {
      await axiosInstance.delete(`/maintenance/${id}`);
      fetchMaintenance();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to delete maintenance block');
    }
  };

  return (
    <div className="container animate-fade">
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Shield color="var(--primary)" /> Admin Management Console
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage workspace inventory, approve booking queues, and schedule maintenance</p>
      </div>

      {/* Tabs Header */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '2rem' }}>
        <button
          onClick={() => setActiveTab('spaces')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'none', color: activeTab === 'spaces' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 700, borderBottom: activeTab === 'spaces' ? '2px solid var(--primary)' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <LayoutGrid size={18} /> Spaces CRUD ({spaces.length})
        </button>
        <button
          onClick={() => setActiveTab('bookings')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'none', color: activeTab === 'bookings' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 700, borderBottom: activeTab === 'bookings' ? '2px solid var(--primary)' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Calendar size={18} /> Booking Queue & Status
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          style={{ padding: '0.75rem 1.25rem', border: 'none', background: 'none', color: activeTab === 'maintenance' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 700, borderBottom: activeTab === 'maintenance' ? '2px solid var(--primary)' : 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Wrench size={18} /> Maintenance Blocks
        </button>
      </div>

      {/* TAB 1: SPACES CRUD */}
      {activeTab === 'spaces' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Registered Spaces</h3>
            <button onClick={() => handleOpenSpaceModal()} className="btn btn-primary">
              <Plus size={16} /> Add New Space
            </button>
          </div>

          <div className="grid-3">
            {spaces.map((sp) => (
              <div key={sp._id} className="glass-card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: 'white', border: '1px solid var(--border-color)' }}>
                    {sp.type.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Users size={14} /> Capacity: {sp.capacity}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>{sp.name}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  {sp.amenities.length > 0 ? sp.amenities.join(', ') : 'No special amenities'}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleOpenSpaceModal(sp)} className="btn btn-secondary" style={{ flex: 1, padding: '0.4rem' }}>
                    <Edit2 size={14} /> Edit
                  </button>
                  <button onClick={() => handleDeleteSpace(sp._id)} className="btn btn-danger" style={{ flex: 1, padding: '0.4rem' }}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: BOOKINGS QUEUE */}
      {activeTab === 'bookings' && (
        <div>
          {/* Filters Bar */}
          <div className="glass-card" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.85rem' }}>
              <Filter size={16} /> Filters:
            </div>

            <select className="form-control" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select className="form-control" style={{ width: 'auto' }} value={spaceFilter} onChange={(e) => setSpaceFilter(e.target.value)}>
              <option value="">All Spaces</option>
              {spaces.map((sp) => (
                <option key={sp._id} value={sp._id}>{sp.name}</option>
              ))}
            </select>

            <input
              type="date"
              className="form-control"
              style={{ width: 'auto' }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />

            {(statusFilter || spaceFilter || dateFilter) && (
              <button onClick={() => { setStatusFilter(''); setSpaceFilter(''); setDateFilter(''); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                Clear Filters
              </button>
            )}

            <button
              onClick={fetchBookings}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <RefreshCw size={14} /> Refresh Queue
            </button>
          </div>

          <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>User</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Space</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Date</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Time Slot</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No bookings found for selected criteria.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ fontWeight: 600 }}>{b.userId?.name || 'Unknown'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.userId?.email}</div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{b.spaceId?.name}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{new Date(b.date).toISOString().split('T')[0]}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{b.startTime} - {b.endTime}</td>
                      <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={b.status} /></td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                        {b.status === 'pending' && (
                          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => handleApproveBooking(b._id)} className="btn btn-success" style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}>
                              <Check size={14} /> Approve
                            </button>
                            <button onClick={() => handleRejectBooking(b._id)} className="btn btn-danger" style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}>
                              <X size={14} /> Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MAINTENANCE BLOCKS */}
      {activeTab === 'maintenance' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
          {/* Create Form */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Wrench size={18} color="var(--primary)" /> Schedule Maintenance Window
            </h3>

            {mError && (
              <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fda4af', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {mError}
              </div>
            )}
            {mMessage && (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {mMessage}
              </div>
            )}

            <form onSubmit={handleCreateMaintenance}>
              <div className="form-group">
                <label className="form-label">Target Space</label>
                <select
                  className="form-control"
                  value={mForm.spaceId}
                  onChange={(e) => setMForm({ ...mForm, spaceId: e.target.value })}
                  required
                >
                  <option value="">Select space...</option>
                  {spaces.map((sp) => (
                    <option key={sp._id} value={sp._id}>{sp.name} ({sp.type})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Start Datetime</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={mForm.startDatetime}
                  onChange={(e) => setMForm({ ...mForm, startDatetime: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Datetime</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={mForm.endDatetime}
                  onChange={(e) => setMForm({ ...mForm, endDatetime: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Deep cleaning, repairs"
                  className="form-control"
                  value={mForm.reason}
                  onChange={(e) => setMForm({ ...mForm, reason: e.target.value })}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Block Space for Maintenance
              </button>
            </form>
          </div>

          {/* Maintenance List */}
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Active Maintenance Blocks</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {maintenanceBlocks.length === 0 ? (
                <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No maintenance blocks currently scheduled.
                </div>
              ) : (
                maintenanceBlocks.map((mb) => (
                  <div key={mb._id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ fontWeight: 700 }}>{mb.spaceId?.name || 'Space'}</h4>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        {new Date(mb.startDatetime).toLocaleString()} - {new Date(mb.endDatetime).toLocaleString()}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-amber)', marginTop: '0.25rem' }}>
                        Reason: {mb.reason}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteMaintenance(mb._id)} className="btn btn-danger" style={{ padding: '0.4rem 0.65rem' }}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SPACE MODAL */}
      {showSpaceModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: 500, padding: '2rem' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '1.5rem' }}>
              {editingSpace ? 'Edit Space' : 'Create New Space'}
            </h3>

            <form onSubmit={handleSaveSpace}>
              <div className="form-group">
                <label className="form-label">Space Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={spaceForm.name}
                  onChange={(e) => setSpaceForm({ ...spaceForm, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-control"
                    value={spaceForm.type}
                    onChange={(e) => setSpaceForm({ ...spaceForm, type: e.target.value })}
                  >
                    <option value="desk">Desk</option>
                    <option value="room">Room</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={spaceForm.capacity}
                    onChange={(e) => setSpaceForm({ ...spaceForm, capacity: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Amenities (comma-separated)</label>
                <input
                  type="text"
                  placeholder="WiFi, Monitor, Dual Screens, Whiteboard"
                  className="form-control"
                  value={spaceForm.amenities}
                  onChange={(e) => setSpaceForm({ ...spaceForm, amenities: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Save Space
                </button>
                <button type="button" onClick={() => setShowSpaceModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
