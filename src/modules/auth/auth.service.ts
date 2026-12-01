import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../../config/env";
import type { loginPayload, signupPayload } from "./auth.interface";

const registerUserInDB = async (payload: signupPayload) => {
  const { name, email, password, role } = payload;
  const hashPassword = await bcrypt.hash(password, 8);
  const result = await pool.query(
    `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING id, name, role, created_at;
        `,
    [name, email, hashPassword, role],
  );
  return result;
};

const logInUserInDB = async (payload: loginPayload) => {
  // 1- check if user exist
  // 2- check if password matched
  // 3- check the user status
  // 4- then genarate token

  const { email, password } = payload;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email],
  );
  if (user.rowCount === 0) {
    throw new Error("invalid credential");
  }
  const passwordMatch = await bcrypt.compare(password, user.rows[0].password);
  if (!passwordMatch) {
    throw new Error("Incorrect ID or Password");
  }
  if (!user.rows[0].is_active) {
    throw new Error("User Blocked");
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
  return { accessToken, user: user.rows[0] };
};

export const authService = {
  logInUserInDB,
  registerUserInDB,
};
