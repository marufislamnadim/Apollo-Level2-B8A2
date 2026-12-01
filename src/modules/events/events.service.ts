import { pool } from "../../config/db";
import modifiedDate from "../../types/dateModifier";
import type {
  InputPayload,
  UpdateEventData,
  UpdatePayload,
} from "./events.interface";

const createEventIntoDB = async (
  payLoad: InputPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payLoad;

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
      organizerId,
    ],
  );

  return result;
};

const getAllEventsFromDB = async () => {
  const result = await pool.query(`
            SELECT * FROM events; 
            `);
  return result;
};

const getSingleEventFromDB = async (id: string) => {
  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    id,
  ]);

  if (eventResult.rows.length === 0) {
    return null;
  }

  const event = eventResult.rows[0];
  console.log(event);

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id],
  );

  const organizer = organizerResult.rows[0];
  //   console.log(organizer)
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
    organizer: organizer,
    created_at: event.created_at,
    updated_at: event.updated_at,
  };
  console.log(eventWithOrganizer);

  return [eventWithOrganizer];
};

const updateEventFromDB = async (
  payload: UpdatePayload,
  id: string,
  organizerId: number,
) => {
  // Step 1: Create a copy of the payload
  const updateData: UpdateEventData = { ...payload };

  // Step 2: Check whether the event exists
  const eventResult = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [id],
  );

  if (eventResult.rows.length === 0) {
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404,
    });
  }

  // Step 3: Check event ownership
  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw Object.assign(new Error("You are not the owner of this event"), {
      statusCode: 403,
    });
  }

  // Step 4: Validate request body
  const allowedFields: (keyof UpdatePayload)[] = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const fields = Object.keys(updateData);

  if (fields.length === 0) {
    throw Object.assign(new Error("Request body cannot be empty"), {
      statusCode: 400,
    });
  }

  const invalidFields = fields.filter(
    (field) => !allowedFields.includes(field as keyof UpdatePayload),
  );

  if (invalidFields.length > 0) {
    throw Object.assign(new Error("Invalid update fields"), {
      statusCode: 400,
    });
  }

  // Step 5: Handle seat adjustment
  if (updateData.total_seats !== undefined) {
    if (
      !Number.isInteger(updateData.total_seats) ||
      updateData.total_seats <= 0
    ) {
      throw Object.assign(new Error("Invalid total_seats value"), {
        statusCode: 400,
      });
    }

    const bookingResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    );

    const sold = Number(bookingResult.rows[0].sold);

    if (updateData.total_seats < sold) {
      throw Object.assign(
        new Error(
          `Total seats cannot be less than ${sold} confirmed tickets sold`,
        ),
        { statusCode: 400 },
      );
    }

    updateData.available_seats = updateData.total_seats - sold;
  }
  if (updateData.date !== undefined) {
    updateData.date = modifiedDate(updateData.date);
  }
  // Step 6: Build dynamic UPDATE query
  const updateFields = Object.keys(updateData);

  const setClause = updateFields
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  const values = Object.values(updateData);

  const result = await pool.query(
    `UPDATE events
     SET ${setClause}, updated_at = NOW()
     WHERE id = $${values.length + 1}
     RETURNING *`,
    [...values, id],
  );

  return result;
};

const deleteUserFromDB = async (id: string, organizerId: number) => {
  const eventResult = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [id],
  );

  if (eventResult.rows.length === 0) {
    throw Object.assign(new Error("Event not found"), {
      statusCode: 404,
    });
  }

  if (Number(eventResult.rows[0].organizer_id) !== Number(organizerId)) {
    throw Object.assign(new Error("You are not the owner of this event"), {
      statusCode: 403,
    });
  }

  const bookingResult = await pool.query(
    `SELECT id FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'
     LIMIT 1`,
    [id],
  );

  if (bookingResult.rows.length > 0) {
    throw Object.assign(
      new Error("Cannot delete event because it has confirmed bookings"),
      { statusCode: 400 },
    );
  }

  const result = await pool.query(
    `DELETE FROM events WHERE id = $1 RETURNING *`,
    [id],
  );

  return result;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteUserFromDB,
};
