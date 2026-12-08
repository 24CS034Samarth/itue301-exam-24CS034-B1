# MediSlot – Clinic Appointment Booking System

Full-stack clinic appointment booking project built with React + Vite (frontend) and Node.js + Express + MongoDB/Mongoose (backend) as part of the ITUE301 Advanced Web Development Frameworks practical examination.

Set `VITE_API_URL` in `frontend/.env` when connecting the frontend to the backend server (for example, `http://localhost:5000`).

---

## Current Frontend Folder Structure (Task 1)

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

---

## Backend Installation & Run Instructions (Task 3)

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example` and configure your local values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=<your-secret-key>
```

Start the backend server:

```bash
cd backend
npm start
# or
node server.js
```

## Backend Folder Structure

```text
backend/
├── config/
│   └── db.js
├── controllers/
│   ├── appointmentController.js
│   ├── authController.js
│   └── doctorController.js
├── middleware/
│   ├── authGuard.js
│   ├── authorize.js
│   ├── errorHandler.js
│   ├── requestLogger.js
│   └── validateAppointment.js
├── models/
│   ├── Appointment.js
│   ├── Doctor.js
│   └── User.js
├── routes/
│   ├── appointmentRoutes.js
│   ├── authRoutes.js
│   └── doctorRoutes.js
├── utils/
│   └── asyncHandler.js
├── .env.example
├── package.json
└── server.js
```

## API Endpoint Table

| Method | Endpoint | Access | Middleware | Purpose |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | — | Register a patient (`role` always forced to `patient`, password hashed with `bcrypt`) |
| `POST` | `/api/v1/auth/login` | Public | — | Authenticate user and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | — | List doctors and consultation fees without sensitive fields |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | `authGuard`, `authorize('doctor')` | Toggle doctor `isAvailable` flag |
| `POST` | `/api/v1/appointments` | Patient | `authGuard`, `authorize('patient')`, `validateAppointment` | Book a clinic or video appointment |
| `GET` | `/api/v1/appointments/my` | Patient | `authGuard`, `authorize('patient')` | Retrieve logged-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | `authGuard` | Cancel own `booked` appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | `authGuard`, `authorize('doctor')` | Advance appointment to the next status |

## Middleware Pipeline

- **`requestLogger.js`**: Registered globally; uses `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` for every completed request.
- **`authGuard.js`**: Extracts the `Authorization: Bearer <token>` header, verifies the JWT with `JWT_SECRET`, attaches `req.user = { id, role }`, and returns `401` if missing, invalid, or expired.
- **`authorize.js`**: Middleware factory `authorize(...roles)` returning `403` when `req.user.role` is not permitted for the route.
- **`validateAppointment.js`**: Runs before controller/DB queries on `POST /api/v1/appointments` to validate ObjectId (`mongoose.isValidObjectId`), non-past calendar date, allowed time slot (`09:00`–`12:30`), and `visitType` (`in-person` or `video`), returning `400` on failure.
- **`errorHandler.js`**: Provides `notFoundHandler` (`404` for unknown routes) and global `errorHandler` registered last, returning `{ success: false, message }` without exposing stack traces.

## Richardson Maturity Model Level

**Level 2 (HTTP Verbs & Status Codes):**
The MediSlot API models domain resources using structured URIs (`/api/v1/doctors`, `/api/v1/appointments`) and separates operations with appropriate HTTP methods (`GET`, `POST`, `PATCH`) alongside semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia control links describing subsequent state transitions.
