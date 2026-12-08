# MediSlot – Clinic Appointment Booking System

Frontend application for **MediSlot**, built with React, JavaScript, Vite, and React Router as part of the ITUE301 Advanced Web Development Frameworks practical examination (Task 1).

## Frontend Installation

```bash
cd frontend
npm install
```

Optional environment configuration for Task 2+ API integration:

```bash
cp .env.example .env
```

Set `VITE_API_URL` in `frontend/.env` when connecting the backend server (for example, `http://localhost:5000`).

## Frontend Run Commands

Start the development server:

```bash
cd frontend
npm run dev
```

Build for production:

```bash
cd frontend
npm run build
```

Preview the production build:

```bash
cd frontend
npm run preview
```

Run linter:

```bash
cd frontend
npm run lint
```

## Current Frontend Folder Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── components/
    │   ├── AppointmentCard.jsx
    │   ├── NavBar.jsx
    │   └── ProtectedRoute.jsx
    ├── context/
    │   └── AuthContext.jsx
    ├── pages/
    │   ├── BookAppointmentPage.jsx
    │   ├── DoctorPanel.jsx
    │   ├── LoginPage.jsx
    │   └── MyAppointmentsPage.jsx
    ├── App.jsx
    ├── index.css
    └── main.jsx
```

## Task 1 Implemented Scope

- **Routing (`App.jsx`)**:
  - `/` → `LoginPage`
  - `/book` → `BookAppointmentPage` (protected)
  - `/my-appointments` → `MyAppointmentsPage` (protected)
  - `/doctor` → `DoctorPanel` (lazy-loaded with `React.lazy` & `Suspense` fallback `"Loading doctor tools…"`, `doctor` role required)
- **Authentication Context (`AuthContext.jsx`)**: Holds `{ user, token, role }`, provides `login()` and `logout()`, and persists state in `localStorage`.
- **Route Protection (`ProtectedRoute.jsx`)**: Redirects unauthenticated users to `/` and non-doctors accessing `/doctor` to `/my-appointments`.
- **Navigation (`NavBar.jsx`)**: Uses React Router `Link` for internal navigation.
- **Appointment Card (`AppointmentCard.jsx`)**: Presentational component displaying `appointmentNo`, `doctorName`, formatted `DD/MM/YYYY` `date`, `timeSlot`, `visitType`, status badge colour-map (`booked`, `checked-in`, `in-consultation`, `completed`, `cancelled`), `VIDEO` tag for video consultations, and `Cancel` button calling `onCancel(appointmentNo)` only when `status` is `booked`.
- **Appointment Booking (`BookAppointmentPage.jsx`)**: Controlled form with allowed slots (`09:00`–`12:30`), visit type (`in-person` / `video`), live render-time payable fee calculation (100% in-person, 80% rounded to nearest rupee for video), and `VITE_API_URL` preparation for `GET /api/v1/doctors`.
