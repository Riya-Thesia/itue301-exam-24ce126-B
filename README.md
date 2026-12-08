# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (CHARUSAT — CSPIT / DEPSTAR)  
**Exam Set:** Set B — MediSlot Clinic Appointment Booking System  
**Tech Stack:** React 19 (Vite) · Express.js · MongoDB + Mongoose · JWT (`jsonwebtoken`) · `bcrypt` · `node-cache` · Node.js `EventEmitter`

---

## 1. Project Overview

MediSlot is a full-stack multi-speciality clinic appointment booking platform where:
- **Patients** register, log in, browse doctors with live fee calculation (20% discount for video visits), book conflict-free time slots, view & filter their appointments, and cancel booked appointments.
- **Doctors** log in to a lazy-loaded Doctor Panel to advance patient visit statuses (`booked` → `checked-in` → `in-consultation` → `completed`) and toggle doctor availability (which automatically invalidates the doctor list cache).
- **Backend Architecture** provides JWT authentication, role-based access control, request logging, schema validation, in-memory caching (`node-cache`), and non-blocking SMS reminder processing (`EventEmitter`).

---

## 2. Folder Structure

```text
AWF_EXAM/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   └── utils/
│       ├── cache.js
│       └── constants.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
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
        └── utils/
            └── api.js
```

---

## 3. MongoDB Setup & Seeding

1. Ensure MongoDB Community Server is running locally on `mongodb://127.0.0.1:27017` (or create a free cluster on MongoDB Atlas and copy its connection URI).
2. Copy `backend/.env.example` to `backend/.env` and set your `MONGO_URI`, `JWT_SECRET`, and `PORT`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=medislot_exam_secret_key_2026
   ```
3. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
4. Seed initial doctors (4 doctors including 1 with `isAvailable: false`) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   **Seeded Accounts:**
   - **Patient:** `patient@medislot.com` / `patient123` (`role: "patient"`)
   - **Doctor:** `doctor@medislot.com` / `doctor123` (`role: "doctor"`)

---

## 4. How to Run the Project

### Backend (Express + MongoDB)
```bash
cd backend
npm install
npm start
# OR
node server.js
```
The API server starts on `http://localhost:5000`.

### Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The React app starts on `http://localhost:5173`.

To create a production build (and inspect code-split chunks):
```bash
cd frontend
npm run build
```

---

## 5. REST API Endpoints (`/api/v1`) — 8 Main Endpoints

| No. | Method | Endpoint | Access | Purpose |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash; forces `role: "patient"`) |
| 2 | `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1-hour JWT (`{ id, role }`) |
| 3 | `GET` | `/api/v1/doctors` | Public | List doctors with fees (60s `node-cache`, `X-Cache` header) |
| 4 | `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| 5 | `POST` | `/api/v1/appointments` | Patient | Validate & book slot, compute fee, emit simulated SMS reminder event |
| 6 | `GET` | `/api/v1/appointments/my` | Patient / Doctor | Role-based retrieval: patient gets own bookings; doctor gets assigned appointments |
| 7 | `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if not owner; releases slot) |
| 8 | `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward (`booked` → `checked-in` → `in-consultation` → `completed`) |

---

## 6. Task 2 — Lazy Loading Bundle-Size Measurement

`DoctorPanel` was first statically imported in `App.jsx` and built with `npm run build`, then converted to `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>` and rebuilt:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Gzip Size | Separate `DoctorPanel` Chunk |
| :--- | :---: | :---: | :---: |
| **Before Lazy Loading** (static import) | `292.28 kB` | `90.74 kB` | None (included in main bundle) |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `286.94 kB` | `90.04 kB` | `DoctorPanel-CKZgCVEs.js` (`6.84 kB` / `2.34 kB` gzip) |

*Observation:* Lazy loading splits `DoctorPanel` into an independent JS chunk (`DoctorPanel-*.js`) that is only fetched over the network when an authenticated doctor opens `/doctor`, reducing initial bundle download for patients.

---

## 7. Task 3 — Richardson Maturity Model Assessment

**Level Reached: Level 2 (HTTP Verbs & Status Codes on Resources)**

MediSlot models distinct domain resources via clean URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) and pairs them with standard HTTP methods (`GET`, `POST`, `PATCH`) and semantically accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return plain JSON without HATEOAS hypermedia links describing available next state transitions.

---

## 8. Task 5(b) — `GET /api/v1/doctors` Cache Timing Evidence

Measured across 3 `MISS` requests (initial cold load + two cache invalidations via `PATCH /api/v1/doctors/:id`) and 3 `HIT` requests (served from `node-cache` with 60-second TTL):

| Trial | `X-Cache: MISS` (MongoDB) | `X-Cache: HIT` (`node-cache`) |
| :---: | :---: | :---: |
| **Run 1** | `21.40 ms` | `4.83 ms` |
| **Run 2** | `8.22 ms` | `3.16 ms` |
| **Run 3** | `7.71 ms` | `3.37 ms` |
| **Average** | **`12.44 ms`** | **`3.79 ms`** |

*Interpretation:* Cache hits are approximately **3.3× faster** (a 69.5% latency reduction) than cache misses because `node-cache` returns the serialized doctor list directly from Node.js process RAM, completely bypassing MongoDB query execution, socket I/O, and BSON deserialization.

---

## 9. Task 5(c) — Event-Driven Background Simulated SMS Reminder Log Evidence

*(Note: SMS delivery is simulated asynchronously using a 2-second timer in `backend/listeners/reminderListener.js`; no external paid SMS gateway is invoked.)*

```text
[REMINDER] start | 2026-12-08T09:02:02.806Z | Appointment MS1796720522803347 with Dr. Aarav Mehta on 2026-12-26 at 09:30
[POST] [/api/v1/appointments] [201] [8 ms]
[REMINDER] done  | 2026-12-08T09:02:04.816Z | Simulated SMS reminder completed for MS1796720522803347 (Dr. Aarav Mehta, 2026-12-26 09:30)
```

Notice that `[POST] [/api/v1/appointments] [201] [8 ms]` completes immediately without waiting for the 2-second simulated SMS reminder (`[REMINDER] done` logs 2.01 seconds later).

---

## 10. Task 5(d) — Horizontal Scaling Analysis (3 Instances Behind a Load Balancer)

Running MediSlot across 3 load-balanced instances breaks stateful in-process components: (1) **`node-cache`** lives inside each instance's RAM, so calling `PATCH /doctors/:id` on Instance 1 only clears Instance 1's cache while Instances 2 and 3 keep serving stale availability—replace it with a centralized **Redis** cache shared by all instances; (2) the in-process **`EventEmitter`** only runs inside the emitting Node process and drops pending reminders if that instance restarts—replace it with a durable external message broker/queue such as **BullMQ (Redis)** or **RabbitMQ** with separate worker consumers; and (3) the application-level **slot-clash check** (`findOne` followed by `create`) suffers from a TOCTOU race condition when two patients book the same slot simultaneously on different instances—enforce uniqueness atomically in MongoDB with a **partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } }` (or a distributed Redis lock). Moving caching, background jobs, and concurrency control out of Node.js memory enforces **stateless service design**, allowing any instance to handle any request identically and scale horizontally.

---

## 11. PDF Report Screenshot Checklist (`[RollNo]_SetB_Report.pdf`)

- [ ] `MyAppointmentsPage` showing `AppointmentCard`s with coloured status pills, `VIDEO` tag, and both filter dropdowns
- [ ] Postman showing `POST /api/v1/appointments` returning `201 Created`
- [ ] Postman showing `409 Conflict` when double-booking the same doctor, date, and time slot
- [ ] `npm run build` terminal output showing separate `DoctorPanel-*.js` chunk + Browser DevTools Network tab (Slow 3G) showing it downloads only on `/doctor`
- [ ] Postman response headers showing `X-Cache: MISS` followed by `X-Cache: HIT`
- [ ] Backend terminal logs showing `[POST] [/api/v1/appointments] [201]` logged before `[REMINDER] done`
- [ ] MongoDB Compass / Atlas showing a saved `Appointment` document (and an example mapped Mongoose error like `400`/`409`)
