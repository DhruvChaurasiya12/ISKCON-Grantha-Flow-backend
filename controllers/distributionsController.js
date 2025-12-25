import database from "../database/db.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";

export const createDistribution = catchAsyncErrors(async (req, res, next) => {
  const { book_id, date, quantity, distribution_type, remarks, amount } = req.body;

  const user_id = req.user.id;
  const temple_id = req.user.temple_id;
  const parent_incharge_id = req.user.parent_incharge_id;

  /* ==================================================
     DONATION (no book_id)
  =================================================== */
  if (!book_id) {
    if (!amount || !date) {
      return next(
        new ErrorHandler("amount and date required for donation", 400)
      );
    }

    const donationAmount = Number(amount);

    /* 🔹 INCHARGE → direct balance update */
    if (req.user.role === "INCHARGE") {
      const result = await database.query(
        `
        UPDATE users
        SET
          donation_balance = donation_balance + $1,
          is_verified = true
        WHERE id = $2
        RETURNING id, name, donation_balance, is_verified
        `,
        [donationAmount, user_id]
      );

      return res.json({
        success: true,
        type: "donation",
        user: result.rows[0],
      });
    }

    /* 🔹 DISTRIBUTOR → pending donation */
    const result = await database.query(
      `
      UPDATE users
      SET
        today_donation = today_donation + $1,
        is_verified = false
      WHERE id = $2
      RETURNING id, name, today_donation, is_verified
      `,
      [donationAmount, user_id]
    );

    return res.json({
      success: true,
      type: "donation",
      user: result.rows[0],
    });
  }

  /* ==================================================
     DISTRIBUTION (with book)
  =================================================== */
  if (!date || !quantity) {
    return next(
      new ErrorHandler("book_id, date, quantity required", 400)
    );
  }

  const total_amount = Number(amount) || 0;

  const pointResult = await database.query(
    `
    SELECT book_points
    FROM books
    WHERE id = $1
    LIMIT 1
    `,
    [book_id]
  );

  const book_points = pointResult.rows[0]?.book_points || 0;
  const total_book_points = Number(book_points) * Number(quantity);

  // ✅ AUTO VERIFY IF INCHARGE
  const isVerified = req.user.role === "INCHARGE";

  const dist = await database.query(
    `
    INSERT INTO distributions (
      book_id, distributor_id, temple_id, parent_incharge_id,
      date, quantity, distribution_type,
      total_amount, total_book_points,
      verified, remarks
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *
    `,
    [
      book_id,
      user_id,
      temple_id,
      parent_incharge_id,
      date,
      quantity,
      distribution_type || "DISTRIBUTION",
      total_amount,
      total_book_points,
      isVerified,        // ✅ AUTO VERIFIED FOR INCHARGE
      remarks || null,
    ]
  );

  res.json({
    success: true,
    type: "distribution",
    distribution: dist.rows[0],
  });
});
