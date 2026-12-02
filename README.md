# EventHive – Event & Ticket Booking Platform

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

Built with **Node.js, Express 5, TypeScript (strict mode) and PostgreSQL** using the native `pg` driver and raw, parameterized SQL (no ORM).

---

## Important Links

| Resource | Link |
|---|---|
|  Live Site (API Base) | [Live Site URL](https://apollo-level2-b8-a2.vercel.app/) |
|  GitHub Repository | [Apollo-Level2-B8A2](https://github.com/marufislamnadim/Apollo-Level2-B8A2.git) |
|  Interview Video | [Video URL](https://drive.google.com/file/d/1-RWoT9QNZTn1mY5pv0gMyi6EOpuSFjJZ/view?usp=sharing) |

---

##  Table of Contents

1. [Features](#-features)
2. [Tech Stack](#-tech-stack)
3. [Architecture](#-architecture)
4. [Folder Structure](#-folder-structure)
5. [Database Schema](#-database-schema)
6. [Getting Started](#-getting-started)
7. [Environment Variables](#-environment-variables)
8. [API Documentation](#-api-documentation)
9. [Response Format & Status Codes](#-response-format--status-codes)
10. [Author](#-author)

---

##  Features

###  Attendee
- Register and log in
- Browse and search all events (all events are publicly visible)
- Book tickets with automatic seat validation and price calculation
- View own booking history
- Cancel own bookings (seats are returned to the event)

###  Organizer
- Everything an attendee can do, **except** booking tickets for their own events (rejected with `403`)
- Create, update and delete their own events
- Automatic seat recalculation when `total_seats` changes

###  Access Control Features
- JWT-based stateless authentication (`Authorization: Bearer <token>` or `Authorization: <token>`)
- Role-based access control (RBAC)

---

##  Tech Stack

| Technology | Usage |
|---|---|
| Node.js (LTS 26.3) | Runtime |
| TypeScript (`strict: true`) | Type-safe codebase |
| Express.js 5.3 | Web framework |
| PostgreSQL + `pg` (Pool) | Relational database, raw SQL, no ORM |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT generation and verification |
| NeonDB | Hosted PostgreSQL |
| Vercel | Backend hosting |

---

##  Architecture

The project follows a **feature-based, modular layered architecture**:

```text
Request → Route → Middleware (auth / role) → Controller → Service → Database (pg Pool)
```

| Layer | Responsibility |
|---|---|
| Route | Maps endpoint + HTTP method to a controller, attaches auth/role middleware |
| Controller | Reads the request, calls the service, sends the response |
| Service | Business logic, validation rules and parameterized SQL queries |
| Middleware | JWT verification, role checks |

---

##  Folder Structure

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

##  Database Schema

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

---

##  Getting Started

### Prerequisites

- Node.js LTS (22.x or 24.x)
- PostgreSQL (local, or a hosted database such as NeonDB)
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
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME?sslmode=false
JWT_SECRET=your_super_secret_key
```

---

##  API Documentation

**Base URL**

```text
Local: http://localhost:3000/api/v1
Live:  https://apollo-level2-b8-a2.vercel.app/api/v1
```

**Authentication header** (protected endpoints). Both formats are accepted:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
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
| 9 | GET | `/api/v1/bookings` | Any Booking owner |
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

###  Events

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

##  Author

**Md Maruf Islam**
GitHub: [marufislamnadim](https://github.com/marufislamnadim)

---

> EventHive Assignment 2 · Event & Ticket Booking Platform
