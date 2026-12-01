import { Router } from "express";
import auth from "../../middleware/auth";
import { USER_ROLES } from '../../types/userTypes';
import { bookingsController } from "./bookings.controller";

const router = Router();

router.post('/', auth(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.makeBooking);
router.get('/', auth(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.getBookingsByUser);
router.patch('/:id/cancel', auth(USER_ROLES.organizer, USER_ROLES.attendee), bookingsController.cancelBooking);


export const bookingsRouter = router;