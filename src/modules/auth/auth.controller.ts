import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";


const registerUser = async (req: Request, res: Response) => {
  try {

    const result = await authService.registerUserInDB(req.body);
    sendResponse(res, {
      statusCode:201,
      success: true,
      message: "User registration successfull",
      data: result,
    })
    } catch (error:any) {
        const statusCode = error.statusCode || 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Validation failure",
      error: error.message,
    });
    }
};


const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.logInUserInDB(req.body);
    sendResponse(res, {
      statusCode:200,
      success: true,
      message: "Log In successfull",
      data: result,
    })

  } catch (error:any) {
        const statusCode = error.statusCode || 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Validation failure",
      error: error.message,
    });
    }
};



export const authController = {
  registerUser,
  loginUser,
};
