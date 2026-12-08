const STATUS_COLOR_MAP = {
  booked: {
    label: 'Booked',
    color: '#1d4ed8',
    background: '#eff6ff',
    border: '#bfdbfe',
  },
  'checked-in': {
    label: 'Checked In',
    color: '#0f766e',
    background: '#f0fdfa',
    border: '#99f6e4',
  },
  'in-consultation': {
    label: 'In Consultation',
    color: '#c2410c',
    background: '#fff7ed',
    border: '#fed7aa',
  },
  completed: {
    label: 'Completed',
    color: '#15803d',
    background: '#f0fdf4',
    border: '#bbf7d0',
  },
  cancelled: {
    label: 'Cancelled',
    color: '#4b5563',
    background: '#f3f4f6',
    border: '#d1d5db',
  },
};

function formatDateDDMMYYYY(value) {
  if (!value) return '—';

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const ddmmyyyyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
    if (ddmmyyyyMatch) {
      return trimmed;
    }

    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) {
      const [, year, month, day] = isoMatch;
      return `${day}/${month}/${year}`;
    }
  }

  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Presentational card displaying a single clinic appointment.
 */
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
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';
  const statusStyle = STATUS_COLOR_MAP[normalizedStatus] ?? {
    label: status || 'Unknown',
    color: '#4b5563',
    background: '#f3f4f6',
    border: '#d1d5db',
  };

  const normalizedVisitType =
    typeof visitType === 'string' ? visitType.toLowerCase() : '';
  const isVideo = normalizedVisitType === 'video';
  const isBooked = normalizedStatus === 'booked';

  const formattedDate = formatDateDDMMYYYY(date);
  const formattedFee =
    fee !== undefined && fee !== null && fee !== ''
      ? `₹${Number(fee).toLocaleString('en-IN')}`
      : '—';

  return (
    <article className="appointment-card" aria-label={`Appointment ${appointmentNo}`}>
      <header className="appointment-card__header">
        <div className="appointment-card__title-group">
          <span className="appointment-card__number">#{appointmentNo}</span>
          <h3 className="appointment-card__doctor">{doctorName}</h3>
        </div>

        <div className="appointment-card__badges">
          {isVideo && (
            <span className="badge badge--video" aria-label="Video consultation">
              VIDEO
            </span>
          )}
          <span
            className="badge badge--status"
            style={{
              color: statusStyle.color,
              backgroundColor: statusStyle.background,
              borderColor: statusStyle.border,
            }}
          >
            <span
              className="badge__dot"
              style={{ backgroundColor: statusStyle.color }}
              aria-hidden="true"
            />
            {statusStyle.label}
          </span>
        </div>
      </header>

      <dl className="appointment-card__details">
        <div className="appointment-card__detail">
          <dt>Date</dt>
          <dd>{formattedDate}</dd>
        </div>
        <div className="appointment-card__detail">
          <dt>Time Slot</dt>
          <dd>{timeSlot || '—'}</dd>
        </div>
        <div className="appointment-card__detail">
          <dt>Visit Type</dt>
          <dd className="appointment-card__visit-type">
            {isVideo ? 'Video Consultation' : 'In-Person Visit'}
          </dd>
        </div>
        <div className="appointment-card__detail">
          <dt>Fee</dt>
          <dd className="appointment-card__fee">{formattedFee}</dd>
        </div>
      </dl>

      {isBooked && (
        <footer className="appointment-card__footer">
          <button
            type="button"
            className="btn btn--danger-outline"
            onClick={() => onCancel?.(appointmentNo)}
          >
            Cancel
          </button>
        </footer>
      )}
    </article>
  );
}
