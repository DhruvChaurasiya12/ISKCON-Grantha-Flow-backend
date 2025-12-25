import database from "../database/db.js";

export async function createDistributionsTable() {
  try {
    const query = `
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      CREATE TABLE IF NOT EXISTS distributions (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

        book_id UUID NOT NULL,
        distributor_id UUID NOT NULL,
        temple_id UUID NOT NULL,
        parent_incharge_id UUID,

        date DATE NOT NULL,
        quantity INT NOT NULL CHECK (quantity > 0),

        -- ONLY TWO TYPES: FREE / DISTRIBUTION
        distribution_type VARCHAR(30) CHECK (
          distribution_type IN ('FREE', 'DISTRIBUTION')
        ) DEFAULT 'DISTRIBUTION',

        -- MONEY collected
        total_amount NUMERIC(10,2),

        -- POINTS (float capable)
        total_book_points NUMERIC(5,2),

        -- VERIFIED OR NOT (approved by Incharge)
        verified BOOLEAN DEFAULT false,

        remarks TEXT,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await database.query(query);
    console.log("✅ Distributions table created successfully");

  } catch (error) {
    console.error("❌ Failed to create Distributions table:", error);
    process.exit(1);
  }
}
