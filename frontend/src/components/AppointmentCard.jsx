const STATUS_COLOR_MAP = {
  booked: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    borderColor: '#93c5fd',
    dotColor: '#2563eb',
  },
  'checked-in': {
    backgroundColor: '#ccfbf1',
    color: '#0f766e',
    borderColor: '#5eead4',
    dotColor: '#0d9488',
  },
  'in-consultation': {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    borderColor: '#fdba74',
    dotColor: '#ea580c',
  },
  completed: {
    backgroundColor: '#dcfce7',
    color: '#15803d',
    borderColor: '#86efac',
    dotColor: '#16a34a',
  },
  cancelled: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
    dotColor: '#64748b',
  },
};

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusTheme = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.booked;

  return (
    <article
      className="appointment-card"
      style={{ borderLeftColor: statusTheme.dotColor }}
    >
      <div className="appointment-card-header">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          <h3 className="appointment-doctor">{doctorName}</h3>
        </div>

        <div className="badge-group">
          {visitType === 'video' && (
            <span className="video-tag">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17 10.5V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5l4 4v-11l-4 4Z" />
              </svg>
              VIDEO
            </span>
          )}
          <span
            className="status-pill"
            style={{
              backgroundColor: statusTheme.backgroundColor,
              color: statusTheme.color,
              borderColor: statusTheme.borderColor,
            }}
          >
            <span
              className="status-dot"
              style={{ backgroundColor: statusTheme.dotColor }}
            />
            {status}
          </span>
        </div>
      </div>

      <div className="appointment-details">
        <div className="detail-item">
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Visit Type</span>
          <span className="detail-value capitalize">{visitType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Consultation Fee</span>
          <span className="detail-value fee-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-card-footer">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
