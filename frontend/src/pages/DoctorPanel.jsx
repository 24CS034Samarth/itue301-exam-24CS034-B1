/**
 * Lazy-loaded Doctor Panel (doctor role required).
 * Status update controls will be implemented in later tasks.
 */
export default function DoctorPanel() {
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <span className="pill-tag">Doctor Workspace</span>
          <h1>Doctor Panel</h1>
          <p className="muted-text">
            Manage daily consultation queues and update patient visit statuses.
          </p>
        </div>
      </div>

      <div className="card placeholder-panel">
        <h2>Consultation Status Updates</h2>
        <p className="muted-text">
          Placeholder for doctor status updates (checked-in, in-consultation, completed).
          Live queue actions will be connected in subsequent tasks.
        </p>
      </div>
    </section>
  );
}
