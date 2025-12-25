import express from "express";
import {
  isAuthenticated,
  authorizedRoles,
} from "../middlewares/authMiddleware.js";
import {
  pendingVerifications,
  verifyDonation,
  verifyDistribution,
  deleteDistribution,
} from "../controllers/verifyController.js";

const router = express.Router();

// only incharge can verify
router.get(
  "/pending",
  isAuthenticated,
  authorizedRoles("INCHARGE"),
  pendingVerifications
);

router.put(
  "/donation/:id",
  isAuthenticated,
  authorizedRoles("INCHARGE"),
  verifyDonation
);

router.put(
  "/distribution/:id",
  isAuthenticated,
  authorizedRoles("INCHARGE"),
  verifyDistribution
);

router.delete(
  "/distribution/:id",
  isAuthenticated,
  authorizedRoles("INCHARGE"),
  deleteDistribution
);

export default router;
