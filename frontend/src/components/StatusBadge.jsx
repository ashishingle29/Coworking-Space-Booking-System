import React from 'react';

const StatusBadge = ({ status }) => {
  const normalized = (status || '').toLowerCase();
  
  let badgeClass = 'badge-cancelled';
  if (normalized === 'pending') badgeClass = 'badge-pending';
  if (normalized === 'approved') badgeClass = 'badge-approved';
  if (normalized === 'rejected') badgeClass = 'badge-rejected';

  return <span className={`badge ${badgeClass}`}>{status}</span>;
};

export default StatusBadge;
