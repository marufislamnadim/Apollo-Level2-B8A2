import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";


const registerUser = async (req: Request, res: Response) => {
  try {

    const result = await authService.registerUserInDB(req.body);
    sendResponse(res, {
      statusCode:200,
      success: true,
      message: "User registration successfull",
      data: result,
    })
    } catch (error:any) {
        res.status(501).json({
        success:false,
        message:error?.message,
        error: error,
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

  } catch (error: any) {
    sendResponse(res, {
      statusCode:501,
      success: false,
      message: error?.message,
      error: error,
    })
  }
};



export const authController = {
  registerUser,
  loginUser,
};
