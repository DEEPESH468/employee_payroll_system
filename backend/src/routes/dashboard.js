import express from 'express';
import { pool } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const [[employeeCount]] = await pool.execute('SELECT COUNT(*) AS total FROM employees WHERE status = "active"');
  const [[departmentCount]] = await pool.execute('SELECT COUNT(*) AS total FROM departments');
  const [[latestRun]] = await pool.execute('SELECT period_month, status, processed_at FROM payroll_runs ORDER BY processed_at DESC LIMIT 1');
  const [[monthlyNet]] = await pool.execute('SELECT COALESCE(SUM(net_pay), 0) AS total FROM payslips');
  const [recentPayslips] = await pool.execute(
    `SELECT payslips.id, employees.full_name, employees.employee_code, payroll_runs.period_month,
            payslips.net_pay, payslips.payment_status
     FROM payslips
     JOIN employees ON employees.id = payslips.employee_id
     JOIN payroll_runs ON payroll_runs.id = payslips.payroll_run_id
     ORDER BY payslips.generated_at DESC
     LIMIT 6`
  );

  return res.json({
    employeeCount: employeeCount.total,
    departmentCount: departmentCount.total,
    latestRun: latestRun || null,
    totalPayrollPaid: Number(monthlyNet.total),
    recentPayslips
  });
}));

export default router;

