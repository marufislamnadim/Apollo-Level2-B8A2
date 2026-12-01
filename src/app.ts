import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { authRouter } from './modules/auth/auth.route';
import { userRouter } from './modules/users/user.route';
import globalErrorHandler from './middleware/globalErrorHandler';
const app: Application = express();
const corsOptions = {
  origin: ['http://localhost:3000'],
  optionsSuccessStatus: 200 
}
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));


app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);


app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "this is express server running from root route",
    author: "Md Maruf Islam",
  });
});

app.use(globalErrorHandler);
export default app;