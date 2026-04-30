import express from 'express';
import { pool } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/runs', authenticate, authorize('admin', 'hr_manager', 'payroll_officer'), asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(
    `SELECT payroll_runs.*, users.name AS processed_by_name
     FROM payroll_runs
     JOIN users ON users.id = payroll_runs.processed_by
     ORDER BY payroll_runs.processed_at DESC`
  );

  return res.json(rows);
}));

router.get('/payslips', authenticate, asyncHandler(async (req, res) => {
  let query = `SELECT payslips.*, employees.full_name, employees.employee_code, departments.name AS department_name,
                      payroll_runs.period_month
               FROM payslips
               JOIN employees ON employees.id = payslips.employee_id
               JOIN departments ON departments.id = employees.department_id
               JOIN payroll_runs ON payroll_runs.id = payslips.payroll_run_id`;
  const params = [];

  if (req.user.role === 'employee') {
    query += ' WHERE employees.user_id = ?';
    params.push(req.user.id);
  }

  query += ' ORDER BY payroll_runs.period_month DESC, employees.full_name';
  const [rows] = await pool.execute(query, params);
  return res.json(rows);
}));

router.post('/process', authenticate, authorize('admin', 'payroll_officer'), asyncHandler(async (req, res) => {
  const { period_month } = req.body;

  if (!period_month || !/^\d{4}-\d{2}$/.test(period_month)) {
    return res.status(400).json({ message: 'Period month must use YYYY-MM format.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [runResult] = await connection.execute(
      'INSERT INTO payroll_runs (period_month, processed_by, status) VALUES (?, ?, "processed")',
      [period_month, req.user.id]
    );

    const payrollRunId = runResult.insertId;
    const [employees] = await connection.execute(
      `SELECT employees.id, attendance.working_days, attendance.present_days, attendance.unpaid_leave_days
       FROM employees
       JOIN attendance ON attendance.employee_id = employees.id AND attendance.period_month = ?
       WHERE employees.status = "active"`,
      [period_month]
    );

    for (const employee of employees) {
      const [components] = await connection.execute(
        `SELECT salary_components.component_type, salary_components.is_taxable, employee_salary_components.amount
         FROM employee_salary_components
         JOIN salary_components ON salary_components.id = employee_salary_components.component_id
         WHERE employee_salary_components.employee_id = ?
           AND employee_salary_components.effective_from <= CONCAT(?, '-01')
           AND (employee_salary_components.effective_to IS NULL OR employee_salary_components.effective_to >= CONCAT(?, '-01'))`,
        [employee.id, period_month, period_month]
      );

      const earnings = components
        .filter((component) => component.component_type === 'earning')
        .reduce((total, component) => total + Number(component.amount), 0);
      const deductions = components
        .filter((component) => component.component_type === 'deduction')
        .reduce((total, component) => total + Number(component.amount), 0);
      const taxableEarnings = components
        .filter((component) => component.component_type === 'earning' && component.is_taxable)
        .reduce((total, component) => total + Number(component.amount), 0);

      const unpaidRatio = Number(employee.unpaid_leave_days) / Number(employee.working_days);
      const lossOfPay = earnings * unpaidRatio;
      const taxAmount = taxableEarnings > 50000 ? taxableEarnings * 0.05 : 0;
      const grossPay = Math.max(earnings - lossOfPay, 0);
      const totalDeductions = deductions + taxAmount;
      const netPay = Math.max(grossPay - totalDeductions, 0);

      await connection.execute(
        `INSERT INTO payslips
         (payroll_run_id, employee_id, gross_pay, total_deductions, tax_amount, net_pay)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [payrollRunId, employee.id, grossPay.toFixed(2), totalDeductions.toFixed(2), taxAmount.toFixed(2), netPay.toFixed(2)]
      );
    }

    await connection.execute(
      'INSERT INTO audit_logs (user_id, action, entity_name, entity_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'processed', 'payroll_runs', payrollRunId]
    );

    await connection.commit();
    return res.status(201).json({ id: payrollRunId, message: `Payroll processed for ${employees.length} employees.` });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Payroll for this month has already been processed.' });
    }

    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/payslips/:id/pay', authenticate, authorize('admin', 'payroll_officer'), asyncHandler(async (req, res) => {
  await pool.execute('UPDATE payslips SET payment_status = "paid" WHERE id = ?', [req.params.id]);
  return res.json({ message: 'Payslip marked as paid.' });
}));

export default router;
