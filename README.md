# Co-working Space Desk & Room Booking System

A full-stack Co-working Space Desk & Room Booking System built with **Node.js, Express, MongoDB (Mongoose), React, Axios, and JWT**.

Designed for high performance and strict concurrency safety: **Two members hitting "book" at the exact same instant for the same slot will never both succeed**.

---

## ⚡ Concurrency & Race Condition Prevention

MongoDB lacks traditional Postgres exclusion constraints. To eliminate race conditions during simultaneous booking attempts for the same space and time slot, this system implements a **MongoDB Transaction + Per-Space Lock Document Pattern**:

1. **Per-Space Lock Document**: Each space automatically owns a corresponding document in the internal `locks` collection with `_id = space._id`.
2. **Transactional Lock Acquisition**: When a member initiates a booking (`POST /bookings`), the request starts a MongoDB transaction and executes `findOneAndUpdate` on the space's `Lock` document.
3. **Write-Write Conflict Detection**: If two concurrent transactions target the identical space, MongoDB detects a write conflict on the `Lock` document. One transaction proceeds, while the other receives a `TransientTransactionError` / `WriteConflict`.
4. **Retry Loop & Validation**: The retried or second request re-evaluates active bookings inside its transaction, detects the newly inserted overlap, and immediately returns a clean `409 Conflict`.

> ⚠️ **Note**: MongoDB Transactions require a Replica Set (such as MongoDB Atlas free tier or local `--replSet`).

---

## 📁 Repository Structure

```
backend/
├── src/
│   ├── config/          # Database configuration (db.js)
│   ├── controllers/     # Auth, Space, Booking, Maintenance controllers
│   ├── middleware/      # Auth (JWT), Error, RateLimit, Validation
│   ├── models/          # User, Space, Booking, MaintenanceBlock, Lock schemas
│   ├── routes/          # API route definitions
│   ├── validators/      # Express-validator schemas
│   └── server.js        # Express app entrypoint
├── test-concurrency.js  # Automated race-condition test script
├── .env.example
├── Dockerfile
└── package.json

frontend/
├── src/
│   ├── api/             # Axios instance with 401 token refresh interceptor
│   ├── components/      # Navbar, ProtectedRoute, StatusBadge, AvailabilityGrid
│   ├── context/         # AuthContext (state, login, logout, refresh)
│   ├── pages/           # SpaceList, SpaceDetails, Login, Register, MemberDashboard, AdminDashboard
│   ├── App.jsx
│   └── index.css        # Glassmorphism dark mode design system
├── .env.example
├── Dockerfile
└── package.json

docker-compose.yml
README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js v18+
- MongoDB instance with Replica Set support (e.g. MongoDB Atlas Connection URI)

### 1. Environment Configuration

Copy environment template files:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your MongoDB Atlas URI:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/coworking?retryWrites=true&w=majority
JWT_SECRET=your_jwt_access_secret_15m
REFRESH_TOKEN_SECRET=your_refresh_token_secret_7d
NODE_ENV=development
```

---

### 2. Running Locally

#### Backend Setup:
```bash
cd backend
npm install
npm run dev
```
*Backend runs on `http://localhost:5000`*

#### Frontend Setup:
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:3000`*

---

## 🧪 Testing Concurrency (Race Condition Test)

To verify that two simultaneous booking requests for the identical slot cannot both succeed:

1. Register two member users via `/auth/register` (or via Frontend UI).
2. Login to obtain access tokens for both users.
3. Run the concurrency test script:

```bash
node backend/test-concurrency.js <spaceId> <tokenUser1> <tokenUser2>
```

**Expected Result:**
```
--- Results ---
[Request A] Status: 201
Payload: { _id: '...', status: 'pending', ... }
[Request B] Status: 409
Payload: { error: { message: 'The requested time slot overlaps with an existing booking', code: 'BOOKING_CONFLICT' } }

✅ TEST PASSED: Exactly one request succeeded (201) and one failed with conflict (409).
```

---

## 📡 API Endpoints Summary

### Authentication (`/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public (Rate limited) | Register member or admin user |
| POST | `/auth/login` | Public (Rate limited) | Authenticate & issue Access (15m) + Refresh (7d) tokens |
| POST | `/auth/refresh` | Public | Refresh expired access token with token rotation |
| POST | `/auth/logout` | Authenticated | Revoke refresh token |

### Spaces (`/spaces`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/spaces` | Public | List spaces with search, filters (type, capacity, date availability), & pagination |
| GET | `/spaces/:id` | Public | Get space details |
| GET | `/spaces/:id/availability` | Public | Get schedule grid data (busy bookings & maintenance) for date |
| POST | `/spaces` | Admin | Create space + auto-create internal Lock document |
| PUT | `/spaces/:id` | Admin | Update space details |
| DELETE | `/spaces/:id` | Admin | Delete space, delete Lock doc, & cascade-cancel future bookings |

### Bookings (`/bookings`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/bookings` | Member | **Transactional Concurrency-Safe Booking** |
| GET | `/bookings/me` | Member | List own user bookings with status badges |
| PATCH | `/bookings/:id/cancel` | Member | Cancel own future pending/approved booking |
| GET | `/bookings` | Admin | List all bookings filtered by status, date, or spaceId |
| PATCH | `/bookings/:id/approve` | Admin | Approve booking & **auto-reject overlapping pending requests** |
| PATCH | `/bookings/:id/reject` | Admin | Reject booking request |

### Maintenance (`/maintenance`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/maintenance` | Authenticated | List scheduled maintenance blocks |
| POST | `/maintenance` | Admin | Create maintenance block (rejects if approved booking overlaps; auto-rejects pending) |
| DELETE | `/maintenance/:id` | Admin | Remove maintenance block |

---

## 🐳 Docker Deployment (Optional)

To launch the entire stack (MongoDB Replica Set + Backend + Frontend) using Docker Compose:

```bash
docker-compose up --build
```

---

## 📖 Swagger UI Interactive API Documentation

Interactive in-browser Swagger API docs are built into the Express backend:
- **URL**: `http://localhost:5000/api-docs`
- **Features**: Test all API endpoints directly in your browser, authenticate with JWT tokens, create spaces, test the concurrency booking engine, and review queue responses without third-party apps like Postman.

---

## 🌐 Cloud Deployment Guide

### 1. Database (MongoDB Atlas)
1. Create a free M0 Cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas). (Replica set & transactions enabled by default).
2. Under Network Access, allow IP access (`0.0.0.0/0`).
3. Copy your connection string: `mongodb+srv://<user>:<pass>@cluster0.xxx.mongodb.net/coworking?retryWrites=true&w=majority`.

### 2. Backend Deployment (Render / Railway / Koyeb)
1. Connect your GitHub repository to [Render](https://render.com) or [Railway](https://railway.app).
2. Set Root Directory to `backend`.
3. Set Build Command: `npm install` and Start Command: `node src/server.js`.
4. Configure Environment Variables:
   - `PORT`: `5000`
   - `MONGODB_URI`: `<Your MongoDB Atlas URI>`
   - `JWT_SECRET`: `<Secret>`
   - `REFRESH_TOKEN_SECRET`: `<Refresh Secret>`
   - `NODE_ENV`: `production`

### 3. Frontend Deployment (Vercel / Netlify)
1. Connect your GitHub repository to [Vercel](https://vercel.com) or [Netlify](https://netlify.com).
2. Set Root Directory to `frontend`.
3. Set Build Command: `npm run build` and Output Directory: `dist`.
4. Set Environment Variable:
   - `VITE_API_BASE_URL`: `https://your-backend-url.onrender.com`
5. Vercel SPA rewrites (`frontend/vercel.json`) & Netlify redirects (`frontend/public/_redirects`) are pre-configured in the repository.
