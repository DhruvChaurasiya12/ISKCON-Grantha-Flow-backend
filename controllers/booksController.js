import axios from "axios";
import database from "../database/db.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";

export const findByIsbn = catchAsyncErrors(async (req, res) => {
  const { isbn } = req.params;

  const cleanIsbn = isbn.replace(/[^0-9X]/gi, "");

  /* ===========================
     Resolve effective incharge
  =========================== */
  let effectiveInchargeId = null;

  if (req.user.role === "DISTRIBUTOR") {
    effectiveInchargeId = req.user.parent_incharge_id;
  } else if (req.user.role === "INCHARGE") {
    effectiveInchargeId = req.user.id;
  }

  /* ===========================
     1. CHECK LOCAL DB
  =========================== */
  const existing = await database.query(
    `SELECT * FROM books WHERE isbn_13 = $1 LIMIT 1`,
    [cleanIsbn]
  );

  if (existing.rows.length > 0) {
    const book = existing.rows[0];
    let price = null;

    if (effectiveInchargeId) {
      const priceRes = await database.query(
        `
        SELECT distribution_price
        FROM incharge_books
        WHERE incharge_id = $1
          AND book_id = $2
        LIMIT 1
        `,
        [effectiveInchargeId, book.id]
      );

      if (priceRes.rows.length > 0) {
        price = priceRes.rows[0].distribution_price;
      }
    }

    return res.json({
      success: true,
      book: { ...book, distribution_price: price },
    });
  }

  /* ===========================
     2. GOOGLE BOOKS SEARCH
  =========================== */
  let googleRes = await axios.get(
    `https://www.googleapis.com/books/v1/volumes`,
    {
      params: {
        q: `isbn:${cleanIsbn}`,
        maxResults: 1,
      },
    }
  );

  if (!googleRes.data.items || googleRes.data.items.length === 0) {
    googleRes = await axios.get(`https://www.googleapis.com/books/v1/volumes`, {
      params: {
        q: cleanIsbn,
        maxResults: 1,
      },
    });
  }

  if (!googleRes.data.items || googleRes.data.items.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Book not found (Google Books API)",
    });
  }

  const info = googleRes.data.items[0].volumeInfo;

  /* ===========================
     3. INSERT NEW BOOK
     ✅ category DEFAULTED TO 'S'
  =========================== */
  const newBook = await database.query(
    `
    INSERT INTO books (
      isbn_13,
      title,
      author,
      publisher,
      language,
      publication_year,
      cover_image_url,
      category,
      book_points
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
    `,
    [
      cleanIsbn,
      info.title || "Unknown Title",
      info.authors?.join(", ") || null,
      info.publisher || null,
      info.language || null,
      info.publishedDate?.slice(0, 4) || null,
      info.imageLinks?.thumbnail || null,
      "S", // ✅ DEFAULT CATEGORY
      1.0, // default book points
    ]
  );

  const bookCreated = newBook.rows[0];
  let price = null;

  /* ===========================
     4. FETCH PRICE (SAFE)
  =========================== */
  if (effectiveInchargeId) {
    const priceRes = await database.query(
      `
      SELECT distribution_price
      FROM incharge_books
      WHERE incharge_id = $1
        AND book_id = $2
      LIMIT 1
      `,
      [effectiveInchargeId, bookCreated.id]
    );

    if (priceRes.rows.length > 0) {
      price = priceRes.rows[0].distribution_price;
    }
  }

  res.json({
    success: true,
    book: { ...bookCreated, distribution_price: price },
  });
});

export const getAllBooks = catchAsyncErrors(async (req, res, next) => {
  const result = await database.query(`SELECT * FROM books ORDER BY title ASC`);

  res.json({
    success: true,
    books: result.rows,
  });
});

export const addBook = catchAsyncErrors(async (req, res) => {
  const {
    isbn_13,
    title,
    author,
    publisher,
    language,
    publication_year,
    category,
    book_points,
  } = req.body;

  const cover_image_url = req.file
    ? `/uploads/book_covers/${req.file.filename}`
    : null;

  const inserted = await database.query(
    `
    INSERT INTO books (
      isbn_13, title, author, publisher, language,
      publication_year, cover_image_url, category, book_points
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
    `,
    [
      isbn_13 || null,
      title,
      author || null,
      publisher || null,
      language || null,
      publication_year,
      cover_image_url,
      category,
      book_points,
    ]
  );

  res.status(201).json({
    success: true,
    book: inserted.rows[0],
  });
});

export const updateBook = catchAsyncErrors(async (req, res) => {
  const { id } = req.params;

  const {
    title,
    author,
    publisher,
    language,
    publication_year,
    category,
    book_points,
  } = req.body;

  const cover_image_url = req.file
    ? `/uploads/book_covers/${req.file.filename}`
    : undefined;

  const query = `
    UPDATE books SET
      title = $1,
      author = $2,
      publisher = $3,
      language = $4,
      publication_year = $5,
      category = $6,
      book_points = $7
      ${cover_image_url ? ", cover_image_url = $8" : ""}
    WHERE id = $9
    RETURNING *
  `;

  const values = cover_image_url
    ? [
        title,
        author,
        publisher,
        language,
        publication_year,
        category,
        book_points,
        cover_image_url,
        id,
      ]
    : [
        title,
        author,
        publisher,
        language,
        publication_year,
        category,
        book_points,
        id,
      ];

  const updated = await database.query(query, values);

  res.json({
    success: true,
    book: updated.rows[0],
  });
});

// ########## GET list of books with incharge price ##########
export const getInchargeBooks = catchAsyncErrors(async (req, res) => {
  const { incharge_id } = req.params;

  const result = await database.query(
    `
    SELECT 
      b.id AS book_id,
      b.title,
      b.author,
      b.language,
      b.publisher,
      b.publication_year,
      b.cover_image_url,
      ib.distribution_price
    FROM books b
    LEFT JOIN incharge_books ib
      ON b.id = ib.book_id
      AND ib.incharge_id = $1
    ORDER BY b.title ASC
    `,
    [incharge_id]
  );

  res.json({
    success: true,
    books: result.rows,
  });
});

// ########## SET price for incharge ##########
export const setInchargeBookPrice = catchAsyncErrors(async (req, res, next) => {
  const { book_id, incharge_id, distribution_price } = req.body;

  if (!book_id || !incharge_id) {
    return next(new ErrorHandler("book_id and incharge_id required", 400));
  }

  const result = await database.query(
    `
    INSERT INTO incharge_books (incharge_id, book_id, distribution_price)
    VALUES ($1,$2,$3)
    ON CONFLICT (incharge_id, book_id)
    DO UPDATE SET distribution_price = $3
    RETURNING *
    `,
    [incharge_id, book_id, distribution_price || null]
  );

  res.json({
    success: true,
    book: result.rows[0],
  });
});
