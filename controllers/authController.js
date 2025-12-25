import bcrypt from "bcrypt";
import database from "../database/db.js";
import { sendToken } from "../utils/jwtToken.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";

// Only INCHARGE and DISTRIBUTOR allowed through frontend
const ALLOWED_FRONTEND_ROLES = ["INCHARGE", "DISTRIBUTOR"];

/* ===========================
   REGISTER
=========================== */
export const register = catchAsyncErrors(async (req, res, next) => {
  let {
    name,
    email,
    password,
    role,
    temple_id,
    parent_incharge_id,
  } = req.body;

  const bankQrFile = req.file;

  if (!name || !email || !password || !role) {
    return next(
      new ErrorHandler("Please provide name, email, password and role.", 400)
    );
  }

  // 🔐 Normalize email
  email = email.toLowerCase();

  // 🔒 Password length validation
  if (password.length < 8 || password.length > 15) {
    return next(
      new ErrorHandler(
        "Password must be between 8 and 15 characters long.",
        400
      )
    );
  }

  if (!ALLOWED_FRONTEND_ROLES.includes(role)) {
    return next(
      new ErrorHandler("Not allowed to create this role from frontend.", 403)
    );
  }

  if (!temple_id) {
    return next(new ErrorHandler("Temple ID is required.", 400));
  }

  // 🔒 Distributor validations
  if (role === "DISTRIBUTOR") {
    if (!parent_incharge_id) {
      return next(
        new ErrorHandler("parent_incharge_id required for distributor.", 400)
      );
    }

    if (!bankQrFile) {
      return next(
        new ErrorHandler("Bank QR code is required for distributor.", 400)
      );
    }
  }

  const found = await database.query(
    "SELECT id FROM users WHERE LOWER(email) = $1",
    [email]
  );

  if (found.rows.length > 0) {
    return next(new ErrorHandler("User already exists.", 400));
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const bankQrPath =
    role === "DISTRIBUTOR"
      ? `/uploads/bank_qr/${bankQrFile.filename}`
      : null;

  const result = await database.query(
    `
    INSERT INTO users
      (name, email, password, role, temple_id, parent_incharge_id, bank_qr)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
    `,
    [
      name,
      email,
      hashedPassword,
      role,
      temple_id,
      role === "DISTRIBUTOR" ? parent_incharge_id : null,
      bankQrPath,
    ]
  );

  sendToken(result.rows[0], 201, "User registered successfully", res);
});

/* ===========================
   LOGIN
=========================== */
export const login = catchAsyncErrors(async (req, res, next) => {
  let { email, password } = req.body;

  if (!email || !password) {
    return next(new ErrorHandler("Please enter email and password.", 400));
  }

  // 🔐 Normalize email
  email = email.toLowerCase();

  const result = await database.query(
    "SELECT * FROM users WHERE LOWER(email) = $1",
    [email]
  );

  if (result.rows.length === 0) {
    return next(new ErrorHandler("Invalid email or password.", 401));
  }

  const user = result.rows[0];

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    return next(new ErrorHandler("Invalid email or password.", 401));
  }

  sendToken(user, 200, "Logged in successfully", res);
});

/* ===========================
   GET ME
=========================== */
export const getMe = catchAsyncErrors(async (req, res) => {
  const result = await database.query(
    `
    SELECT 
      id,
      name,
      email,
      role,
      temple_id,
      parent_incharge_id,
      bank_qr,
      donation_balance
    FROM users 
    WHERE id = $1
    `,
    [req.user.id]
  );

  res.status(200).json({
    success: true,
    user: result.rows[0],
  });
});

/* ===========================
   UPDATE ME
=========================== */
export const updateMe = catchAsyncErrors(async (req, res, next) => {
  const userId = req.user.id;
  let { name, email, password } = req.body;
  const bankQrFile = req.file;

  if (!name || !email) {
    return next(new ErrorHandler("Name and email are required", 400));
  }

  // 🔐 Normalize email
  email = email.toLowerCase();

  let hashedPassword = null;

  if (password) {
    // 🔒 Password length validation
    if (password.length < 8 || password.length > 15) {
      return next(
        new ErrorHandler(
          "Password must be between 8 and 15 characters long.",
          400
        )
      );
    }

    hashedPassword = await bcrypt.hash(password, 10);
  }

  let bankQrPath = null;
  if (bankQrFile) {
    bankQrPath = `/uploads/bank_qr/${bankQrFile.filename}`;
  }

  const updated = await database.query(
    `
    UPDATE users
    SET
      name = $1,
      email = $2,
      password = COALESCE($3, password),
      bank_qr = COALESCE($4, bank_qr)
    WHERE id = $5
    RETURNING 
      id, name, email, role, temple_id, parent_incharge_id, bank_qr
    `,
    [name, email, hashedPassword, bankQrPath, userId]
  );

  res.json({
    success: true,
    user: updated.rows[0],
  });
});

/* ===========================
   LOGOUT
=========================== */
export const logout = catchAsyncErrors(async (req, res) => {
  res
    .status(200)
    .cookie("token", "", {
      expires: new Date(Date.now()),
      httpOnly: true,
      secure: true,         // true only in https
      sameSite: "None",
    })
    .json({
      success: true,
      message: "Logged out successfully.",
    });
});
