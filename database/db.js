import pkg from "pg";
const { Client } = pkg;

import "dotenv/config";

const database = new Client({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    required:true,
  }
});

export async function connectDB() {
  try {
    await database.connect();
    console.log("Connected to PostgreSQL");
  } catch (err) {
    console.error("PostgreSQL Connection Error --> ", err);
    process.exit(1);
  }
}

export default database;
