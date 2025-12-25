import database from "../database/db.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";

/* ==================================================
   GET PENDING VERIFICATIONS
================================================== */
export const pendingVerifications = catchAsyncErrors(async (req, res) => {
  const incharge_id = req.user.id;

  /* 🔹 Pending Donations (users table) */
  const donations = await database.query(
    `
    SELECT
      u.id AS user_id,
      u.name AS distributor_name,
      u.today_donation AS amount
    FROM users u
    WHERE u.parent_incharge_id = $1
      AND u.today_donation > 0
      AND u.is_verified = false
    ORDER BY u.created_at DESC
    `,
    [incharge_id]
  );

  /* 🔹 Pending Distributions */
  const distributions = await database.query(
    `
    SELECT
      d.id AS distribution_id,
      u.id AS distributor_id,
      u.name AS distributor_name,
      d.total_amount,
      d.date
    FROM distributions d
    JOIN users u ON u.id = d.distributor_id
    WHERE u.parent_incharge_id = $1
      AND d.verified = false
    ORDER BY d.created_at DESC
    `,
    [incharge_id]
  );

  res.json({
    success: true,
    donations: donations.rows,
    distributions: distributions.rows,
  });
});

/* ==================================================
   VERIFY DONATION
================================================== */
export const verifyDonation = catchAsyncErrors(async (req, res) => {
  const { id: user_id } = req.params;
  const incharge_id = req.user.id;

  const result = await database.query(
    `
    UPDATE users
    SET
      donation_balance = donation_balance + today_donation,
      today_donation = 0,
      is_verified = true
    WHERE id = $1
      AND parent_incharge_id = $2
      AND today_donation > 0
      AND is_verified = false
    RETURNING id, name, donation_balance
    `,
    [user_id, incharge_id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: "Donation not found or already verified",
    });
  }

  res.json({
    success: true,
    message: "Donation verified successfully",
    user: result.rows[0],
  });
});

/* ==================================================
   VERIFY DISTRIBUTION
================================================== */
export const verifyDistribution = catchAsyncErrors(async (req, res) => {
  const { id } = req.params;

  await database.query(
    `UPDATE distributions SET verified = true WHERE id = $1`,
    [id]
  );

  res.json({
    success: true,
    message: "Distribution verified successfully",
  });
});

/* ==================================================
   DELETE DISTRIBUTION (only pending)
================================================== */
export const deleteDistribution = catchAsyncErrors(async (req, res) => {
  const { id } = req.params;
  const incharge_id = req.user.id;

  const result = await database.query(
    `
    DELETE FROM distributions
    WHERE id = $1
      AND verified = false
      AND distributor_id IN (
        SELECT id FROM users WHERE parent_incharge_id = $2
      )
    RETURNING id
    `,
    [id, incharge_id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({
      success: false,
      message: "Distribution not found or already verified",
    });
  }

  res.json({
    success: true,
    message: "Distribution deleted successfully",
  });
});
