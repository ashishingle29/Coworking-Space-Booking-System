import React from 'react';
import { Clock, AlertCircle } from 'lucide-react';

const timeToMinutes = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const AvailabilityGrid = ({ bookings = [], maintenanceBlocks = [], onSelectSlot, selectedDate }) => {
  // Generate 1-hour slots from 08:00 to 20:00
  const slots = [];
  for (let hour = 8; hour < 20; hour++) {
    const startStr = `${hour.toString().padStart(2, '0')}:00`;
    const endStr = `${(hour + 1).toString().padStart(2, '0')}:00`;
    slots.push({ start: startStr, end: endStr, startMin: hour * 60, endMin: (hour + 1) * 60 });
  }

  const getSlotStatus = (slot) => {
    // Construct slot start and end Date objects for selectedDate
    const slotStartDt = new Date(`${selectedDate}T${slot.start}:00`);
    const slotEndDt = new Date(`${selectedDate}T${slot.end}:00`);

    // Check maintenance blocks overlap
    const isMaintenance = maintenanceBlocks.some((mb) => {
      const mbStart = new Date(mb.startDatetime);
      const mbEnd = new Date(mb.endDatetime);
      return mbStart < slotEndDt && slotStartDt < mbEnd;
    });

    if (isMaintenance) return { status: 'maintenance', label: 'Maintenance' };

    // Check bookings overlap
    const overlappingBooking = bookings.find((b) => {
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      return bStart < slot.endMin && slot.startMin < bEnd;
    });

    if (overlappingBooking) {
      if (overlappingBooking.status === 'approved') {
        return { status: 'approved', label: 'Booked' };
      }
      if (overlappingBooking.status === 'pending') {
        return { status: 'pending', label: 'Pending Approval' };
      }
    }

    return { status: 'available', label: 'Available' };
  };

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clock size={18} color="var(--primary)" />
          Schedule Grid ({selectedDate})
        </h3>
        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} /> Available
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }} /> Pending
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#6366f1' }} /> Booked
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f43f5e' }} /> Maintenance
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.75rem' }}>
        {slots.map((slot) => {
          const { status, label } = getSlotStatus(slot);
          const isSelectable = status === 'available';

          let bg = 'rgba(16, 185, 129, 0.12)';
          let border = '1px solid rgba(16, 185, 129, 0.3)';
          let textColor = '#6ee7b7';

          if (status === 'pending') {
            bg = 'rgba(245, 158, 11, 0.15)';
            border = '1px solid rgba(245, 158, 11, 0.3)';
            textColor = '#fcd34d';
          } else if (status === 'approved') {
            bg = 'rgba(99, 102, 241, 0.15)';
            border = '1px solid rgba(99, 102, 241, 0.3)';
            textColor = '#a5b4fc';
          } else if (status === 'maintenance') {
            bg = 'rgba(244, 63, 94, 0.15)';
            border = '1px solid rgba(244, 63, 94, 0.3)';
            textColor = '#fda4af';
          }

          return (
            <button
              key={slot.start}
              onClick={() => isSelectable && onSelectSlot && onSelectSlot(slot.start, slot.end)}
              disabled={!isSelectable}
              style={{
                background: bg,
                border: border,
                color: textColor,
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 0.5rem',
                textAlign: 'center',
                cursor: isSelectable ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                opacity: isSelectable ? 1 : 0.75,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {slot.start} - {slot.end}
              </div>
              <div style={{ fontSize: '0.7rem', marginTop: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {label}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AvailabilityGrid;
