import express from "express";
import { isAuthenticated } from "../middlewares/authMiddleware.js";
import { createDistribution } from "../controllers/distributionsController.js";

const router = express.Router();

router.post("/", isAuthenticated, createDistribution);

export default router;
