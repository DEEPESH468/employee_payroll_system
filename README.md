# Employee Payroll System

A DBMS project for an employee payroll system using React, Express, and MySQL.

## What Is Included

- 3NF database design in `docs/DATABASE_DESIGN.md`
- Complete MySQL setup and seed data in `database/setup.sql`
- Backend REST API in `backend/`
- React frontend in `frontend/`
- Multiple roles: admin, HR manager, payroll officer, employee

## Setup

### 1. Create MySQL Database

```bash
mysql -u root -p < database/setup.sql
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Update `.env` if your MySQL username, password, host, or database name is different.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## Seed Login Accounts

All seed accounts use password `password123`.

| Role | Email |
| --- | --- |
| Admin | admin@payroll.local |
| HR Manager | hr@payroll.local |
| Payroll Officer | payroll@payroll.local |
| Employee | neha@payroll.local |

## Useful API URL

Backend default: `http://localhost:5001/api`

