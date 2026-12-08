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
    ├── utils/
    │   └── api.js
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

## Frontend API Integration, Lazy Loading & Performance (Task 2)

### Frontend API Connection Setup

1. Install dependencies and create `frontend/.env` from `frontend/.env.example`:

   ```bash
   cd frontend
   npm install
   cp .env.example .env
   ```

2. Configure `VITE_API_URL` in `frontend/.env`:

   ```env
   VITE_API_URL=http://localhost:5000
   ```

3. Start the frontend dev server (or production preview):

   ```bash
   cd frontend
   npm run dev
   ```

`frontend/src/utils/api.js` reads `import.meta.env.VITE_API_URL` once and provides `apiUrl(path)` across all pages so the API base URL is never hardcoded in components.

### API Integration Overview

- **Authentication (`LoginPage.jsx`)**: Connects Sign In (`POST /api/v1/auth/login`) and Patient Registration (`POST /api/v1/auth/register`) to the Express API, storing `{ user, token, role }` in `AuthContext` (`localStorage`).
- **Doctor Directory & Booking (`BookAppointmentPage.jsx`)**: Fetches `GET /api/v1/doctors` with a loading indicator to display doctor name, specialization, consultation fee, and availability. Submitting the booking form calls `POST /api/v1/appointments` with `Authorization: Bearer <token>` and `{ doctorId, date, timeSlot, visitType }` (never sending `fee`), prevents duplicate submits while in flight, displays the server-returned `appointmentNo` on `201`, and surfaces server error messages (such as `409` slot conflicts).
- **My Appointments, Client-Side Filters & Cancel (`MyAppointmentsPage.jsx`)**: Fetches `GET /api/v1/appointments/my` inside `useEffect()` with `appointments`, `loading`, and `error` states, resets `loading` in `finally`, shows `"Unable to load your appointments. Please try again."` on failure, and logs out + redirects to `/` on `401`. Status (`All`, `booked`, `checked-in`, `in-consultation`, `completed`, `cancelled`) and visit-type (`All`, `in-person`, `video`) dropdowns combine on the in-memory `appointments` array without extra API calls. Clicking Cancel invokes `PATCH /api/v1/appointments/:id/cancel` using the appointment's MongoDB `_id` and updates that single item in state from the server response.

### Lazy Loading (`DoctorPanel`)

`DoctorPanel` is imported in `frontend/src/App.jsx` via `React.lazy(() => import('./pages/DoctorPanel.jsx'))` and wrapped in `<Suspense fallback={...}>Loading doctor tools…</Suspense>` behind `ProtectedRoute requiredRole="doctor"`. Non-doctors accessing `/doctor` are redirected to `/my-appointments`, and Vite splits `DoctorPanel` into a separate JavaScript chunk (`dist/assets/DoctorPanel-*.js`) downloaded only when `/doctor` is visited.

### Bundle Size Measurement Table

Measured by running `npm run build` in `frontend/` before and after `React.lazy` + `Suspense`:

| Version | Main JS bundle size |
| --- | --- |
| Before lazy loading | 283.31 kB (gzip: 88.30 kB) |
| After lazy loading | 284.61 kB (gzip: 88.93 kB) + separate `DoctorPanel` chunk: 0.77 kB (gzip: 0.37 kB) |

> Note: Extracting `DoctorPanel` produced a separate `0.77 kB` lazy chunk (`DoctorPanel-*.js`), while the main bundle includes Vite's small dynamic-import preload helper (~1.3 kB).

### How to Capture Required Performance Screenshots

1. **Build Output Screenshot**:
   - Run `cd frontend && npm run build` in a terminal and capture the output showing `dist/assets/DoctorPanel-*.js` emitted as its own chunk alongside `dist/assets/index-*.js`.
2. **Browser DevTools Network Tab (Slow 3G) Screenshot**:
   - Start both servers (`cd backend && npm start` and `cd frontend && npm run preview -- --port 4173`).
   - Open `http://localhost:4173` in Chrome/Edge DevTools → **Network** tab → select **Slow 3G** throttling and filter by **JS**.
   - Sign in as a `doctor` user and note that `DoctorPanel-*.js` is **not** downloaded on `/` or `/book`.
   - Navigate to `/doctor` and capture the Network tab showing the `DoctorPanel-*.js` chunk downloading on demand (with `"Loading doctor tools…"` appearing briefly during the Slow 3G fetch).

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
├── events/
│   └── appointmentEvents.js
├── listeners/
│   └── reminderListener.js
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
│   ├── asyncHandler.js
│   └── cache.js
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

---

## Caching, Event-Driven Processing & Scaling Analysis (Task 5)

### In-Memory Caching (`node-cache`)

- `backend/utils/cache.js` configures `NodeCache` with a **60-second TTL** (`stdTTL: 60`) and cache key `'doctors:all'`.
- `GET /api/v1/doctors` returns cached data with `X-Cache: HIT` when present, or queries MongoDB, stores the payload under `'doctors:all'`, and returns `X-Cache: MISS`.
- `PATCH /api/v1/doctors/:id` calls `cache.del('doctors:all')` after updating `isAvailable` so the next `GET /api/v1/doctors` is a `MISS` with fresh availability.

### Cache Response-Time Evidence (Postman Table)

Fill this table with your actual Postman response times (`GET http://localhost:5000/api/v1/doctors`):

| Request | Cache Status | Response Time |
| --- | --- | --- |
| 1 | MISS | _Record in Postman (ms)_ |
| 2 | MISS | _Record in Postman (ms)_ |
| 3 | MISS | _Record in Postman (ms)_ |
| 4 | HIT | _Record in Postman (ms)_ |
| 5 | HIT | _Record in Postman (ms)_ |
| 6 | HIT | _Record in Postman (ms)_ |
| Average | MISS | _Calculate (R1+R2+R3)/3_ |
| Average | HIT | _Calculate (R4+R5+R6)/3_ |

**How to measure in Postman:**
1. Start the backend (`cd backend && npm start`) so the cache starts cold (`MISS #1`), then send `GET /api/v1/doctors` and check the `X-Cache: MISS` header and response time.
2. Call `PATCH /api/v1/doctors/:id` (with a doctor Bearer token) to invalidate `'doctors:all'`, then send `GET /api/v1/doctors` (`MISS #2`). Repeat one more invalidate + GET (`MISS #3`).
3. Immediately send 3 more `GET /api/v1/doctors` requests within 60 seconds and verify `X-Cache: HIT` on each (`HIT #4–#6`), then compute both averages and write one sentence interpreting how serving from in-memory `node-cache` avoids MongoDB round-trips and reduces latency.

### Event-Driven Background Processing (`EventEmitter`)

- `backend/events/appointmentEvents.js` defines a custom class extending Node.js's native `EventEmitter` and exports a single shared instance.
- `backend/listeners/reminderListener.js` is registered once at startup in `backend/server.js` (`require('./listeners/reminderListener')`). It handles `'appointment-booked'` asynchronously, simulates a 2-second SMS reminder with `[REMINDER] start` and `[REMINDER] done` timestamped logs (including `appointmentNo`, doctor name, date, and time slot), and wraps execution in `try/catch` so listener errors never crash the server.
- `POST /api/v1/appointments` emits `'appointment-booked'` after saving without awaiting the reminder, returning HTTP `201` immediately so `requestLogger` logs the response before `[REMINDER] done`.

### Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 backend instances behind a load balancer breaks instance-local state: (1) **`node-cache`** maintains separate `'doctors:all'` caches per instance, so invalidating on one leaves stale doctor availability on the other two—replace it with a shared **Redis** cache; (2) **`EventEmitter`** only notifies listeners inside the emitting Node process, so other instances never see the event—replace it with a shared message broker/queue such as **RabbitMQ**, **Kafka**, or **Redis/BullMQ**; (3) **slot-clash checking** (`findOne` + `create`) suffers a race condition when two patients hit different instances simultaneously—add atomic database-level protection such as a **partial unique index** (`{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }`) or MongoDB transactions so cancelled slots still release; overall, **stateless service design** requires moving shared caches, event queues, and concurrency locks out of process memory into shared infrastructure.
