import { createUserTable } from "../models/userTable.js";
import { createBooksTable } from "../models/createBooksTable.js";
import { createDistributionsTable } from "../models/createDistributionsTable.js";
import { createInchargeBooksTable } from "../models/createInchargeBooksTable.js";

export const createTables = async () => {
  try {
    await createUserTable();
    await createBooksTable();
    await createDistributionsTable();
    await createInchargeBooksTable();

    console.log("✅ All Distribution Manager Tables Created Successfully.");

  } catch (error) {
    console.error("❌ Error creating tables:", error);
  }
};