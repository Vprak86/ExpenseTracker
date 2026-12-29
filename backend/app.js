import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import udhariRoutes from './routes/udhariRoutes.js';
import { connectDB } from './config/db.js';

const app = express();

// Connect DB (works for Vercel + local)
await connectDB();

// Middleware
app.use(cors({
  // Set CLIENT_URL to your frontend address(es), comma separated, to restrict access
  origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim().replace(/\/$/, '')) : "*",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/udhari', udhariRoutes);

app.get('/', (req, res) => {
  res.send('<h1>Hello World</h1>');
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Expense Tracker API is running',
    timestamp: new Date().toISOString()
  });
});

// Called daily by the Vercel cron (vercel.json) so the free Atlas cluster is not paused for inactivity
app.get('/api/keep-alive', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    res.status(200).json({ status: 'success' });
  } catch (error) {
    console.error('Keep-alive failed:', error);
    res.status(503).json({ status: 'error' });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.statusCode || 500;
  res.status(status).json({
    status: 'error',
    message: status < 500 ? err.message : 'Internal Server Error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found'
  });
});

export default app;
