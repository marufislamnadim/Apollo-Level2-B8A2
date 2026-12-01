# 🎟️ EventHive – Event & Ticket Booking Platform

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

Built with **Node.js, Express 5, TypeScript (strict mode) and PostgreSQL** using the native `pg` driver and raw, parameterized SQL (no ORM).

---

## 🔗 Important Links

| Resource | Link |
|---|---|
| 🌐 Live Site (API Base) | [Live Site URL](live-site-url) |
| 💻 GitHub Repository | [Apollo-Level2-B8A2](https://github.com/marufislamnadim/Apollo-Level2-B8A2.git) |
| 🎥 Interview Video 1 | [Video URL 1](video-url-1) |
| 🎥 Interview Video 2 | [Video URL 2](video-url-2) |

---

## 📑 Table of Contents

1. [Features](#-features)
2. [Tech Stack](#-tech-stack)
3. [Architecture](#-architecture)
4. [Folder Structure](#-folder-structure)
5. [Database Schema](#-database-schema)
6. [Getting Started](#-getting-started)
7. [Environment Variables](#-environment-variables)
8. [API Documentation](#-api-documentation)
9. [Response Format & Status Codes](#-response-format--status-codes)
10. [Business Rules Summary](#-business-rules-summary)
11. [Security](#-security)
12. [Deployment](#-deployment)
13. [Technical Interview Videos](#-technical-interview-videos)
14. [Author](#-author)

---

## ✨ Features

### 👤 Attendee
- Register and log in
- Browse and search all events (all events are publicly visible)
- Book tickets with automatic seat validation and price calculation
- View own booking history
- Cancel own bookings (seats are returned to the event)

### 🎤 Organizer
- Everything an attendee can do, **except** booking tickets for their own events (rejected with `403`)
- Create, update and delete their own events
- Automatic seat recalculation when `total_seats` changes

### ⚙️ Platform
- JWT-based stateless authentication (`Authorization: Bearer <token>` or `Authorization: <token>`)
- Role-based access control (RBAC)
- Seat-count inventory with database-level integrity checks
- Case-insensitive event search (`ILIKE` on title and description)

---

## 🛠 Tech Stack

| Technology | Usage |
|---|---|
| Node.js (LTS 22.x / 24.x) | Runtime |
| TypeScript (`strict: true`) | Type-safe codebase |
| Express.js 5.x | Web framework |
| PostgreSQL + `pg` (Pool) | Relational database, raw SQL, no ORM |
| bcrypt | Password hashing |
| jsonwebtoken | JWT generation and verification |
| NeonDB / Supabase / Aiven | Hosted PostgreSQL |
| Vercel / Render / Railway | Backend hosting |

---

## 🏗 Architecture

The project follows a **feature-based (modular), layered architecture**:

```text
Request → Route → Middleware (auth / role) → Controller → Service → Database (pg Pool)
```

| Layer | Responsibility |
|---|---|
| Route | Maps endpoint + HTTP method to a controller, attaches auth/role middleware |
| Controller | Reads the request, calls the service, sends the response |
| Service | Business logic, validation rules and parameterized SQL queries |
| Middleware | JWT verification, role checks, error handling |

---

## 📂 Folder Structure

```text
├── README.md
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── utils/
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module (`auth`, `event`, `booking`) contains its own route, controller, service and related files.

---

## 🗄 Database Schema

Tables are created automatically on server start (`initDB`), with `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints enforced at the database level.

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) DEFAULT 'attendee' NOT NULL
    CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(255) NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  total_seats INT NOT NULL CHECK (total_seats > 0),
  available_seats INT NOT NULL
    CHECK (available_seats >= 0 AND available_seats <= total_seats),
  price DECIMAL(15,2) NOT NULL CHECK (price >= 0),
  organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
  total_price DECIMAL(15,2) NOT NULL,
  status VARCHAR(30) DEFAULT 'confirmed' NOT NULL
    CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Relationships**

- `users (1) ──< (N) events` via `events.organizer_id`
- `users (1) ──< (N) bookings` via `bookings.attendee_id`
- `events (1) ──< (N) bookings` via `bookings.event_id`

**Notes**

- Events with `confirmed` bookings cannot be deleted. Remaining `cancelled` bookings are removed together with the event (cascade delete).
- `updated_at` is refreshed on every event update, booking cancellation and seat change.
- `total_price` is calculated as `tickets_booked * event.price`.

---

## 🚀 Getting Started

### Prerequisites

- Node.js LTS (22.x or 24.x)
- PostgreSQL (local, or a hosted database such as NeonDB / Supabase / Aiven)
- npm

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/marufislamnadim/Apollo-Level2-B8A2.git

# 2. Move into the project folder
cd Apollo-Level2-B8A2

# 3. Install dependencies
npm install

# 4. Create your environment file
cp .env.example .env
# then fill in the values (see the next section)

# 5. Start the development server
npm run dev
```

The server starts on `http://localhost:<PORT>`. Database tables are created automatically on startup.

### Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the development server with auto-reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run the compiled production build |

---

## 🔐 Environment Variables

Create a `.env` file in the project root (a ready-made `.env.example` is included):

```env
# Server
PORT=5000

# PostgreSQL connection string
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME?sslmode=require

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
```

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |

---

## 📡 API Documentation

**Base URL**

```text
Local: http://localhost:5000/api/v1
Live:  LIVE_SITE_URL/api/v1
```

**Authentication header** (protected endpoints). Both formats are accepted:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

**JWT payload**

```json
{ "id": 1, "role": "organizer" }
```

### Endpoint Overview

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer (owner) |
| 7 | DELETE | `/api/v1/events/:id` | Organizer (owner) |
| 8 | POST | `/api/v1/bookings` | Attendee / Organizer |
| 9 | GET | `/api/v1/bookings` | Any authenticated user |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Booking owner |

---

### 🔹 Authentication

#### 1. User Registration

`POST /api/v1/auth/signup` · **Public**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

**Success `201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

#### 2. User Login

`POST /api/v1/auth/login` · **Public**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password (same message for both cases)

---

### 🔹 Events

#### 3. Create Event

`POST /api/v1/events` · **Protected (organizer only)**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success `201 Created`**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

- `organizer_id` is taken from the verified JWT (`req.user.id`), never from the request body.
- `available_seats` is initialized equal to `total_seats`.

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

#### 4. Get All Events (with optional search)

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · **Public**

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

- `search` is a case-insensitive partial match (`ILIKE`) on `title` or `description`.
- Without `search`, all events are returned newest first (`created_at DESC`).
- An empty result returns `200` with `"data": []`.

#### 5. Get Single Event

`GET /api/v1/events/:id` · **Public**

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

#### 6. Update Event

`PATCH /api/v1/events/:id` · **Protected (organizer who created the event)**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one is required). Only the fields present in the body are changed, and the `SET` clause is built dynamically with fully parameterized values.

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Seat adjustment rule**

```text
sold = SUM(tickets_booked) of bookings with status 'confirmed'
available_seats = new_total_seats - sold
```

- Example: 50 seats with 10 sold, updating `total_seats` to 60 gives `available_seats = 50`.
- If `total_seats` is not in the request, `available_seats` stays unchanged.
- If the new total is lower than the tickets already sold, the request is rejected with `400`.
- Changing `price` affects only future bookings. Existing bookings keep their original `total_price`.

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

#### 7. Delete Event

`DELETE /api/v1/events/:id` · **Protected (organizer who created the event)**

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

- If the event has any booking with status `confirmed`, deletion is blocked with `400` to preserve booking history.
- Otherwise the event is deleted, and its remaining `cancelled` bookings are removed with it (cascade).

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### 🔹 Bookings

#### 8. Book Event Tickets

`POST /api/v1/bookings` · **Protected (attendee or organizer)**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success `201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Business rules (checked in this order)**

1. Event not found → `404`
2. `event.organizer_id` equals `req.user.id` → `403` (organizers cannot book their own events)
3. Event date has already passed → `400`
4. `available_seats < tickets_booked` → `400` (insufficient seats)
5. `total_price = event.price * tickets_booked`
6. `available_seats` is decremented and the booking is inserted with status `confirmed`

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

#### 9. Get User Bookings

`GET /api/v1/bookings` · **Protected (any authenticated user)**

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

- Returns only the bookings of `req.user.id`, newest first.
- An empty list returns `200` with `"data": []`.

**Errors:** `401` missing/invalid token

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · **Protected (booking owner, attendee or organizer)**

**Success `200 OK`**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Business rules (checked in this order)**

1. Invalid id → `400`
2. Booking not found → `404`; booking belongs to another user → `403`
3. Booking already `cancelled` → `409`
4. Event date has already passed → `400`
5. Booking status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 🚨 Response Format & Status Codes

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule failures (for example, sold out or deletion blocked) return a clear message such as `"Insufficient available seats for this event"`; the `errors` array is optional for them. Stack traces and raw SQL errors are never exposed.

| Code | Meaning |
|---|---|
| `200` | Successful GET, PATCH, DELETE |
| `201` | Resource created (POST) |
| `400` | Validation failure, invalid input, insufficient seats, event already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| `401` | Missing, malformed, expired or invalid JWT |
| `403` | Wrong role, organizer booking own event, or accessing another user's resource |
| `404` | Event, booking or user not found |
| `409` | Duplicate email, or booking already cancelled |
| `500` | Unexpected server or database failure |

---

## 📋 Business Rules Summary

| Area | Rule |
|---|---|
| Role check order | For `:id` endpoints: resource exists (`404`) first, then ownership/permission (`403`) |
| Booking | Organizers cannot book their own events (`403`); past events cannot be booked (`400`) |
| Pricing | `total_price = tickets_booked * event.price`, frozen at booking time |
| Cancellation | Only the booking owner can cancel; seats are returned to the event; not allowed after the event date |
| Update event | `available_seats = new_total_seats - confirmed tickets sold`, never negative |
| Delete event | Blocked while confirmed bookings exist |
| Timestamps | `updated_at` refreshed on every update, cancellation and seat change |

---

## 🔒 Security

- **Parameterized queries** (`pool.query(text, [$1, $2])`) for every database operation. User input is never concatenated into SQL.
- **bcrypt** password hashing; the password is never returned in any response.
- **JWT** verification in auth middleware, with the decoded `{ id, role }` attached to `req.user` (type-extended for strict TypeScript).
- **RBAC** middleware restricting routes by role.
- **Database-level constraints** (`CHECK`, `UNIQUE`, `NOT NULL`, foreign keys) in addition to application checks.
- Same error message for wrong email and wrong password on login.

---

## ☁️ Deployment

| Component | Platform |
|---|---|
| Backend | Vercel / Render / Railway — [Live Site URL](live-site-url) |
| Database | NeonDB / Supabase / Aiven (PostgreSQL) |

Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `PORT` in the hosting platform's environment settings before deploying.

---

## 🎥 Technical Interview Videos

| Video | Question Answered | Link |
|---|---|---|
| Video 1 | _(write the question you answered)_ | [Video URL 1](video-url-1) |
| Video 2 | _(write the question you answered)_ | [Video URL 2](video-url-2) |

---

## 👨‍💻 Author

**Md Maruf Islam**
GitHub: [marufislamnadim](https://github.com/marufislamnadim)

---

> EventHive Assignment 2 · Event & Ticket Booking Platform