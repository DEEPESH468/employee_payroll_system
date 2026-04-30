# Employee Payroll System Database Design

## User Base and Roles

The system supports multiple user roles so payroll data is protected by responsibility.

| Role | Main Access |
| --- | --- |
| Admin | Manage users, roles, departments, employees, payroll, and audit logs |
| HR Manager | Manage departments, employees, attendance, and salary structures |
| Payroll Officer | Process payroll runs, generate payslips, and mark payments |
| Employee | View personal profile, salary structure, and own payslips |

## Initial Unnormalized Data

A raw payroll sheet usually stores repeating and mixed data in one place:

| EmployeeName | Department | Role | Email | Basic | Allowances | Deductions | PayMonth | PresentDays | Gross | Tax | NetPay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

Problems:

- Department names repeat for many employees.
- User login details are mixed with employee profile details.
- Salary components repeat inside a single row.
- Payroll month data is mixed with permanent employee data.
- Payslip totals depend on payroll processing and should be stored separately.

## 3NF Tables

### 1. roles

Stores each system role exactly once.

- `id` primary key
- `name` unique role name
- `description`

3NF reason: role details depend only on role id.

### 2. users

Stores login accounts and links each account to one role.

- `id` primary key
- `role_id` foreign key to `roles`
- `name`
- `email` unique
- `password_hash`
- `status`

3NF reason: user login data depends only on user id; role name is not repeated.

### 3. departments

Stores department master data.

- `id` primary key
- `name` unique
- `location`

3NF reason: department location depends only on department id.

### 4. employees

Stores employee profile and employment data.

- `id` primary key
- `user_id` nullable unique foreign key to `users`
- `department_id` foreign key to `departments`
- `employee_code` unique
- `designation`
- `join_date`
- `employment_type`
- `bank_account`
- `pan_number`
- `status`

3NF reason: employee attributes depend only on employee id; department details are separated.

### 5. salary_components

Stores reusable salary component definitions.

- `id` primary key
- `name`
- `component_type` enum: earning or deduction
- `is_taxable`

3NF reason: component type and taxability depend only on component id.

### 6. employee_salary_components

Stores assigned salary amount per employee and component.

- `id` primary key
- `employee_id` foreign key to `employees`
- `component_id` foreign key to `salary_components`
- `amount`
- `effective_from`
- `effective_to`

3NF reason: assigned amount depends on the employee-component assignment, not on employee or component alone.

### 7. attendance

Stores monthly attendance used during payroll calculation.

- `id` primary key
- `employee_id` foreign key to `employees`
- `period_month`
- `working_days`
- `present_days`
- `leave_days`
- `unpaid_leave_days`

3NF reason: attendance numbers depend on employee and payroll month.

### 8. payroll_runs

Stores payroll batch processing information.

- `id` primary key
- `period_month` unique
- `processed_by` foreign key to `users`
- `status`
- `processed_at`

3NF reason: run status depends only on payroll run id.

### 9. payslips

Stores calculated salary result for one employee in one payroll run.

- `id` primary key
- `payroll_run_id` foreign key to `payroll_runs`
- `employee_id` foreign key to `employees`
- `gross_pay`
- `total_deductions`
- `tax_amount`
- `net_pay`
- `payment_status`

3NF reason: payslip totals depend only on payslip id; employee profile and run details are referenced.

### 10. audit_logs

Stores important activity records.

- `id` primary key
- `user_id` foreign key to `users`
- `action`
- `entity_name`
- `entity_id`
- `created_at`

3NF reason: each audit event depends only on audit log id.

## Relationships

- One role has many users.
- One department has many employees.
- One user may be linked to one employee profile.
- One employee has many salary component assignments.
- One employee has many monthly attendance records.
- One payroll run has many payslips.
- One employee has many payslips.
- One user has many audit logs.

