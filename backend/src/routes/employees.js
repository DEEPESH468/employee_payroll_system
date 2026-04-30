import express from 'express';
import { pool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  let query = `SELECT employees.*, departments.name AS department_name
               FROM employees
               JOIN departments ON departments.id = employees.department_id`;
  const params = [];

  if (req.user.role === 'employee') {
    query += ' JOIN users ON users.id = employees.user_id WHERE users.id = ?';
    params.push(req.user.id);
  }

  query += ' ORDER BY employees.full_name';
  const [rows] = await pool.execute(query, params);
  return res.json(rows);
}));

router.post('/', authenticate, authorize('admin', 'hr_manager'), asyncHandler(async (req, res) => {
  const {
    department_id,
    employee_code,
    full_name,
    designation,
    join_date,
    employment_type,
    bank_account,
    pan_number
  } = req.body;

  if (!department_id || !employee_code || !full_name || !designation || !join_date || !bank_account || !pan_number) {
    return res.status(400).json({ message: 'Required employee fields are missing.' });
  }

  const [result] = await pool.execute(
    `INSERT INTO employees
     (department_id, employee_code, full_name, designation, join_date, employment_type, bank_account, pan_number)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [department_id, employee_code, full_name, designation, join_date, employment_type || 'full_time', bank_account, pan_number]
  );

  await pool.execute(
    'INSERT INTO audit_logs (user_id, action, entity_name, entity_id) VALUES (?, ?, ?, ?)',
    [req.user.id, 'created', 'employees', result.insertId]
  );

  return res.status(201).json({ id: result.insertId, message: 'Employee created successfully.' });
}));

export default router;

