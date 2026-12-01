import { pool } from "../../config/db";
import type { bookingPayload } from "./bookings.interface";

const makeBookingIntoDB = async (
  payLoad: bookingPayload,
  requisterId: number,
) => {
  const { event_id, tickets_booked} = payLoad;
  const findEvent = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id],
  );
  if(findEvent.rows.length === 0){
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404,
    });
  }
if (Number(findEvent.rows[0].organizer_id) === Number(requisterId)) {
  throw Object.assign(new Error("Organizers cannot book their own events"), {
    statusCode: 403,
  });
}

 if (findEvent.rows[0].date < new Date()) {
  throw Object.assign(new Error("Event date has already passed"), {
    statusCode: 400,
  });
}

  if(findEvent.rows[0].available_seats < Number(tickets_booked)){
    throw Object.assign(new Error("Sold Out / Insufficient seat"), {
      statusCode: 400,
    });
  }
  const totalPrice = Number(findEvent.rows[0].price) * Number(tickets_booked);
  const updateSeats = await pool.query(
  `UPDATE events
   SET available_seats = available_seats - $1
   WHERE id = $2 AND available_seats >= $1
   RETURNING *`,
  [tickets_booked, event_id],
);    

const result = await pool.query(
  `INSERT INTO bookings
   (event_id, attendee_id, tickets_booked, total_price)
   VALUES ($1, $2, $3, $4)
   RETURNING *`,
  [event_id, requisterId, tickets_booked, totalPrice],
);

  return result;
};


const getBookingsByUserFromDB = async (requisterId: number) => {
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
    [requisterId],
  );

  // Structure the response with nested event object
  const sortedResult = result.rows.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.title,
      date: booking.date,
      location: booking.location,
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at,
  }));

  return sortedResult;
};


const cancelBookingFromDB = async (id: string, requesterId: number) => {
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

export const bookingsService = {
    makeBookingIntoDB,
  getBookingsByUserFromDB,
  cancelBookingFromDB
};
