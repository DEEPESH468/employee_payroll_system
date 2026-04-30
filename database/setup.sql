CREATE DATABASE IF NOT EXISTS employee_payroll_system;
USE employee_payroll_system;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS payslips;
DROP TABLE IF EXISTS payroll_runs;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS employee_salary_components;
DROP TABLE IF EXISTS salary_components;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

CREATE TABLE roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  location VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNIQUE,
  department_id INT NOT NULL,
  employee_code VARCHAR(30) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  designation VARCHAR(80) NOT NULL,
  join_date DATE NOT NULL,
  employment_type ENUM('full_time', 'part_time', 'contract') NOT NULL DEFAULT 'full_time',
  bank_account VARCHAR(40) NOT NULL,
  pan_number VARCHAR(20) NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_employees_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_employees_department FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE salary_components (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  component_type ENUM('earning', 'deduction') NOT NULL,
  is_taxable BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE employee_salary_components (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  component_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  effective_from DATE NOT NULL,
  effective_to DATE,
  CONSTRAINT fk_esc_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT fk_esc_component FOREIGN KEY (component_id) REFERENCES salary_components(id),
  CONSTRAINT uq_employee_component_period UNIQUE (employee_id, component_id, effective_from)
);

CREATE TABLE attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  period_month CHAR(7) NOT NULL,
  working_days INT NOT NULL CHECK (working_days > 0),
  present_days INT NOT NULL CHECK (present_days >= 0),
  leave_days INT NOT NULL DEFAULT 0 CHECK (leave_days >= 0),
  unpaid_leave_days INT NOT NULL DEFAULT 0 CHECK (unpaid_leave_days >= 0),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT uq_employee_attendance_month UNIQUE (employee_id, period_month)
);

CREATE TABLE payroll_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  period_month CHAR(7) NOT NULL UNIQUE,
  processed_by INT NOT NULL,
  status ENUM('draft', 'processed', 'paid') NOT NULL DEFAULT 'draft',
  processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payroll_processed_by FOREIGN KEY (processed_by) REFERENCES users(id)
);

CREATE TABLE payslips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payroll_run_id INT NOT NULL,
  employee_id INT NOT NULL,
  gross_pay DECIMAL(10,2) NOT NULL,
  total_deductions DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) NOT NULL,
  net_pay DECIMAL(10,2) NOT NULL,
  payment_status ENUM('pending', 'paid') NOT NULL DEFAULT 'pending',
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payslip_run FOREIGN KEY (payroll_run_id) REFERENCES payroll_runs(id) ON DELETE CASCADE,
  CONSTRAINT fk_payslip_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT uq_payslip_employee_run UNIQUE (payroll_run_id, employee_id)
);

CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(80) NOT NULL,
  entity_name VARCHAR(80) NOT NULL,
  entity_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO roles (name, description) VALUES
('admin', 'Full system administration'),
('hr_manager', 'Employee and attendance management'),
('payroll_officer', 'Payroll processing and payments'),
('employee', 'Self-service employee access');

-- Password for all seed users: password123
INSERT INTO users (role_id, name, email, password_hash) VALUES
((SELECT id FROM roles WHERE name = 'admin'), 'System Admin', 'admin@payroll.local', '$2a$10$diHiFvunwic3E8S9uFz1L.hGQsPN7Xm7SpqROtktbST70XCmd5g9i'),
((SELECT id FROM roles WHERE name = 'hr_manager'), 'Asha Menon', 'hr@payroll.local', '$2a$10$diHiFvunwic3E8S9uFz1L.hGQsPN7Xm7SpqROtktbST70XCmd5g9i'),
((SELECT id FROM roles WHERE name = 'payroll_officer'), 'Rohan Verma', 'payroll@payroll.local', '$2a$10$diHiFvunwic3E8S9uFz1L.hGQsPN7Xm7SpqROtktbST70XCmd5g9i'),
((SELECT id FROM roles WHERE name = 'employee'), 'Neha Sharma', 'neha@payroll.local', '$2a$10$diHiFvunwic3E8S9uFz1L.hGQsPN7Xm7SpqROtktbST70XCmd5g9i');

INSERT INTO departments (name, location) VALUES
('Engineering', 'Bengaluru'),
('Human Resources', 'Delhi'),
('Finance', 'Mumbai'),
('Operations', 'Hyderabad'),
('Sales', 'Pune'),
('Support', 'Chennai'),
('Administration', 'Kolkata');

INSERT INTO employees (user_id, department_id, employee_code, full_name, designation, join_date, employment_type, bank_account, pan_number) VALUES
((SELECT id FROM users WHERE email = 'neha@payroll.local'), (SELECT id FROM departments WHERE name = 'Engineering'), 'EMP001', 'Neha Sharma', 'Frontend Engineer', '2023-07-10', 'full_time', '123456789012', 'ABCDE1234F'),
(NULL, (SELECT id FROM departments WHERE name = 'Finance'), 'EMP002', 'Karan Patel', 'Accounts Executive', '2022-11-15', 'full_time', '987654321098', 'LMNOP5678Q'),
(NULL, (SELECT id FROM departments WHERE name = 'Human Resources'), 'EMP003', 'Isha Rao', 'HR Associate', '2024-01-08', 'full_time', '543210987654', 'QRSTU9012V');

DELIMITER //
CREATE PROCEDURE seed_more_employees()
BEGIN
  DECLARE i INT DEFAULT 4;
  DECLARE employee_name VARCHAR(120);
  DECLARE job_title VARCHAR(80);
  DECLARE dept_name VARCHAR(80);

  WHILE i <= 50 DO
    SET employee_name = CASE i
      WHEN 4 THEN 'Aarav Mehta' WHEN 5 THEN 'Diya Nair' WHEN 6 THEN 'Vihaan Gupta'
      WHEN 7 THEN 'Ananya Singh' WHEN 8 THEN 'Arjun Reddy' WHEN 9 THEN 'Mira Kapoor'
      WHEN 10 THEN 'Kabir Khan' WHEN 11 THEN 'Riya Das' WHEN 12 THEN 'Aditya Joshi'
      WHEN 13 THEN 'Sara Thomas' WHEN 14 THEN 'Dev Malhotra' WHEN 15 THEN 'Tanya Bhatia'
      WHEN 16 THEN 'Nikhil Sinha' WHEN 17 THEN 'Priya Iyer' WHEN 18 THEN 'Rohan Shah'
      WHEN 19 THEN 'Meera Kulkarni' WHEN 20 THEN 'Yash Agarwal' WHEN 21 THEN 'Sneha Pillai'
      WHEN 22 THEN 'Aman Chawla' WHEN 23 THEN 'Pooja Saxena' WHEN 24 THEN 'Harsh Vardhan'
      WHEN 25 THEN 'Kriti Jain' WHEN 26 THEN 'Sahil Arora' WHEN 27 THEN 'Naina Bose'
      WHEN 28 THEN 'Rahul Menon' WHEN 29 THEN 'Aditi Rao' WHEN 30 THEN 'Varun Bansal'
      WHEN 31 THEN 'Simran Kaur' WHEN 32 THEN 'Mohit Chopra' WHEN 33 THEN 'Lavanya Krishnan'
      WHEN 34 THEN 'Gaurav Mishra' WHEN 35 THEN 'Ritika Sen' WHEN 36 THEN 'Ishan Roy'
      WHEN 37 THEN 'Mansi Verma' WHEN 38 THEN 'Parth Desai' WHEN 39 THEN 'Shreya Ghosh'
      WHEN 40 THEN 'Akash Yadav' WHEN 41 THEN 'Kavya Narang' WHEN 42 THEN 'Siddharth Rao'
      WHEN 43 THEN 'Tanvi Suri' WHEN 44 THEN 'Kunal Kapoor' WHEN 45 THEN 'Bhavya Sharma'
      WHEN 46 THEN 'Manav Jain' WHEN 47 THEN 'Anika Dutta' WHEN 48 THEN 'Om Prakash'
      WHEN 49 THEN 'Zoya Siddiqui' ELSE 'Reyansh Batra'
    END;

    SET job_title = CASE MOD(i, 10)
      WHEN 0 THEN 'Backend Engineer'
      WHEN 1 THEN 'HR Executive'
      WHEN 2 THEN 'Finance Analyst'
      WHEN 3 THEN 'Operations Coordinator'
      WHEN 4 THEN 'Sales Associate'
      WHEN 5 THEN 'Support Specialist'
      WHEN 6 THEN 'Admin Executive'
      WHEN 7 THEN 'QA Engineer'
      WHEN 8 THEN 'Payroll Assistant'
      ELSE 'Business Analyst'
    END;

    SET dept_name = CASE MOD(i, 7)
      WHEN 0 THEN 'Engineering'
      WHEN 1 THEN 'Human Resources'
      WHEN 2 THEN 'Finance'
      WHEN 3 THEN 'Operations'
      WHEN 4 THEN 'Sales'
      WHEN 5 THEN 'Support'
      ELSE 'Administration'
    END;

    INSERT INTO employees (
      user_id,
      department_id,
      employee_code,
      full_name,
      designation,
      join_date,
      employment_type,
      bank_account,
      pan_number
    )
    VALUES (
      NULL,
      (SELECT id FROM departments WHERE name = dept_name),
      CONCAT('EMP', LPAD(i, 3, '0')),
      employee_name,
      job_title,
      DATE_ADD('2021-01-01', INTERVAL i MONTH),
      'full_time',
      CONCAT('770000', LPAD(i, 6, '0')),
      CONCAT('PAN', LPAD(i, 5, '0'), 'X')
    );

    SET i = i + 1;
  END WHILE;
END//
DELIMITER ;

CALL seed_more_employees();
DROP PROCEDURE seed_more_employees;

INSERT INTO salary_components (name, component_type, is_taxable) VALUES
('Basic Pay', 'earning', TRUE),
('House Rent Allowance', 'earning', TRUE),
('Travel Allowance', 'earning', FALSE),
('Provident Fund', 'deduction', FALSE),
('Professional Tax', 'deduction', FALSE);

INSERT INTO employee_salary_components (employee_id, component_id, amount, effective_from) VALUES
(1, 1, 42000.00, '2026-01-01'), (1, 2, 16000.00, '2026-01-01'), (1, 3, 3000.00, '2026-01-01'), (1, 4, 5000.00, '2026-01-01'), (1, 5, 200.00, '2026-01-01'),
(2, 1, 36000.00, '2026-01-01'), (2, 2, 12000.00, '2026-01-01'), (2, 3, 2500.00, '2026-01-01'), (2, 4, 4200.00, '2026-01-01'), (2, 5, 200.00, '2026-01-01'),
(3, 1, 31000.00, '2026-01-01'), (3, 2, 10000.00, '2026-01-01'), (3, 3, 2000.00, '2026-01-01'), (3, 4, 3600.00, '2026-01-01'), (3, 5, 200.00, '2026-01-01');

INSERT INTO employee_salary_components (employee_id, component_id, amount, effective_from)
SELECT
  employees.id,
  salary_components.id,
  CASE salary_components.name
    WHEN 'Basic Pay' THEN 28000 + (MOD(employees.id, 18) * 1000)
    WHEN 'House Rent Allowance' THEN 9000 + (MOD(employees.id, 10) * 800)
    WHEN 'Travel Allowance' THEN 1800 + (MOD(employees.id, 6) * 250)
    WHEN 'Provident Fund' THEN 3000 + (MOD(employees.id, 8) * 200)
    ELSE 200
  END,
  '2026-01-01'
FROM employees
JOIN salary_components
WHERE employees.id > 3;

INSERT INTO attendance (employee_id, period_month, working_days, present_days, leave_days, unpaid_leave_days) VALUES
(1, '2026-04', 22, 21, 1, 0),
(2, '2026-04', 22, 20, 1, 1),
(3, '2026-04', 22, 22, 0, 0);

INSERT INTO attendance (employee_id, period_month, working_days, present_days, leave_days, unpaid_leave_days)
SELECT
  id,
  '2026-04',
  22,
  19 + MOD(id, 4),
  22 - (19 + MOD(id, 4)),
  IF(MOD(id, 7) = 0, 1, 0)
FROM employees
WHERE id > 3;
