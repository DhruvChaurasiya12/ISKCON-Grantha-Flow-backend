import database from "../database/db.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";

export const myStats = catchAsyncErrors(async (req, res) => {
  const user_id = req.user.id;

  const dist = await database.query(
    `
    SELECT
      COALESCE(SUM(quantity),0) AS total_books,
      COALESCE(SUM(total_amount),0) AS total_book_collection,
      COALESCE(SUM(total_book_points),0) AS total_book_points,
      COALESCE(SUM(CASE WHEN distribution_type='FREE' THEN quantity END),0) AS free_books
    FROM distributions
    WHERE verified = true
      AND date = current_date
      AND distributor_id = $1
    `,
    [user_id]
  );

  const b = dist.rows[0];

  res.json({
    success: true,
    stats: {
      total_books: +b.total_books,
      free_books: +b.free_books,
      total_book_points: +b.total_book_points,
      total_book_collection: +b.total_book_collection,
      total_collection: +b.total_book_collection,
    },
  });
});

export const inchargeStats = catchAsyncErrors(async (req, res) => {
  const incharge_id = req.user.id;

  const dist = await database.query(
    `
    SELECT
      COALESCE(SUM(quantity),0) AS total_books,
      COALESCE(SUM(total_amount),0) AS total_book_collection,
      COALESCE(SUM(total_book_points),0) AS total_book_points,
      COALESCE(SUM(CASE WHEN distribution_type='FREE' THEN quantity END),0) AS free_books
    FROM distributions
    WHERE verified=true
      AND date=current_date
      AND (parent_incharge_id=$1 OR distributor_id=$1)
    `,
    [incharge_id]
  );

  const donations = await database.query(
    `
    SELECT COALESCE(SUM(donation_balance),0) AS total_donations
    FROM users
    WHERE parent_incharge_id=$1 OR id=$1
    `,
    [incharge_id]
  );

  const b = dist.rows[0];
  const d = donations.rows[0].total_donations;

  res.json({
    success: true,
    stats: {
      total_books: +b.total_books,
      free_books: +b.free_books,
      total_book_points: +b.total_book_points,
      total_book_collection: +b.total_book_collection,
      total_donations: +d,
      total_collection: +b.total_book_collection + +d,
    },
  });
});

export const templeStats = catchAsyncErrors(async (req, res) => {
  const temple_id = req.user.id; // temple admin id = temple_id

  const { rows } = await database.query(
    `
    SELECT
      COALESCE(SUM(quantity), 0) AS total_books,
      COALESCE(SUM(total_amount), 0) AS total_book_collection,
      COALESCE(SUM(total_book_points), 0) AS total_book_points
    FROM distributions
    WHERE verified = true
      AND temple_id = $1
      AND date = current_date
    `,
    [temple_id]
  );

  const d = rows[0];

  res.json({
    success: true,
    stats: {
      total_books: +d.total_books,
      total_book_points: +d.total_book_points,
      total_book_collection: +d.total_book_collection,
    },
  });
});

export const inchargeIndividualToday = catchAsyncErrors(async (req, res) => {
  let incharge_id;

  /* =========================
     ROLE-BASED INCHARGE RESOLUTION
  ========================= */
  if (req.user.role === "INCHARGE") {
    incharge_id = req.user.id;
  }

  if (req.user.role === "TEMPLE_ADMIN") {
    incharge_id = req.query.incharge_id;

    if (!incharge_id) {
      return res.status(400).json({
        success: false,
        message: "incharge_id is required",
      });
    }
  }

  /* =========================
     QUERY
  ========================= */
  const { rows } = await database.query(
    `
    SELECT
      u.id AS user_id,
      u.name,
      u.role,
      COALESCE(SUM(d.quantity),0) AS total_books,
      COALESCE(SUM(d.total_book_points),0) AS book_points,
      COALESCE(SUM(d.total_amount),0) AS book_collection
    FROM users u
    LEFT JOIN distributions d
      ON d.distributor_id = u.id
     AND d.verified = true
     AND d.date = current_date
    WHERE u.id = $1 OR u.parent_incharge_id = $1
    GROUP BY u.id
    ORDER BY u.role DESC, u.name
    `,
    [incharge_id]
  );

  res.json({ success: true, rows });
});

export const inchargeIndividualMonth = catchAsyncErrors(async (req, res) => {
  let incharge_id;

  if (req.user.role === "INCHARGE") {
    incharge_id = req.user.id;
  }

  if (req.user.role === "TEMPLE_ADMIN") {
    incharge_id = req.query.incharge_id;

    if (!incharge_id) {
      return res.status(400).json({
        success: false,
        message: "incharge_id is required",
      });
    }
  }

  const { rows } = await database.query(
    `
    SELECT
      u.id AS user_id,
      u.name,
      u.role,
      COALESCE(SUM(d.quantity),0) AS total_books,
      COALESCE(SUM(d.total_book_points),0) AS book_points,
      COALESCE(SUM(d.total_amount),0) AS book_collection,
      u.donation_balance AS donation,
      COALESCE(SUM(d.total_amount),0) + u.donation_balance AS total
    FROM users u
    LEFT JOIN distributions d
      ON d.distributor_id = u.id
     AND d.verified = true
     AND d.date >= date_trunc('month', current_date)
    WHERE u.id = $1 OR u.parent_incharge_id = $1
    GROUP BY u.id
    ORDER BY u.role DESC, u.name
    `,
    [incharge_id]
  );

  res.json({ success: true, rows });
});

export const aggregatedDailyBookPoints = catchAsyncErrors(async (req, res) => {
  const role = req.user.role;

  let where = "verified = true";
  let params = [];

  if (role === "DISTRIBUTOR") {
    where += " AND (parent_incharge_id = $1 OR distributor_id = $1)";
    params = [req.user.parent_incharge_id];
  }

  if (role === "INCHARGE") {
    where += " AND (parent_incharge_id = $1 OR distributor_id = $1)";
    params = [req.user.id];
  }

  if (role === "TEMPLE_ADMIN") {
    where += " AND temple_id = $1";
    params = [req.user.id];
  }

  const { rows } = await database.query(
    `
    SELECT
      date,
      SUM(total_book_points) AS daily_points
    FROM distributions
    WHERE ${where}
      AND date >= date_trunc('month', current_date)
    GROUP BY date
    ORDER BY date ASC
    `,
    params
  );

  res.json({ success: true, daily: rows });
});

export const aggregatedMonthlyStats = catchAsyncErrors(async (req, res) => {
  const role = req.user.role;

  let where = "verified = true";
  let params = [];

  if (role === "DISTRIBUTOR") {
    where += " AND (parent_incharge_id = $1 OR distributor_id = $1)";
    params = [req.user.parent_incharge_id];
  }

  if (role === "INCHARGE") {
    where += " AND (parent_incharge_id = $1 OR distributor_id = $1)";
    params = [req.user.id];
  }

  if (role === "TEMPLE_ADMIN") {
    where += " AND temple_id = $1";
    params = [req.user.id];
  }

  const { rows } = await database.query(
    `
    SELECT
      date_trunc('month', date) AS month,
      SUM(quantity) AS total_books,
      SUM(total_amount) AS total_book_collection,
      SUM(total_book_points) AS total_points
    FROM distributions
    WHERE ${where}
      AND date >= current_date - interval '12 months'
    GROUP BY month
    ORDER BY month ASC
    `,
    params
  );

  res.json({ success: true, monthly: rows });
});

export const aggregatedTopBooks = catchAsyncErrors(async (req, res) => {
  const role = req.user.role;

  let where = "d.verified = true";
  let params = [];

  if (role === "DISTRIBUTOR") {
    where += " AND (d.parent_incharge_id = $1 OR d.distributor_id = $1)";
    params = [req.user.parent_incharge_id];
  }

  if (role === "INCHARGE") {
    where += " AND (d.parent_incharge_id = $1 OR d.distributor_id = $1)";
    params = [req.user.id];
  }

  if (role === "TEMPLE_ADMIN") {
    where += " AND d.temple_id = $1";
    params = [req.user.id];
  }

  const { rows } = await database.query(
    `
    SELECT
      b.title,
      SUM(d.quantity) AS qty
    FROM distributions d
    JOIN books b ON b.id = d.book_id
    WHERE ${where}
    GROUP BY b.title
    ORDER BY qty DESC
    LIMIT 5
    `,
    params
  );

  res.json({ success: true, books: rows });
});

export const ranking = catchAsyncErrors(async (req, res) => {
  const role = req.user.role;
  const userId = req.user.id;

  /* =========================
     DISTRIBUTOR → Incharge-level leaderboard
  ========================= */
  if (role === "DISTRIBUTOR") {
    const parent_incharge_id = req.user.parent_incharge_id;

    const { rows } = await database.query(
      `
    SELECT
      u.id AS user_id,
      u.name,
      u.role,
      SUM(d.total_book_points) AS total_points
    FROM distributions d
    JOIN users u ON u.id = d.distributor_id
    WHERE d.verified = true
      AND (
        d.parent_incharge_id = $1
        OR d.distributor_id = $1
      )
    GROUP BY u.id, u.name, u.role
    ORDER BY total_points DESC
    `,
      [parent_incharge_id]
    );

    const ranking = rows.map((r, index) => ({
      ...r,
      rank: index + 1,
      is_me: r.user_id === userId,
    }));

    return res.json({ success: true, ranking });
  }

  /* =========================
     INCHARGE → Temple-level leaderboard
  ========================= */
  /* =========================
   INCHARGE → Own hierarchy leaderboard
========================= */
  if (role === "INCHARGE") {
    const incharge_id = req.user.id;

    const { rows } = await database.query(
      `
    SELECT
      u.id AS user_id,
      u.name,
      u.role,
      SUM(d.total_book_points) AS total_points
    FROM distributions d
    JOIN users u ON u.id = d.distributor_id
    WHERE d.verified = true
      AND (
        d.parent_incharge_id = $1
        OR d.distributor_id = $1
      )
    GROUP BY u.id, u.name, u.role
    ORDER BY total_points DESC
    `,
      [incharge_id]
    );

    const ranking = rows.map((r, index) => ({
      ...r,
      rank: index + 1,
      is_me: r.user_id === userId,
    }));

    return res.json({ success: true, ranking });
  }

  /* =========================
     TEMPLE ADMIN / SUPER ADMIN → Temple leaderboard
  ========================= */
  const { rows } = await database.query(
    `
  SELECT
    u.id AS user_id,
    u.name,
    u.role,                -- ✅ ADD THIS
    SUM(d.total_book_points) AS total_points
  FROM distributions d
  JOIN users u ON u.id = d.distributor_id
  WHERE d.verified = true
    AND d.temple_id = $1
  GROUP BY u.id, u.name, u.role   -- ✅ MUST GROUP BY role
  ORDER BY total_points DESC

  `,
    [req.user.id] // temple admin UUID
  );

  const ranking = rows.map((r, index) => ({
    ...r,
    rank: index + 1,
  }));

  res.json({ success: true, ranking });
});

export const myDailyBookPoints = catchAsyncErrors(async (req, res) => {
  const distributor_id = req.user.id;

  const rows = await database.query(
    `
    SELECT date,
      SUM(total_book_points) daily_points
    FROM distributions
    WHERE distributor_id = $1
      AND verified = true
      AND date >= date_trunc('month', current_date)
    GROUP BY date
    ORDER BY date ASC
    `,
    [distributor_id]
  );

  res.json({ success: true, daily: rows.rows });
});

export const submitInchargeDonation = catchAsyncErrors(async (req, res) => {
  const incharge_id = req.user.id;

  // Sum before reset (optional, for UI feedback)
  const { rows } = await database.query(
    `
    SELECT COALESCE(SUM(donation_balance),0) AS total
    FROM users
    WHERE parent_incharge_id = $1
      AND donation_balance > 0
    `,
    [incharge_id]
  );

  const total = rows[0].total;

  // Reset balances
  await database.query(
    `
    UPDATE users
    SET donation_balance = 0
    WHERE parent_incharge_id = $1
      AND donation_balance > 0
    `,
    [incharge_id]
  );

  res.json({
    success: true,
    message: "Donation submitted to temple admin",
    submitted_amount: +total,
  });
});

export const templeIncharges = catchAsyncErrors(async (req, res) => {
  const temple_admin_id = req.user.id;

  const { rows } = await database.query(
    `
    SELECT id, name
    FROM users
    WHERE role = 'INCHARGE'
      AND temple_id = $1
    ORDER BY name
    `,
    [temple_admin_id]
  );

  res.json({ success: true, incharges: rows });
});

export const categoryWiseDistribution = catchAsyncErrors(async (req, res) => {
  const role = req.user.role;

  let where = "d.verified = true";
  let params = [];

  /* =========================
     ROLE-BASED SCOPE
  ========================= */
  if (role === "INCHARGE") {
    where += `
      AND (
        d.parent_incharge_id = $1
        OR d.distributor_id = $1
      )
    `;
    params = [req.user.id];
  }

  if (role === "TEMPLE_ADMIN") {
    where += " AND d.temple_id = $1";
    params = [req.user.id]; // temple_id = admin.id (your design)
  }

  /* =========================
     QUERY (USES quantity)
  ========================= */
  const { rows } = await database.query(
    `
    SELECT
      b.category,
      COALESCE(SUM(d.quantity),0)::int AS total_books
    FROM distributions d
    JOIN books b ON b.id = d.book_id
    WHERE ${where}
    GROUP BY b.category
    ORDER BY b.category
    `,
    params
  );

  /* =========================
     ENSURE ALL CATEGORIES
  ========================= */
  const categories = ["MB", "B", "M", "S"];
  const map = Object.fromEntries(rows.map((r) => [r.category, r.total_books]));

  const result = categories.map((cat) => ({
    category: cat,
    total_books: map[cat] || 0,
  }));

  res.json({
    success: true,
    data: result,
  });
});
