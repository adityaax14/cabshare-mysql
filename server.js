import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes  from "./routes/auth.route.js";
import userRoutes  from "./routes/User.route.js";
import ridesRoutes from "./routes/ride.route.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

app.use("/auth",  authRoutes);
app.use("/user",  userRoutes);
app.use("/rides", ridesRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));