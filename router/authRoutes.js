import express from "express";
import {
  register,
  login,
  getMe,
  logout,
  updateMe,
} from "../controllers/authController.js";

import { isAuthenticated } from "../middlewares/authMiddleware.js";
import { uploadBankQR } from "../middlewares/upload.js";

const router = express.Router();

router.post("/register", uploadBankQR.single("bank_qr"), register);
router.post("/login", login);

router.get("/me", isAuthenticated, getMe);
router.put(
  "/me",
  isAuthenticated,
  uploadBankQR.single("bank_qr"),
  updateMe
);

router.get("/logout", isAuthenticated, logout);

export default router;
