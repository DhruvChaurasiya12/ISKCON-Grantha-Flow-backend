import database from "../database/db.js";

export async function createInchargeBooksTable() {
  try {
    const query = `
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS incharge_books (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

        incharge_id UUID NOT NULL,
        book_id UUID NOT NULL,

        -- Price set by the incharge for this specific book
        distribution_price NUMERIC(10,2),

        -- Ensure one price per incharge per book
        UNIQUE (incharge_id, book_id),

        -- Optional: add FK constraints (recommended)
        CONSTRAINT fk_incharge
          FOREIGN KEY (incharge_id) REFERENCES users(id) ON DELETE CASCADE,

        CONSTRAINT fk_book
          FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      );
    `;

    await database.query(query);
    console.log("📘 incharge_books table created successfully");

  } catch (error) {
    console.error("❌ Failed to create incharge_books table:", error);
    process.exit(1);
  }
}
