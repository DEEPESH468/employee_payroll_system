import express from 'express';
import { pool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute('SELECT * FROM departments ORDER BY name');
  return res.json(rows);
}));

router.post('/', authenticate, authorize('admin', 'hr_manager'), asyncHandler(async (req, res) => {
  const { name, location } = req.body;

  if (!name || !location) {
    return res.status(400).json({ message: 'Department name and location are required.' });
  }

  const [result] = await pool.execute(
    'INSERT INTO departments (name, location) VALUES (?, ?)',
    [name, location]
  );

  return res.status(201).json({ id: result.insertId, message: 'Department created successfully.' });
}));

export default router;

