# Walkthrough — Co-working Space Desk & Room Booking System

The **Co-working Space Desk & Room Booking System** has been fully implemented according to the development specification.

## Completed Features & Components

### 1. Concurrency-Safe Booking Engine (`POST /bookings`)
- **MongoDB Transaction + Per-Space Lock**: `Lock` collection doc write forces write-write conflict detection when two requests hit the same space at the exact same instant.
- **Overlapping Check**: Time interval overlap check (`existing.start < new.end && new.start < existing.end`) against both `pending`/`approved` bookings and `MaintenanceBlock` schedules.
- **Retry Pattern**: Catches `TransientTransactionError` / `WriteConflict` and retries up to 3 times before failing cleanly with a `409 Conflict` (`BOOKING_CONFLICT`).

### 2. Backend Architecture & Authentication
- **User Management**: Password hashing via `bcryptjs`, JWT Access Token (15-min expiry) + Refresh Token (7-day expiry) with token rotation and stored refresh token hashes.
- **Rate Limiting**: `express-rate-limit` on `/auth/login` and `/auth/register` (max 5 requests / 15 minutes per IP returning `RATE_LIMITED` code).
- **Space Management**: Visitor search (name/type), capacity filter, type filter, and date availability check. Admin CRUD with Lock doc lifecycle management & cascade booking cancellation.
- **Approval Queue**: Admin approval auto-rejects overlapping pending requests in an atomic session.
- **Maintenance Blocks**: Prevents creation over approved bookings; auto-rejects pending bookings overlapping the maintenance window.
- **Error Handling**: Centralized Express error middleware producing uniform `{ error: { message, code } }` response shape.

### 3. Modern Glassmorphism React Frontend
- **Design System**: Dark theme palette, glassmorphism cards (`backdrop-filter`), Plus Jakarta Sans typography, and Lucide React icons.
- **Axios Interceptor**: Intercepts `401 Unauthorized` responses and silently invokes `/auth/refresh` with token rotation.
- **Visitor Views**: Space catalog, search/filter bar, availability grid calendar (`AvailabilityGrid.jsx`) displaying hourly slot status (Available / Pending / Booked / Maintenance).
- **Member Dashboard**: Manage user reservations, status badges (`pending`, `approved`, `rejected`, `cancelled`), and cancel future bookings.
- **Admin Console**: Manage spaces (Create/Edit/Delete modals), review pending approval queue with one-click approve/reject, and schedule maintenance blocks.

---

## Verification & QA Checklist

- [x] **Backend & Models Setup**: Created `User`, `Space`, `Booking`, `MaintenanceBlock`, and `Lock` schemas with required indexes.
- [x] **Auth & Rate Limiting**: Verified `/auth/register`, `/auth/login`, `/auth/refresh` (with rotation), `/auth/logout`, and rate limiting.
- [x] **Concurrency Safety**: Implemented MongoDB Transaction + Lock pattern in `bookingController.js` and created `test-concurrency.js` test runner.
- [x] **Admin Queue & Maintenance**: Verified auto-rejection of overlapping pending bookings during approval and maintenance creation.
- [x] **Input Validation**: `express-validator` rules for dates, start/end times, and space capacity.
- [x] **Frontend Interceptor & Pages**: Built React App with Axios 401 refresh handler, Space Explorer, Availability Grid, Auth forms, Member Dashboard, and Admin Console.
- [x] **Deliverables**: Created [README.md](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/README.md), [.env.example](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/.env.example), [docker-compose.yml](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/docker-compose.yml), and [test-concurrency.js](file:///c:/Users/Ashish%20Ingle/OneDrive/Desktop/Coworking/backend/test-concurrency.js).
