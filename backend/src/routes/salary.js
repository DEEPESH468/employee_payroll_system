import express from 'express';
import { pool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/components', authenticate, asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute('SELECT * FROM salary_components ORDER BY component_type, name');
  return res.json(rows);
}));

router.get('/employee/:employeeId', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT employee_salary_components.id, salary_components.name, salary_components.component_type,
            salary_components.is_taxable, employee_salary_components.amount,
            employee_salary_components.effective_from, employee_salary_components.effective_to
     FROM employee_salary_components
     JOIN salary_components ON salary_components.id = employee_salary_components.component_id
     WHERE employee_salary_components.employee_id = ?
     ORDER BY salary_components.component_type, salary_components.name`,
    [req.params.employeeId]
  );

  return res.json(rows);
}));

router.post('/assign', authenticate, authorize('admin', 'hr_manager', 'payroll_officer'), asyncHandler(async (req, res) => {
  const { employee_id, component_id, amount, effective_from } = req.body;

  if (!employee_id || !component_id || amount === undefined || !effective_from) {
    return res.status(400).json({ message: 'Employee, component, amount, and effective date are required.' });
  }

  const [result] = await pool.execute(
    `INSERT INTO employee_salary_components (employee_id, component_id, amount, effective_from)
     VALUES (?, ?, ?, ?)`,
    [employee_id, component_id, amount, effective_from]
  );

  return res.status(201).json({ id: result.insertId, message: 'Salary component assigned.' });
}));

export default router;

