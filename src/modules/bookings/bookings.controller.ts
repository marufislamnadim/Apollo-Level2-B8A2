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


// const getBookingsByUser = async (req: Request, res: Response) => {
//     try {
//         // const id= req.params.id;
//         const {id}= req.params;
//         const result = await eventService.getSingleEventFromDB(id as string);
//         // console.log(result)

//         if(result?.length ===0){
//             res.status(404).json({
//             success:false,
//             message:"Event not found",
//          })
//         }

//         res.status(200).json({
//         success:true,
//         message:"Event retrived successfully",
//         data: result,
//   });
//     } catch (error:any) {
//         res.status(500).json({
//         success:false,
//         message:error?.message,
//         error: error,
//         });
//     }
// }

// const cancelBooking =  async (req:Request, res: Response)=>{
//     try {
//         const {id}= req.params;
//         const result = await eventService.deleteUserFromDB(id as string, Number(req.user?.id));
//         if(result.rowCount ===0){
//             return  res.status(404).json({
//             success:true,
//             message:"Event not found",
//          })
//         }

//         res.status(202).json({
//             success:true,
//             message:"Event DELETED successfully",
//         })

//     } catch (error:any) {
//         const statusCode = error.statusCode || 500;
//         res.status(statusCode).json({
//         success:false,
//         message:error?.message ,
//         error: error,
//         });
//     }
// }

export const bookingsController = {
  makeBooking,
  //   getBookingsByUser,
  //   cancelBooking,
};
