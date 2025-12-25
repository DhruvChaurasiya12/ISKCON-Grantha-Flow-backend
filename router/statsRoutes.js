import express from "express";
import {
  isAuthenticated,
  authorizedRoles,
} from "../middlewares/authMiddleware.js";

import {
  // summary
  myStats,
  inchargeStats,

  // charts - MY
  myDailyBookPoints,

  // charts - AGGREGATED
  aggregatedDailyBookPoints,
  aggregatedMonthlyStats,
  aggregatedTopBooks,

  // others
  ranking,
  inchargeIndividualToday,
  inchargeIndividualMonth,
  submitInchargeDonation,
  templeIncharges,
  categoryWiseDistribution,
  templeStats,
} from "../controllers/statsController.js";

const router = express.Router();

/* ============================
   MY STATS
============================ */
router.get("/my", isAuthenticated, myStats);

router.get(
  "/my/daily-book-points",
  isAuthenticated,
  authorizedRoles("DISTRIBUTOR", "INCHARGE"),
  myDailyBookPoints
);

/* ============================
   AGGREGATED SUMMARY
============================ */
router.get(
  "/aggregated",
  isAuthenticated,
  authorizedRoles("INCHARGE", "TEMPLE_ADMIN", "SUPER_ADMIN"),
  (req, res, next) => {
    if (req.user.role === "INCHARGE") {
      return inchargeStats(req, res, next);
    }

    if (req.user.role === "TEMPLE_ADMIN") {
      return templeStats(req, res, next); // ✅ CORRECT
    }
  }
);


/* ============================
   AGGREGATED CHARTS (FIX)
============================ */
router.get(
  "/aggregated/daily-book-points",
  isAuthenticated,
  aggregatedDailyBookPoints
);

router.get(
  "/aggregated/monthly",
  isAuthenticated,
  aggregatedMonthlyStats
);

router.get(
  "/aggregated/top-books",
  isAuthenticated,
  aggregatedTopBooks
);

/* ============================
   TABLES
============================ */
router.get(
  "/incharge/individual/today",
  isAuthenticated,
  authorizedRoles("INCHARGE", "TEMPLE_ADMIN"),
  inchargeIndividualToday
);

router.get(
  "/incharge/individual/month",
  isAuthenticated,
  authorizedRoles("INCHARGE", "TEMPLE_ADMIN"),
  inchargeIndividualMonth
);

router.post(
  "/incharge/submit-donation",
  isAuthenticated,
  authorizedRoles("INCHARGE"),
  submitInchargeDonation
);

/* ============================
   OTHER
============================ */

router.get("/ranking", isAuthenticated, ranking);

// router.get(
//   "/temple",
//   isAuthenticated,
//   authorizedRoles("TEMPLE_ADMIN"),
//   templeStats
// );

router.get(
  "/temple/incharges",
  isAuthenticated,
  authorizedRoles("TEMPLE_ADMIN"),
  templeIncharges
);

router.get(
  "/category-wise",
  isAuthenticated,
  authorizedRoles("TEMPLE_ADMIN", "INCHARGE"),
  categoryWiseDistribution
);

export default router;
