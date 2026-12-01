import { Router } from "express";

import auth from "../../middleware/auth";
import { USER_ROLES } from "../../types/userTypes";
import { eventController } from "./events.controller";


const router = Router();


// POST or create user
// '/api/v1/users'
router.post('/', auth(USER_ROLES.organizer), eventController.createEvent);
router.get('/', eventController.getAllEvents); 
router.get('/:id', eventController.getSingleEvent);
router.patch('/:id', auth(USER_ROLES.organizer), eventController.updateEvent);
// GET all user
// router.delete('/:id', eventController.deleteUser)

export const eventRouter = router;