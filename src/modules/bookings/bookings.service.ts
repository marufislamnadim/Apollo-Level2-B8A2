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


// const getBookingsByUserFromDB = async (id: string) => {
//   const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1`, [
//     id,
//   ]);

//   if (eventResult.rows.length === 0) {
//     return null;
//   }

//   const event = eventResult.rows[0];
//   console.log(event);

//   const organizerResult = await pool.query(
//     `SELECT id, name, email FROM users WHERE id = $1`,
//     [event.organizer_id],
//   );

//   const organizer = organizerResult.rows[0];
//   //   console.log(organizer)
//   const eventWithOrganizer = {
//     id: event.id,
//     title: event.title,
//     description: event.description,
//     category: event.category,
//     date: event.date,
//     location: event.location,
//     total_seats: event.total_seats,
//     available_seats: event.available_seats,
//     price: event.price,
//     organizer_id: event.organizer_id,
//     organizer: organizer,
//     created_at: event.created_at,
//     updated_at: event.updated_at,
//   };
//   console.log(eventWithOrganizer);

//   return [eventWithOrganizer];
// };


// const cancelBookingFromDB = async (id: string, organizerId: number) => {

//   const eventResult = await pool.query(
//     `SELECT id, organizer_id FROM events WHERE id = $1`,
//     [id],
//   );

//   if (eventResult.rows.length === 0) {
//     throw Object.assign(new Error("Event not found"), {
//       statusCode: 404,
//     });
//   }


//   if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
//     throw Object.assign(new Error("You are not the owner of this event"), {
//       statusCode: 403,
//     });
//   }

 
//   const bookingResult = await pool.query(
//     `SELECT id FROM bookings
//      WHERE event_id = $1 AND status = 'confirmed'
//      LIMIT 1`,
//     [id],
//   );

//   if (bookingResult.rows.length > 0) {
//     throw Object.assign(
//       new Error("Cannot delete event because it has confirmed bookings"),
//       { statusCode: 400 },
//     );
//   }


//   const result = await pool.query(
//     `DELETE FROM events WHERE id = $1 RETURNING *`,
//     [id],
//   );

//   return result;
// };

export const bookingsService = {
    makeBookingIntoDB,
//   getBookingsByUserFromDB,
//   cancelBookingFromDB
};
