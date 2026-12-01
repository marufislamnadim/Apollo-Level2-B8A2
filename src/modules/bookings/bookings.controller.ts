import type { Request, Response } from "express";
import { bookingsService } from "./bookings.service";


const makeBooking = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const result = await bookingsService.makeBookingIntoDB(
      req.body,
      req.user.id,
    );

    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0],
    });

  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error in booking controller",
    });
  }
};

const getBookingsByUser = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const result = await bookingsService.getBookingsByUserFromDB(
      Number(req.user.id)
    );

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Internal server error",
    });
  }
};


const cancelBooking = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { id } = req.params;

    const result = await bookingsService.cancelBookingFromDB(
      id as string,
      Number(req.user.id)
    );

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0],
    });

  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};


export const bookingsController = {
  makeBooking,
  getBookingsByUser,
  cancelBooking,
};
