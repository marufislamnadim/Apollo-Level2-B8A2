
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), "src", ".env")
});
var config = {
  port: process.env.PORT,
  connectionString: process.env.DATABASE_URL,
  JWT_secret_key: process.env.JWT_SECRET_KEY
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connectionString
});
var initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY, 
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(30) DEFAULT 'attendee' NOT NULL CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(255) NOT NULL,
      date DATE NOT NULL,
      location TEXT NOT NULL,
      total_seats INT  NOT NULL CHECK (total_seats > 0),
      available_seats INT  NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
      price DECIMAL(15,2) NOT NULL CHECK (price >= 0),
      organizer_id INT REFERENCES users(id) ON DELETE CASCADE  NOT NULL , 
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      ) 
      `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INT REFERENCES events(id) ON DELETE CASCADE NOT NULL,
      attendee_id INT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
      tickets_booked INT  NOT NULL CHECK (tickets_booked > 0),
      total_price DECIMAL(15,2) NOT NULL,
      status VARCHAR(30) DEFAULT 'confirmed' NOT NULL CHECK (status IN ('confirmed', 'cancelled')), 
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      ) 
      `);
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";
var registerUserInDB = async (payload) => {
  const { name, email, password, role } = payload;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email]
  );
  if (user.rowCount === 1) {
    const error = new Error("Email already registered");
    error.statusCode = 409;
    throw error;
  }
  const hashPassword = await bcrypt.hash(password, 8);
  const result = await pool.query(
    `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING id, name, email, role, created_at, updated_at;
        `,
    [name, email, hashPassword, role]
  );
  return result.rows[0];
};
var logInUserInDB = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email]
  );
  if (user.rowCount === 0) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const passwordMatch = await bcrypt.compare(password, user.rows[0].password);
  if (!passwordMatch) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  const accessToken = jwt.sign(jwtPayload, env_default.JWT_secret_key, {
    expiresIn: "1d"
  });
  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { accessToken, user: user.rows[0] };
};
var authService = {
  logInUserInDB,
  registerUserInDB
};

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.controller.ts
var registerUser = async (req, res) => {
  try {
    const result = await authService.registerUserInDB(req.body);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registration successfull",
      data: result
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    res.status(statusCode).json({
      success: false,
      message: error.message || "Validation failure",
      error: error.message
    });
  }
};
var loginUser = async (req, res) => {
  try {
    const result = await authService.logInUserInDB(req.body);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Log In successfull",
      data: result
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;
    res.status(statusCode).json({
      success: false,
      message: error.message || "Validation failure",
      error: error.message
    });
  }
};
var authController = {
  registerUser,
  loginUser
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.registerUser);
router.post("/login", authController.loginUser);
var authRouter = router;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/modules/events/events.route.ts
import { Router as Router2 } from "express";

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: "Invalid / missing token"
        });
      }
      const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;
      const decode = jwt2.verify(
        token,
        env_default.JWT_secret_key
      );
      console.log("Inside auth.ts decoded : ", decode);
      const user = await pool.query(
        `
      SELECT * FROM users WHERE id=$1`,
        [decode.id]
      );
      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Organiser not found"
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Caller is not Organizer"
        });
      }
      req.user = user.rows[0];
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_default = auth;

// src/types/userTypes.ts
var USER_ROLES = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/types/dateModifier.ts
var modifiedDate = (input) => {
  const bad = () => Object.assign(new Error("Invalid date. Use YYYY-MM-DD or DD-MM-YYYY"), {
    statusCode: 400
  });
  if (typeof input !== "string") throw bad();
  const value = input.trim();
  let year;
  let month;
  let day;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dmy = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (iso) {
    [, year, month, day] = iso;
  } else if (dmy) {
    [, day, month, year] = dmy;
  } else {
    throw bad();
  }
  if (!year || !month || !day) throw bad();
  const d = new Date(Date.UTC(+year, +month - 1, +day));
  if (d.getUTCFullYear() !== +year || d.getUTCMonth() !== +month - 1 || d.getUTCDate() !== +day) {
    throw bad();
  }
  return `${year}-${month}-${day}`;
};
var dateModifier_default = modifiedDate;

// src/modules/events/events.service.ts
var createEventIntoDB = async (payLoad, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payLoad;
  const result = await pool.query(
    `
    INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      total_seats,
      price,
      organizerId
    ]
  );
  return result;
};
var getAllEventsFromDB = async () => {
  const result = await pool.query(`
            SELECT * FROM events; 
            `);
  return result;
};
var getSingleEventFromDB = async (id) => {
  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    id
  ]);
  if (eventResult.rows.length === 0) {
    return null;
  }
  const event = eventResult.rows[0];
  console.log(event);
  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id]
  );
  const organizer = organizerResult.rows[0];
  const eventWithOrganizer = {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    location: event.location,
    total_seats: event.total_seats,
    available_seats: event.available_seats,
    price: event.price,
    organizer_id: event.organizer_id,
    organizer,
    created_at: event.created_at,
    updated_at: event.updated_at
  };
  console.log(eventWithOrganizer);
  return [eventWithOrganizer];
};
var updateEventFromDB = async (payload, id, organizerId) => {
  const updateData = { ...payload };
  const eventResult = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [id]
  );
  if (eventResult.rows.length === 0) {
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404
    });
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw Object.assign(new Error("You are not the owner of this event"), {
      statusCode: 403
    });
  }
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const fields = Object.keys(updateData);
  if (fields.length === 0) {
    throw Object.assign(new Error("Request body cannot be empty"), {
      statusCode: 400
    });
  }
  const invalidFields = fields.filter(
    (field) => !allowedFields.includes(field)
  );
  if (invalidFields.length > 0) {
    throw Object.assign(new Error("Invalid update fields"), {
      statusCode: 400
    });
  }
  if (updateData.total_seats !== void 0) {
    if (!Number.isInteger(updateData.total_seats) || updateData.total_seats <= 0) {
      throw Object.assign(new Error("Invalid total_seats value"), {
        statusCode: 400
      });
    }
    const bookingResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    const sold = Number(bookingResult.rows[0].sold);
    if (updateData.total_seats < sold) {
      throw Object.assign(
        new Error(
          `Total seats cannot be less than ${sold} confirmed tickets sold`
        ),
        { statusCode: 400 }
      );
    }
    updateData.available_seats = updateData.total_seats - sold;
  }
  if (updateData.date !== void 0) {
    updateData.date = dateModifier_default(updateData.date);
  }
  const updateFields = Object.keys(updateData);
  const setClause = updateFields.map((field, index) => `${field} = $${index + 1}`).join(", ");
  const values = Object.values(updateData);
  const result = await pool.query(
    `UPDATE events
     SET ${setClause}, updated_at = NOW()
     WHERE id = $${values.length + 1}
     RETURNING *`,
    [...values, id]
  );
  return result;
};
var deleteUserFromDB = async (id, organizerId) => {
  const eventResult = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [id]
  );
  if (eventResult.rows.length === 0) {
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404
    });
  }
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw Object.assign(new Error("You are not the owner of this event"), {
      statusCode: 403
    });
  }
  const bookingResult = await pool.query(
    `SELECT id FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'
     LIMIT 1`,
    [id]
  );
  if (bookingResult.rows.length > 0) {
    throw Object.assign(
      new Error("Cannot delete event because it has confirmed bookings"),
      { statusCode: 400 }
    );
  }
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [id]
  );
  return result;
};
var eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteUserFromDB
};

// src/modules/events/events.controller.ts
var createEvent = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await eventService.createEventIntoDB(
      req.body,
      req.user.id
    );
    res.status(201).json({
      success: true,
      message: "Events created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(501).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventService.getAllEventsFromDB();
    res.status(200).json({
      success: true,
      message: "Events retrived successfully",
      data: result.rows
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.getSingleEventFromDB(id);
    if (result?.length === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event retrived successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access"
      });
    }
    const organizerId = Number(req.user.id);
    const result = await eventService.updateEventFromDB(
      req.body,
      id,
      organizerId
    );
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Something went wrong"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventService.deleteUserFromDB(id, Number(req.user?.id));
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: true,
        message: "Event not found"
      });
    }
    res.status(202).json({
      success: true,
      message: "Event DELETED successfully"
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/events/events.route.ts
var router2 = Router2();
router2.post("/", auth_default(USER_ROLES.organizer), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvent);
router2.patch("/:id", auth_default(USER_ROLES.organizer), eventController.updateEvent);
router2.delete("/:id", auth_default(USER_ROLES.organizer), eventController.deleteEvent);
var eventRouter = router2;

// src/modules/bookings/bookings.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/bookings.service.ts
var makeBookingIntoDB = async (payLoad, requisterId) => {
  const { event_id, tickets_booked } = payLoad;
  const findEvent = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id]
  );
  if (findEvent.rows.length === 0) {
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404
    });
  }
  if (Number(findEvent.rows[0].organizer_id) === Number(requisterId)) {
    throw Object.assign(new Error("Organizers cannot book their own events"), {
      statusCode: 403
    });
  }
  if (findEvent.rows[0].date < /* @__PURE__ */ new Date()) {
    throw Object.assign(new Error("Event date has already passed"), {
      statusCode: 400
    });
  }
  if (findEvent.rows[0].available_seats < Number(tickets_booked)) {
    throw Object.assign(new Error("Sold Out / Insufficient seat"), {
      statusCode: 400
    });
  }
  const totalPrice = Number(findEvent.rows[0].price) * Number(tickets_booked);
  const updateSeats = await pool.query(
    `UPDATE events
   SET available_seats = available_seats - $1
   WHERE id = $2 AND available_seats >= $1
   RETURNING *`,
    [tickets_booked, event_id]
  );
  const result = await pool.query(
    `INSERT INTO bookings
   (event_id, attendee_id, tickets_booked, total_price)
   VALUES ($1, $2, $3, $4)
   RETURNING *`,
    [event_id, requisterId, tickets_booked, totalPrice]
  );
  return result;
};
var getBookingsByUserFromDB = async (requisterId) => {
  const result = await pool.query(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title,
       e.date,
       e.location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [requisterId]
  );
  const sortedResult = result.rows.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.title,
      date: booking.date,
      location: booking.location
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at
  }));
  return sortedResult;
};
var cancelBookingFromDB = async (id, requesterId) => {
  if (!/^\d+$/.test(id) || Number(id) <= 0 || Number(id) > 2147483647) {
    throw Object.assign(new Error("Invalid booking ID"), { statusCode: 400 });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT b.*, (e.date < CURRENT_DATE) AS has_passed
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [id]
    );
    if (bookingResult.rowCount === 0) {
      throw Object.assign(new Error("Not found"), { statusCode: 404 });
    }
    const booking = bookingResult.rows[0];
    if (Number(booking.attendee_id) !== Number(requesterId)) {
      throw Object.assign(
        new Error("You are not authorized to cancel this booking"),
        { statusCode: 403 }
      );
    }
    if (booking.status === "cancelled") {
      throw Object.assign(
        new Error("Conflict"),
        { statusCode: 409 }
      );
    }
    if (booking.has_passed) {
      throw Object.assign(
        new Error("a booking cannot be cancel after the event has started"),
        { statusCode: 400 }
      );
    }
    const updated = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return updated;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingsService = {
  makeBookingIntoDB,
  getBookingsByUserFromDB,
  cancelBookingFromDB
};

// src/modules/bookings/bookings.controller.ts
var makeBooking = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await bookingsService.makeBookingIntoDB(
      req.body,
      req.user.id
    );
    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error in booking controller"
    });
  }
};
var getBookingsByUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const result = await bookingsService.getBookingsByUserFromDB(
      Number(req.user.id)
    );
    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Internal server error"
    });
  }
};
var cancelBooking = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }
    const { id } = req.params;
    const result = await bookingsService.cancelBookingFromDB(
      id,
      Number(req.user.id)
    );
    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};
var bookingsController = {
  makeBooking,
  getBookingsByUser,
  cancelBooking
};

// src/modules/bookings/bookings.route.ts
var router3 = Router3();
router3.post("/", auth_default(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.makeBooking);
router3.get("/", auth_default(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.getBookingsByUser);
router3.patch("/:id/cancel", auth_default(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.cancelBooking);
var bookingsRouter = router3;

// src/app.ts
var app = express();
var corsOptions = {
  origin: ["http://localhost:3000"],
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingsRouter);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "this is express server running from root route",
    author: "Md Maruf Islam"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var PORT = env_default.port;
var main = async () => {
  try {
    await initDB();
    app_default.listen(PORT, () => {
      console.log(`Example app listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};
main();
//# sourceMappingURL=server.js.map