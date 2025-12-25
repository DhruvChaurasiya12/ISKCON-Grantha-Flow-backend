import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import database from './database/db.js';

import authRoutes from './router/authRoutes.js';
import booksRoutes from './router/booksRoutes.js';
import distRoutes from './router/distributionsRoutes.js';
import statsRoutes from './router/statsRoutes.js';
import verifyRoutes from './router/verifyRoutes.js';
import { createTables } from './utils/createTables.js';

dotenv.config();

const app = express();

app.use(cors({
  origin: [
 "http://localhost:5173",
],
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json());

// DB connect
database.connect()
  .then(async () => {
    await createTables();
    console.log("Connected to PostgreSQL");
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/distributions', distRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/verify', verifyRoutes);
app.use("/uploads", express.static("uploads"));

app.listen(process.env.PORT || 4000, () => {
  console.log('Server running on port 4000');
});