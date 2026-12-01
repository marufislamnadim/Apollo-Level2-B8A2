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
      message: "Events created successfully",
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


const updateEvent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!req.user) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized access",
  });
}
    const organizerId = Number(req.user.id);

    const result = await eventService.updateEventFromDB(
      req.body,
      id as string,
      organizerId
    );

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.rows[0] ,
    });

  } catch (error: any) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  }
};


const deleteEvent =  async (req:Request, res: Response)=>{
    try {
        const {id}= req.params;
        const result = await eventService.deleteUserFromDB(id as string, Number(req.user?.id));
        if(result.rowCount ===0){
            return  res.status(404).json({
            success:true,
            message:"Event not found",
         })
        }

        res.status(202).json({
            success:true,
            message:"Event DELETED successfully",
        })

    } catch (error:any) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({
        success:false,
        message:error?.message ,
        error: error,
        });
    }
}

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};
