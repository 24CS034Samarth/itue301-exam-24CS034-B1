import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiUrl } from '../utils/api.js';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

/**
 * Fetches logged-in patient's appointments via GET /api/v1/appointments/my,
 * applies combined client-side filters, and cancels appointments via PATCH /:id/cancel.
 */
export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');
  const [cancelFeedback, setCancelFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchMyAppointments() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(apiUrl('/api/v1/appointments/my'), {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error('Failed to load appointments.');
        }

        const data = await response.json();
        setAppointments(Array.isArray(data?.appointments) ? data.appointments : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchMyAppointments();

    return () => {
      controller.abort();
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setCancelFeedback(null);

    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target?._id) {
      setCancelFeedback({
        type: 'error',
        message: 'Could not identify the selected appointment.',
      });
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/v1/appointments/${target._id}/cancel`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.appointment) {
        setCancelFeedback({
          type: 'error',
          message: data?.message || 'Unable to cancel appointment. Please try again.',
        });
        return;
      }

      const updated = data.appointment;

      // Update only the cancelled appointment in local state without a full re-fetch.
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === updated._id
            ? {
                ...item,
                ...updated,
                doctorId:
                  typeof updated.doctorId === 'object' && updated.doctorId !== null
                    ? updated.doctorId
                    : item.doctorId,
              }
            : item
        )
      );

      setCancelFeedback({
        type: 'success',
        message: `Appointment #${appointmentNo} has been cancelled.`,
      });
    } catch {
      setCancelFeedback({
        type: 'error',
        message: 'Network error while cancelling appointment. Please try again.',
      });
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="muted-text">
            View your upcoming and past clinic consultations.
          </p>
        </div>

        <Link to="/book" className="btn btn--primary">
          + New Appointment
        </Link>
      </div>

      <div className="card filters-bar" aria-label="Filter appointments">
        <div className="form-group filters-bar__field">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group filters-bar__field">
          <label htmlFor="filter-visit-type">Visit Type</label>
          <select
            id="filter-visit-type"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
        </div>

        <div className="filters-bar__count muted-text">
          Showing <strong>{filteredAppointments.length}</strong> of{' '}
          <strong>{appointments.length}</strong> appointments
        </div>
      </div>

      {cancelFeedback && (
        <div
          className={`alert ${
            cancelFeedback.type === 'error' ? 'alert--error' : 'alert--success'
          }`}
          role="status"
        >
          {cancelFeedback.message}
        </div>
      )}

      {loading ? (
        <div className="card loading-fallback" role="status">
          Loading your appointments…
        </div>
      ) : error ? (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      ) : appointments.length === 0 ? (
        <div className="card empty-state">
          <h2>No Appointments Yet</h2>
          <p className="muted-text">
            You have not booked any clinic or video appointments yet.
          </p>
          <Link to="/book" className="btn btn--secondary">
            Book an Appointment
          </Link>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="card empty-state">
          <h2>No Matching Appointments</h2>
          <p className="muted-text">
            No appointments match the selected status and visit type filters.
          </p>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              setStatusFilter('All');
              setVisitTypeFilter('All');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
