import database from "../database/db.js";

export async function createBooksTable() {
  try {
    const query = `
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS books (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

        isbn_10 VARCHAR(20),
        isbn_13 VARCHAR(20) UNIQUE,

        title VARCHAR(255) NOT NULL,
        author VARCHAR(255),
        publisher VARCHAR(255),
        language VARCHAR(50),
        publication_year INT,
        cover_image_url TEXT,

        -- 📌 Book category: MB / B / M / S
        category VARCHAR(2) NOT NULL CHECK (
          category IN ('MB', 'B', 'M', 'S')
        ),

        -- ⭐ Book points (max 5)
        book_points NUMERIC(3,2) NOT NULL
          CHECK (book_points >= 0 AND book_points <= 5)
          DEFAULT 1.0,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await database.query(query);
    console.log("📚 Books table created with optimized book_points & category");

  } catch (error) {
    console.error("❌ Failed to create Books table:", error);
    process.exit(1);
  }
}
