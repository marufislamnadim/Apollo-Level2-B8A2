import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router()

// 'api/v1/auth/signup - for user creation or registration'
router.post('/signup', authController.registerUser)

// 'api/v1/auth/login - for user login'
router.post('/login', authController.loginUser)



export const authRouter = router