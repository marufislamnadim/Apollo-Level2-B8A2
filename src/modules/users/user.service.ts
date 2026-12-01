import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import type { IUser, PutUser } from "./user.interface";



const createUserIntoDB = async (payLoad:IUser)=>{

        const {name, email, password, role} = payLoad;
        const hashPassword = await bcrypt.hash(password, 8);
        const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4, COALESCE($4, 'attendee')) RETURNING id, name, age, role, is_active, created_at;
        `, [name, email, hashPassword, role]);
        delete result.rows[0].password;
        return result
}

const getAllUsersFromDB = async ()=>{
    const result = await pool.query(`
            SELECT * FROM users; 
            `);
    return result
}

const getUserFromDB = async (id:string)=>{
        const result = await pool.query(`
            SELECT * FROM users WHERE id=$1
            `, [id]); 
        delete result.rows[0].password;
        return result;
}
const updateUserFromDB = async (payLoad:PutUser, id:string)=>{
    const {name, is_active} = payLoad;
    const result = await pool.query(`
        UPDATE users
        SET 
        name = COALESCE($1, name),
        is_active = COALESCE($2, is_active),
        updated_at = NOW()
        WHERE id = $3 RETURNING *
        `,[name ?? null, is_active  ?? null, id]);
        return result;
    }
    
const deleteUserFromDB = async (id:string)=>{
        const result = await pool.query(`
            DELETE from users
            WHERE id = $1 
            `,[id]);
        return result;
}

export const userService = {
    createUserIntoDB,
    getAllUsersFromDB,
    getUserFromDB,
    updateUserFromDB,
    deleteUserFromDB
}