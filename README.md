# MediSlot – Clinic Appointment Booking System

Full-stack clinic appointment booking platform for scheduling in-person and video consultations, tracking appointment statuses, and managing doctor availability.

## Tech Stack

- **Frontend:** React, Vite, React Router
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication:** JWT, bcrypt
- **Caching & Events:** node-cache, Node.js EventEmitter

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

1. **Install dependencies:**

   ```bash
   cd backend
   npm install

   cd ../frontend
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` in both `backend/` and `frontend/` and fill in the values:

   ```env
   # backend/.env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=<your-secret-key>
   ```

   ```env
   # frontend/.env
   VITE_API_URL=http://localhost:5000
   ```

3. **MongoDB setup and doctor seeding:**

   Ensure MongoDB is running locally (or point `MONGO_URI` to MongoDB Atlas), then seed the initial doctors:

   ```bash
   cd backend
   npm run seed
   ```

## Running the Project

Start the backend (`node server.js` or `npm start`):

```bash
cd backend
npm start
```

Start the frontend:

```bash
cd frontend
npm run dev
```

- **Backend API:** `http://localhost:5000`
- **Frontend App:** `http://localhost:5173`

## API Endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1h JWT |
| `GET` | `/api/v1/doctors` | Public | List doctors and consultation fees |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle doctor availability |
| `POST` | `/api/v1/appointments` | Patient | Book an appointment and compute fee |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel a `booked` appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance appointment status forward |

**Richardson Maturity Model:** Level 2. The API exposes resource-oriented URIs and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with appropriate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), stopping short of Level 3 because responses omit HATEOAS hypermedia links.

## Performance

### Lazy Loading Bundle Size

| Version | Main JS bundle size |
| --- | --- |
| Before lazy loading | 283.31 kB (gzip: 88.30 kB) |
| After lazy loading | 284.61 kB (gzip: 88.93 kB) + `DoctorPanel` chunk: 0.77 kB (gzip: 0.37 kB) |

### Doctor List Cache Response Time (Postman)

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

## Scaling Analysis

Running 3 backend instances behind a load balancer breaks process-local state: `node-cache` caches `doctors:all` independently per instance and leaves stale availability on peers after invalidation, so it should be replaced with a shared **Redis** cache. `EventEmitter` only delivers events inside the emitting process, so background reminders should move to a shared message queue such as **RabbitMQ**, **Kafka**, or **Redis/BullMQ**. Concurrent slot-clash checks across instances can race past `findOne`, requiring atomic database protection such as a partial unique index (`{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }`) or transactions so cancelled slots still release. Overall, stateless service design keeps shared state, caches, queues, and concurrency guards in external shared infrastructure rather than instance memory.
