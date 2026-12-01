import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../../config/env";
import type { loginPayload, signupPayload } from "./auth.interface";

const registerUserInDB = async (payload: signupPayload) => {
  const { name, email, password, role } = payload;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email],
  );

  if (user.rowCount === 1) {
    const error: any = new Error("Email already registered");
    error.statusCode = 409;
    throw error;
  }
  const hashPassword = await bcrypt.hash(password, 8);
  const result = await pool.query(
    `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING id, name, email, role, created_at, updated_at;
        `,
    [name, email, hashPassword, role],
  );
  return result.rows[0];
};

const logInUserInDB = async (payload: loginPayload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email],
  );
  if (user.rowCount === 0) {
    const error: any = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const passwordMatch = await bcrypt.compare(password, user.rows[0].password);
  if (!passwordMatch) {
    const error: any = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.JWT_secret_key, {
    expiresIn: "1d",
  });

  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { accessToken, user: user.rows[0] };
};

export const authService = {
  logInUserInDB,
  registerUserInDB,
};
