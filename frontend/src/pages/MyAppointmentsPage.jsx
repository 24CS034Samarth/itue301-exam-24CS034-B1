import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';

/**
 * Displays patient appointments using AppointmentCard.
 * API fetching and status filters will be added in Task 2.
 */
export default function MyAppointmentsPage() {
  const [appointments] = useState([]);

  const handleCancel = (_appointmentNo) => {
    // Appointment cancellation API call will be wired in Task 2.
  };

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

      <div className="card filter-placeholder" aria-label="Appointment filters placeholder">
        <span className="pill-tag">Task 2 Preview</span>
        <p className="muted-text">
          Status filters and live appointment loading from the backend API will be enabled in
          Task 2.
        </p>
      </div>

      {appointments.length === 0 ? (
        <div className="card empty-state">
          <h2>No Appointments Loaded</h2>
          <p className="muted-text">
            Your booked appointments will appear here once connected to the MediSlot API.
          </p>
          <Link to="/book" className="btn btn--secondary">
            Book an Appointment
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {appointments.map((appt) => (
            <AppointmentCard
              key={appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorName}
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
