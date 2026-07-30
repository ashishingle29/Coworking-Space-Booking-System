# Co-working Space Desk & Room Booking System — Implementation Plan & Task Tracking

## Overview
This document serves as the master implementation plan and task tracking specification for building the **Co-working Space Desk & Room Booking System**.

The stack consists of **Node.js, Express, MongoDB (Mongoose), React, Axios, and JWT**. The single most critical non-negotiable technical requirement is preventing race conditions: **two members attempting to book the identical slot at the exact same instant must not both succeed**. This is handled via a **MongoDB Transaction + Per-Space Lock** pattern.

---

## User Review Required

> [!IMPORTANT]
> **MongoDB Concurrency Requirement**: MongoDB transactions require a Replica Set (such as MongoDB Atlas free tier or local replica set `--replSet`). Transactions will fail on a standalone single-node `mongod`.

> [!IMPORTANT]
> **Space Deletion Cascade Strategy**: Deleting a space that has active or future bookings will **cascade-cancel** all future associated bookings.

> [!NOTE]
> **Maintenance Blocks vs Approved Bookings**: Creating a Maintenance Block over a time range with existing **approved** bookings will be rejected. Any overlapping **pending** bookings will be automatically updated to `status: 'rejected'`.

---

## Open Questions
- None at present. All requirements map directly to the development spec.

---

## Proposed Changes & File Structure

### Project Layout
The application is structured as a monorepo-style codebase:

```
Coworking/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Space.js
│   │   │   ├── Booking.js
│   │   │   ├── MaintenanceBlock.js
│   │   │   └── Lock.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── error.js
│   │   │   ├── rateLimit.js
│   │   │   └── validate.js
│   │   ├── validators/
│   │   │   ├── authValidator.js
│   │   │   ├── spaceValidator.js
│   │   │   └── bookingValidator.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── spaceController.js
│   │   │   ├── bookingController.js
│   │   │   └── maintenanceController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── spaceRoutes.js
│   │   │   ├── bookingRoutes.js
│   │   │   └── maintenanceRoutes.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axiosInstance.js
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── AvailabilityGrid.jsx
│   │   │   └── Modal.jsx
│   │   ├── pages/
│   │   │   ├── SpaceList.jsx
│   │   │   ├── SpaceDetails.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── MemberDashboard.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── README.md
├── .env.example
└── docker-compose.yml
```

---

## Detailed Task Tracking Checklist

### Phase 1: Database Setup & Models
- [x] [NEW] [db.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/config/db.js): Mongoose connection initialization.
- [x] [NEW] [User.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/models/User.js): Schema for `User` with `name`, `email` (unique index), `passwordHash`, `role` (`member`|`admin`), `refreshTokenHash`.
- [x] [NEW] [Space.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/models/Space.js): Schema for `Space` with `name` (text index), `type` (`desk`|`room`), `capacity`, `amenities`.
- [x] [NEW] [Booking.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/models/Booking.js): Schema for `Booking` with `spaceId`, `userId`, `date` (midnight UTC), `startTime` ("HH:mm"), `endTime` ("HH:mm"), `status` (`pending`|`approved`|`rejected`|`cancelled`). Compound index `{ spaceId: 1, date: 1, status: 1 }`.
- [x] [NEW] [MaintenanceBlock.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/models/MaintenanceBlock.js): Schema for `MaintenanceBlock` with `spaceId`, `startDatetime`, `endDatetime`, `reason`.
- [x] [NEW] [Lock.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/models/Lock.js): Internal `Lock` schema with `_id` = `spaceId`, `lockedAt`.

### Phase 2: Backend — Authentication (JWT + Refresh Flow)
- [x] [NEW] [rateLimit.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/middleware/rateLimit.js): Express rate limiting on `/auth/login` and `/auth/register` (max 5 requests / 15 mins).
- [x] [NEW] [auth.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/middleware/auth.js): `authenticate` (verify 15-min JWT access token) and `authorize(...roles)`.
- [x] [NEW] [authController.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/controllers/authController.js):
  - `POST /auth/register`: Hash password, create member user.
  - `POST /auth/login`: Verify credentials, issue 15-min access token & 7-day refresh token, save bcrypt hash of refresh token in DB.
  - `POST /auth/refresh`: Validate refresh token against hash, issue new access token and rotate refresh token.
  - `POST /auth/logout`: Clear refresh token hash in User doc.
- [x] [NEW] [authRoutes.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/routes/authRoutes.js): Connect auth endpoints to controller.

### Phase 3: Backend — Space Management (Visitor & Admin)
- [x] [NEW] [spaceController.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/controllers/spaceController.js):
  - `GET /spaces`: Visitor list with search (name/type), type filter, capacity filter, date availability check, and pagination.
  - `GET /spaces/:id`: Visitor view single space details.
  - `GET /spaces/:id/availability?date=YYYY-MM-DD`: Visitor view booked slots and maintenance blocks for a given date.
  - `POST /spaces`: Admin create space + automatically create initial `Lock` document with `_id = space._id`.
  - `PUT /spaces/:id`: Admin edit space details.
  - `DELETE /spaces/:id`: Admin delete space + delete its `Lock` doc + cascade-cancel future bookings.
- [x] [NEW] [spaceRoutes.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/routes/spaceRoutes.js): Wire visitor & admin space endpoints.

### Phase 4: Backend — Concurrency-Critical Booking Engine
- [x] [NEW] [bookingController.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/controllers/bookingController.js):
  - `POST /bookings` (Member only):
    1. Input validation check.
    2. Start Mongoose session & transaction.
    3. `findOneAndUpdate` on `Lock` for `spaceId`, updating `lockedAt = new Date()`.
    4. Query `pending`/`approved` bookings for `spaceId` + `date` and check interval overlap (`existing.start < new.end && new.start < existing.end`).
    5. If overlap exists -> abort transaction & return `409 Conflict`.
    6. If no overlap -> insert Booking (`pending`), commit transaction.
    7. Wrap inside retry loop for `TransientTransactionError` / `WriteConflict` (up to 3 retries).
  - `GET /bookings/me`: Member view own bookings.
  - `PATCH /bookings/:id/cancel`: Member cancel own future pending/approved booking.
- [x] [NEW] [bookingRoutes.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/routes/bookingRoutes.js): Route definitions for member bookings.
- [x] **Concurrency Verification**: Script and execute simultaneous `POST /bookings` requests to prove exclusion constraint works.

### Phase 5: Backend — Admin Approval Queue & Maintenance Blocks
- [x] [NEW] [maintenanceController.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/controllers/maintenanceController.js):
  - `POST /maintenance` (Admin): Create block. Reject if overlapping approved booking exists; auto-reject overlapping pending bookings.
- [x] Expand `bookingController.js`:
  - `GET /bookings` (Admin): Filter by status, date, spaceId.
  - `PATCH /bookings/:id/approve` (Admin): Approve target booking + bulk-update overlapping pending bookings to `rejected` in session.
  - `PATCH /bookings/:id/reject` (Admin): Set booking status to `rejected`.
- [x] [NEW] [maintenanceRoutes.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/routes/maintenanceRoutes.js): Connect admin maintenance routes.

### Phase 6: Input Validation & Centralized Error Middleware
- [x] [NEW] [validate.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/middleware/validate.js) & validators: Validate date >= today, startTime < endTime, valid email/pass, positive capacity, valid objectIds.
- [x] [NEW] [error.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/src/middleware/error.js): Global error handling returning uniform JSON structure:
  ```json
  {
    "error": {
      "message": "Human readable string",
      "code": "ERROR_CODE"
    }
  }
  ```

### Phase 7: Frontend — API Layer & Visitor Experience
- [x] [NEW] [axios.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/api/axios.js): Axios client with 401 response interceptor for automatic refresh token handling.
- [x] [NEW] [AuthContext.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/context/AuthContext.jsx): Global auth state holding user data, access token, login/logout functions.
- [x] [NEW] [SpaceList.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/SpaceList.jsx): Search input, type filter, capacity filter, date availability selector, pagination controls, space cards.
- [x] [NEW] [SpaceDetails.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/SpaceDetails.jsx) & [AvailabilityGrid.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/components/AvailabilityGrid.jsx): Visual slot grid for date showing free / booked / maintenance status.

### Phase 8: Frontend — Auth & Member Dashboard
- [x] [NEW] [Login.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/Login.jsx) & [Register.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/Register.jsx): Premium modern forms with input validation feedback.
- [x] [NEW] [MemberDashboard.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/MemberDashboard.jsx):
  - Booking creation modal/form on Space Details.
  - Tabular view of user's own bookings with status badges (`pending`, `approved`, `rejected`, `cancelled`).
  - Action button to cancel future bookings.

### Phase 9: Frontend — Admin Dashboard
- [x] [NEW] [AdminDashboard.jsx](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/frontend/src/pages/AdminDashboard.jsx):
  - Space CRUD management table (Add, Edit, Delete modals).
  - Approval Queue: Pending bookings table with Approve / Reject controls.
  - Booking filters (status, date, space).
  - Maintenance Block creation form & schedule viewer.

### Phase 10: Manual QA & Polish
- [x] Full run-through of the manual QA checklist across Visitor, Member, and Admin roles.
- [x] Mobile responsiveness verification (flexbox/grid layouts).

### Phase 11: Documentation & Optional Deliverables
- [x] [NEW] [README.md](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/README.md): Setup instructions, environment variable descriptions, API route table, concurrency strategy breakdown.
- [x] [NEW] [.env.example](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/.env.example): Complete sample environment variables.
- [x] [NEW] [docker-compose.yml](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/docker-compose.yml): Container configuration.

---

## Verification Plan

### Automated / Scripted Concurrency Test
- Run a standalone Node.js test script sending 2 parallel `POST /bookings` calls with identical `spaceId`, `date`, `startTime`, and `endTime` using `Promise.all()`.
- Verify output: exactly one request receives `201 Created` and the second receives `409 Conflict`.

### Manual QA Verification
1. **Auth & Tokens**: Login as Member -> wait or trigger 401 -> confirm Axios interceptor successfully refreshes token without logging out user.
2. **Visitor Search**: Filter spaces by type (`desk`/`room`), capacity, and date availability.
3. **Booking Flow**: Member creates booking -> appears as `pending` on Member Dashboard.
4. **Admin Approval**: Admin approves booking -> status updates to `approved` -> check that any conflicting `pending` bookings automatically turn to `rejected`.
5. **Maintenance Overlap**: Attempt to add maintenance block over approved booking -> confirm rejection; attempt over pending booking -> confirm pending booking is auto-rejected.
