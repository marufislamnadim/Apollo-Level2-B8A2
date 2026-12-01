import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import type { Role } from "../types/userTypes";



const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 1- check if the token exist
      // 2- verfiy token
      // 3- check if user exist
      // 4- check if user is active
      // const token = req.headers.authorization;
      // if (!token) {
      //   return res.status(401).json({
      //     success: false,
      //     message: "Invalid / missing token",
      //   });
      // }
      const authHeader = req.headers.authorization;

if (!authHeader) {
  return res.status(401).json({
    success: false,
    message: "Invalid / missing token",
  });
}

const token = authHeader.startsWith("Bearer ")
  ? authHeader.split(" ")[1]
  : authHeader;

      const decode = jwt.verify(
        token as string,
        config.JWT_secret_key,
      ) as JwtPayload;

      console.log("decoded : ",decode)
      const user = await pool.query(
        `
      SELECT * FROM users WHERE id=$1`,
        [decode.id],
      );
      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Organiser not found",
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Caller is not Organizer",
        });
      }
      req.user = user.rows[0];
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
