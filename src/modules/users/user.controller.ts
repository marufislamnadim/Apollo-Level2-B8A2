import type { Request, Response } from "express";
import { userService } from "./user.service";


const createUser = async (req: Request, res: Response) => {
//   console.log(req.body)
    try {
    const result = await userService.createUserIntoDB(req.body)    

    // console.log(result)

    res.status(201).json({
    success:true,
    message:"User created successfully",
    data: result.rows[0],
  });
    } catch (error:any) {
        res.status(501).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

const getAllUsers = async (req: Request, res: Response) => {
    try {
        const result = await userService.getAllUsersFromDB()
        res.status(200).json({
        success:true,
        message:"User retrived successfully",
        data: result.rows,
  });
    } catch (error:any) {
        res.status(500).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

const getUser = async (req: Request, res: Response) => {
    try {
        // const id= req.params.id; 
        const {id}= req.params;
        const result = await userService.getUserFromDB(id as string);
        // console.log(result)

                
        if(result.rowCount ===0){
            res.status(404).json({
            success:true,
            message:"User not found",
         })
        }

        res.status(200).json({
        success:true,
        message:"Single User retrived successfully",
        data: result.rows[0],
  });
    } catch (error:any) {
        res.status(500).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

const updateUser =  async (req:Request, res: Response)=>{
    try {
        const {id}= req.params;
        const result = await userService.updateUserFromDB(req.body, id as string)        
                
        if(result.rowCount ===0){
            res.status(404).json({
            success:true,
            message:"User not found",
         })
        }

        res.status(202).json({
            success:true,
            message:"User updated successfully",
            data: result.rows[0],
        })

    } catch (error:any) {
        res.status(503).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

const deleteUser =  async (req:Request, res: Response)=>{
    try {
        const {id}= req.params;
        const result = await userService.deleteUserFromDB(id as string);
        if(result.rowCount ===0){
            res.status(404).json({
            success:true,
            message:"User not found",
         })
        }

        res.status(202).json({
            success:true,
            message:"User DELETED successfully",
        })

    } catch (error:any) {
        res.status(503).json({
        success:false,
        message:error?.message,
        error: error,
        });
    }
}

export const userController ={
    createUser,
    getAllUsers,
    getUser,
    updateUser,
    deleteUser
}