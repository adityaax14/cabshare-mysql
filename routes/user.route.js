import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { getMe, updateProfile } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/me",      protect, getMe);
router.put("/update",  protect, updateProfile);

export default router;