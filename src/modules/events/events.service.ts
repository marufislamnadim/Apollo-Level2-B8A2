import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type { InputPayload } from "./events.interface";



const createEventIntoDB = async (
  payLoad: InputPayload,
  organizerId: number
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payLoad;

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

const getAllEventsFromDB = async ()=>{
    const result = await pool.query(`
            SELECT * FROM events; 
            `);
    return result
}

const getSingleEventFromDB = async (id: string) => {
  const eventResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );

  if (eventResult.rows.length === 0) {
    return null;
  }

  const event = eventResult.rows[0];
  console.log(event)

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id]
  );

  const organizer = organizerResult.rows[0];
//   console.log(organizer)
  const eventWithOrganizer = {
    id:event.id,
    title:event.title,
    description:event.description,
    category:event.category,
    date:event.date,
    location:event.location,
    total_seats:event.total_seats,
    available_seats:event.available_seats,
    price:event.price,
    organizer_id:event.organizer_id,
    organizer: organizer,
    created_at:event.created_at,
    updated_at:event.updated_at
  };
  console.log(eventWithOrganizer)

  return [eventWithOrganizer];
};
// const updateUserFromDB = async (payLoad:PutUser, id:string)=>{
//     const {name, is_active} = payLoad;
//     const result = await pool.query(`
//         UPDATE users
//         SET 
//         name = COALESCE($1, name),
//         is_active = COALESCE($2, is_active),
//         updated_at = NOW()
//         WHERE id = $3 RETURNING *
//         `,[name ?? null, is_active  ?? null, id]);
//         return result;
//     }
    
// const deleteUserFromDB = async (id:string)=>{
//         const result = await pool.query(`
//             DELETE from users
//             WHERE id = $1 
//             `,[id]);
//         return result;
// }

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
//     updateUserFromDB,
//     deleteUserFromDB
// 
}