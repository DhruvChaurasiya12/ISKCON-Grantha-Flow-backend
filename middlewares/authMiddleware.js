import jwt from "jsonwebtoken";
import { catchAsyncErrors } from "./catchAsyncError.js";
import ErrorHandler from "./errorMiddleware.js";
import database from "../database/db.js";

export const isAuthenticated = catchAsyncErrors(async (req, res, next) => {
  // read token from cookies OR Authorization header
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(new ErrorHandler("Please login to access this resource.", 401));
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const result = await database.query(
    `SELECT id, name, email, role, temple_id, parent_incharge_id
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [decoded.id]
  );

  if (result.rows.length === 0) {
    return next(new ErrorHandler("User no longer exists.", 401));
  }

  req.user = result.rows[0];

  next();
});

export const authorizedRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorHandler(`Access denied for role: ${req.user.role}`, 403)
      );
    }
    next();
  };
};
