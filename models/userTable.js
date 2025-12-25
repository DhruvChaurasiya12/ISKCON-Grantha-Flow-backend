import database from "../database/db.js";

export async function createUserTable() {
  try {
    const query = `
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS users (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

        name VARCHAR(100) NOT NULL CHECK (char_length(name) >= 3),
        email VARCHAR(100) UNIQUE NOT NULL,
        password TEXT NOT NULL,

        role VARCHAR(20) NOT NULL CHECK (
          role IN ('SUPER_ADMIN','TEMPLE_ADMIN','INCHARGE','DISTRIBUTOR')
        ) DEFAULT 'DISTRIBUTOR',

        temple_id UUID NULL,
        parent_incharge_id UUID NULL,

        -- 🧾 Bank QR (image path / URL)
        bank_qr TEXT NULL,

        -- 💰 Total donation balance (can be + / -)
        donation_balance NUMERIC(12,2) NOT NULL DEFAULT 0,

        -- 📅 Today's donation amount
        today_donation NUMERIC(12,2) NOT NULL DEFAULT 0,

        -- ✅ Verification status
        is_verified BOOLEAN NOT NULL DEFAULT false,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await database.query(query);
    console.log("✅ Users table created successfully");
  } catch (error) {
    console.error("❌ Failed To Create Users Table.", error);
    process.exit(1);
  }
}