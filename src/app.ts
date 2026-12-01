import express, { type Application, type Express, type Request, type Response } from 'express';

const app: Application = express();

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "this is express server running from root route",
    author: "Md Maruf Islam",
  });
});

export default app;