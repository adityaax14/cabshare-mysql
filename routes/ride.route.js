import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
  createRide,
  getRides,
  getMyRides,
  updateFilledSeats,
  cancelRide,
} from "../controllers/rides.controller.js";

const router = express.Router();

router.get("/",            protect, getRides);
router.get("/mine",        protect, getMyRides);
router.post("/",           protect, createRide);
router.patch("/:id/seats", protect, updateFilledSeats);
router.delete("/:id",      protect, cancelRide);

export default router;