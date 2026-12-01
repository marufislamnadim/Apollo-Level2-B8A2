import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import type { Role } from "../types";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 1- check if the token exist
      // 2- verfiy token
      // 3- check if user exist
      // 4- check if user is active
      const token = req.headers.authorization;
      if (!token) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized Access",
        });
      }
      const decode = jwt.verify(
        token as string,
        config.secret_key,
      ) as JwtPayload;

      // console.log("decoded : ",decode)
      const user = await pool.query(
        `
      SELECT * FROM users WHERE email=$1`,
        [decode.email],
      );
      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      if (!user.rows[0].is_active) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized Access",
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden Access",
        });
      }
      req.user = decode;
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default auth;
