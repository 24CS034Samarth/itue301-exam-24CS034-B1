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
├── seed/
│   └── seedDoctors.js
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

---

## MongoDB & Mongoose Schema Design (Task 4)

### MongoDB Connection

1. Ensure MongoDB is running locally (default `mongodb://127.0.0.1:27017`) or provide a MongoDB Atlas connection string.
2. Set `MONGO_URI` in `backend/.env`:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   ```

3. `backend/config/db.js` connects Mongoose using `process.env.MONGO_URI` on server startup. All three schemas enable `{ timestamps: true }` and map explicitly to collections `users`, `doctors`, and `appointments`.

### Schemas & Validation Rules

| Model (Collection) | Field | Validation & Constraints |
| --- | --- | --- |
| `User` (`users`) | `name` | String, required, trimmed |
| | `email` | String, required, unique, lowercase, trimmed |
| | `password` | String, required, min length 6, `select: false`, hashed via `bcrypt` |
| | `phone` | String, required, matches 10-digit pattern `/^\d{10}$/` |
| | `role` | Enum `patient \| doctor \| admin`, default `'patient'` |
| `Doctor` (`doctors`) | `name` | String, required, trimmed |
| | `specialization` | String, required, trimmed |
| | `consultationFee` | Number, required, `min: 100`, `max: 5000` |
| | `isAvailable` | Boolean, default `true` |
| `Appointment` (`appointments`) | `appointmentNo` | String, required, unique |
| | `patientId` | ObjectId ref `User`, required |
| | `doctorId` | ObjectId ref `Doctor`, required |
| | `date` | Date, required (stored at midnight UTC) |
| | `timeSlot` | Enum `09:00 \| 09:30 \| 10:00 \| 10:30 \| 11:00 \| 11:30 \| 12:00 \| 12:30`, required |
| | `visitType` | Enum `in-person \| video`, default `'in-person'` |
| | `fee` | Number, required, `min: 0` |
| | `status` | Enum `booked \| checked-in \| in-consultation \| completed \| cancelled`, default `'booked'` |

### Database Indexes

Defined on `Appointment`:
- `{ doctorId: 1, date: 1, timeSlot: 1 }` — accelerates slot-clash lookups (`status: { $ne: 'cancelled' }`) while allowing cancelled slots to be re-booked.
- `{ patientId: 1, date: -1 }` — optimizes patient appointment history queries sorted newest first.

### Seeding Doctors

Run the idempotent seed script (safe to run multiple times without creating duplicate doctors):

```bash
cd backend
npm run seed
# or
node seed/seedDoctors.js
```

Seeds 4 doctors across distinct specializations (`General Medicine`, `Cardiology`, `Dermatology`, `Pediatrics`) and consultation fees (`₹500`–`₹1200`), including `Dr. Priya Nair` with `isAvailable: false`.

### Booking, Cancellation & Status Business Rules

- **Booking (`POST /api/v1/appointments`)**:
  - Returns `400` if the doctor does not exist or `isAvailable` is `false`.
  - Normalizes `date` to midnight UTC and runs `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })`; returns `409` on clash.
  - Ignores any client-submitted `fee`, generates a unique `appointmentNo` (`MS` + timestamp + random digits), saves the appointment, and returns `201`.
- **Fee Calculation (Server-Side)**:
  - `in-person`: `doctor.consultationFee`
  - `video`: `Math.round(doctor.consultationFee * 0.8)` (80% rounded to nearest rupee)
- **Cancellation (`PATCH /api/v1/appointments/:id/cancel`)**:
  - Owner-only (`403` if `appointment.patientId !== req.user.id`).
  - Allowed only when `status === 'booked'` (`400` otherwise). Once cancelled, another patient can book the same slot.
- **Status Progression (`PATCH /api/v1/appointments/:id/status`)**:
  - Doctor-only (`authorize('doctor')`), allowing strictly forward transitions: `booked → checked-in → in-consultation → completed` (`400` for backward or skipped transitions).
- **My Appointments (`GET /api/v1/appointments/my`)**:
  - Filters by `req.user.id`, sorts by `date` newest first (`{ date: -1, createdAt: -1 }`), and uses `.populate('doctorId', 'name specialization')`.

### Database Error Mapping

Mapped in `backend/middleware/errorHandler.js` without exposing raw Mongoose errors or stack traces:
- `ValidationError` → `400` with `{ success: false, message, errors: [...] }`
- Duplicate key (`code === 11000`) → `409` (e.g., `"Email is already registered."`)
- `CastError` → `400` (e.g., `"Invalid doctorId identifier."`)
