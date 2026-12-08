# MediSlot – Clinic Appointment Booking System

MediSlot is a full-stack clinic appointment booking web application for scheduling in-person and video consultations, tracking appointment statuses, and managing doctor availability. Built with React, Vite, React Router, Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, `node-cache`, and Node.js `EventEmitter`.

## Project Structure

```text
itue301-exam-24CS034-B1/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── events/
│   ├── listeners/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

## Installation and Setup

1. Install backend and frontend dependencies:

```bash
cd backend
npm install

cd ../frontend
npm install
```

2. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017`) or use a MongoDB Atlas URI.

3. Create `.env` files from `.env.example` in both folders (never commit real `.env` files):

```env
# backend/.env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=<your-jwt-secret>
```

```env
# frontend/.env
VITE_API_URL=http://localhost:5000
```

## Running the Project

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend (also supports `node server.js`):

```bash
cd backend
npm install
npm start
```

- Frontend URL: `http://localhost:5173`
- Backend URL: `http://localhost:5000`

## API Endpoints

| HTTP Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register a patient account |
| `POST` | `/api/v1/auth/login` | Authenticate user and issue a 1-hour JWT |
| `GET` | `/api/v1/doctors` | List doctors and consultation fees |
| `PATCH` | `/api/v1/doctors/:id` | Toggle doctor availability |
| `POST` | `/api/v1/appointments` | Book an appointment and calculate fee on server |
| `GET` | `/api/v1/appointments/my` | Get logged-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Cancel an owned `booked` appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Advance appointment status forward |

## Richardson Maturity Model

This API reaches **Richardson Maturity Model Level 2**.
It uses resource-oriented URIs alongside standard HTTP verbs (`GET`, `POST`, `PATCH`) and semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
It does not reach Level 3 because responses do not include HATEOAS hypermedia links for state transitions.

## Lazy Loading Performance

| Version | Main JS Bundle Size |
| --- | --- |
| Before lazy loading | 283.31 kB (gzip: 88.30 kB) |
| After lazy loading | 284.61 kB (gzip: 88.93 kB) |

With `React.lazy` and `Suspense`, `DoctorPanel` is emitted as a separate chunk (`dist/assets/DoctorPanel-DSicBciT.js`: `0.77 kB`, gzip `0.37 kB`) that downloads only when `/doctor` is opened.

## Database Setup

Mongoose connects to MongoDB using `MONGO_URI` in `backend/.env` and defines three models: `User` (`users`), `Doctor` (`doctors`), and `Appointment` (`appointments`).

Seed the initial doctor records (idempotent; safe to re-run):

```bash
cd backend
npm run seed
```

## Cache Performance

Record actual Postman response times for `GET /api/v1/doctors` (`X-Cache: MISS` vs `X-Cache: HIT`):

| Request | Cache Status | Response Time |
| --- | --- | --- |
| 1 | MISS | _TBD_ |
| 2 | MISS | _TBD_ |
| 3 | MISS | _TBD_ |
| 4 | HIT | _TBD_ |
| 5 | HIT | _TBD_ |
| 6 | HIT | _TBD_ |
| Average | MISS | _TBD_ |
| Average | HIT | _TBD_ |

_Interpretation: Add one sentence comparing the average MISS and HIT response times after recording Postman measurements._

## Scaling Analysis

MediSlot will run three backend instances behind a load balancer.

- **`node-cache`:** Each instance holds an isolated in-memory `doctors:all` cache, so invalidation on one instance leaves stale availability on others; replace it with a shared **Redis** cache.
- **`EventEmitter`:** In-process events are not visible across instances, so reminder jobs would only stay local; use a shared message broker such as **RabbitMQ**, **Kafka**, or **Redis/BullMQ**.
- **Slot-clash checking:** Concurrent bookings on different instances can pass `findOne` simultaneously; add atomic database-level protection via a partial unique index (`{ doctorId: 1, date: 1, timeSlot: 1 }` for `status !== 'cancelled'`) or transactions.
- **Stateless design:** Externalizing caches, queues, and concurrency locks keeps application instances stateless so any instance can serve any request safely.
