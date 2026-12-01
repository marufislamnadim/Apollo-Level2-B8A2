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
router.delete('/:id', auth(USER_ROLES.organizer), eventController.deleteEvent)
// GET all user

export const eventRouter = router;