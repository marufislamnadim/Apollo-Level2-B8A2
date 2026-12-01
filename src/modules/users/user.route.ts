import { Router } from "express";
import { userController } from "./user.controller";
import auth from "../../middleware/auth";
import { USER_ROLES } from "../../types/userTypes";


const router = Router();


// POST or create user
// '/api/v1/users'
router.post('/', userController.createUser);
// GET all user
router.get('/', auth(USER_ROLES.attendee, USER_ROLES.organizer), userController.getAllUsers);
router.get('/:id', userController.getUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser)

export const userRouter = router;