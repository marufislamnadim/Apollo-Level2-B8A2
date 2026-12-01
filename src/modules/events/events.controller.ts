import type { Request, Response } from "express";
import { eventService } from "./events.service";

const createEvent = async (req: Request, res: Response) => {
  //   console.log(req.body)
  try {
    if (!req.user) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized",
  });
}
    const result = await eventService.createEventIntoDB(
      req.body,
      req.user.id,
    );

    // console.log(result)

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(501).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getAllEventsFromDB()
        res.status(200).json({
        success:true,
        message:"Events retrived successfully",
        data: result.rows,
  });
    } catch (error:any) {
        res.status(400).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

const getSingleEvent = async (req: Request, res: Response) => {
    try {
        // const id= req.params.id;
        const {id}= req.params;
        const result = await eventService.getSingleEventFromDB(id as string);
        // console.log(result)

        if(result?.length ===0){
            res.status(404).json({
            success:false,
            message:"Event not found",
         })
        }

        res.status(200).json({
        success:true,
        message:"Event retrived successfully",
        data: result,
  });
    } catch (error:any) {
        res.status(500).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

// const updateUser =  async (req:Request, res: Response)=>{
//     try {
//         const {id}= req.params;
//         const result = await userService.updateUserFromDB(req.body, id as string)

//         if(result.rowCount ===0){
//             res.status(404).json({
//             success:true,
//             message:"User not found",
//          })
//         }

//         res.status(202).json({
//             success:true,
//             message:"User updated successfully",
//             data: result.rows[0],
//         })

//     } catch (error:any) {
//         res.status(503).json({
//         success:false,
//         message:error?.message,
//         error: error,
//         });
//     }
// }

// const deleteUser =  async (req:Request, res: Response)=>{
//     try {
//         const {id}= req.params;
//         const result = await userService.deleteUserFromDB(id as string);
//         if(result.rowCount ===0){
//             res.status(404).json({
//             success:true,
//             message:"User not found",
//          })
//         }

//         res.status(202).json({
//             success:true,
//             message:"User DELETED successfully",
//         })

//     } catch (error:any) {
//         res.status(503).json({
//         success:false,
//         message:error?.message,
//         error: error,
//         });
//     }
// }

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  // updateUser,
  // deleteUser
};
