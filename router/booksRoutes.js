import express from "express";
import {
  isAuthenticated,
  authorizedRoles,
} from "../middlewares/authMiddleware.js";
import {
  addBook,
  findByIsbn,
  getAllBooks,
  updateBook,
  getInchargeBooks,
  setInchargeBookPrice
} from "../controllers/booksController.js";
import { uploadBookCover } from "../middlewares/upload.js";

const router = express.Router();

router.get("/by-isbn/:isbn", isAuthenticated, findByIsbn);

router.get(
  "/all",
  isAuthenticated,
  authorizedRoles("TEMPLE_ADMIN"),
  getAllBooks
);

router.post(
  "/add",
  isAuthenticated,
  authorizedRoles("TEMPLE_ADMIN"),
  uploadBookCover.single("cover_image"),
  addBook
);

router.put(
  "/update/:id",
  isAuthenticated,
  authorizedRoles("TEMPLE_ADMIN", "SUPER_ADMIN"),
  uploadBookCover.single("cover_image"),
  updateBook
);

// Get books with price for incharge
router.get("/incharge-books/:incharge_id", isAuthenticated, getInchargeBooks);

// Add/update price
router.post("/incharge-books/set-price", isAuthenticated, setInchargeBookPrice);

export default router;
