import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeIndianRupee,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Users,
  X
} from 'lucide-react';
import { apiRequest, clearSession, getStoredSession, storeSession } from './services/api.js';

const roleLabels = {
  admin: 'Admin',
  hr_manager: 'HR Manager',
  payroll_officer: 'Payroll Officer',
  employee: 'Employee'
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'hr_manager', 'payroll_officer', 'employee'] },
  { id: 'employees', label: 'Employees', icon: Users, roles: ['admin', 'hr_manager', 'payroll_officer', 'employee'] },
  { id: 'payroll', label: 'Payroll', icon: CircleDollarSign, roles: ['admin', 'payroll_officer'] },
  { id: 'payslips', label: 'Payslips', icon: ClipboardList, roles: ['admin', 'hr_manager', 'payroll_officer', 'employee'] },
  { id: 'departments', label: 'Departments', icon: Building2, roles: ['admin', 'hr_manager'] }
];

const formatMoney = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
}).format(Number(value || 0));

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: 'admin@payroll.local', password: 'password123' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const session = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      storeSession(session);
      onLogin(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <motion.section
        className="login-panel"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="brand-mark">
          <BadgeIndianRupee size={28} />
        </div>
        <p className="eyebrow">DBMS Project</p>
        <h1>Employee Payroll System</h1>
        <p className="login-copy">Sign in with any seeded role to manage employees, salary records, payroll runs, and payslips.</p>

        <form onSubmit={submit} className="login-form">
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="primary-button" disabled={loading}>
            <LockKeyhole size={18} />
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="seed-grid">
          {['admin@payroll.local', 'hr@payroll.local', 'payroll@payroll.local', 'neha@payroll.local'].map((email) => (
            <button key={email} type="button" onClick={() => setForm({ email, password: 'password123' })}>
              {email}
            </button>
          ))}
        </div>
      </motion.section>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <motion.article className={`stat-card ${tone}`} whileHover={{ y: -4 }}>
      <Icon size={22} />
      <span>{label}</span>
      <strong>{value}</strong>
    </motion.article>
  );
}

function Dashboard({ data }) {
  return (
    <section className="view-grid">
      <div className="stats-row">
        <StatCard icon={Users} label="Active Employees" value={data?.employeeCount || 0} tone="green" />
        <StatCard icon={Building2} label="Departments" value={data?.departmentCount || 0} tone="blue" />
        <StatCard icon={BadgeIndianRupee} label="Total Net Payroll" value={formatMoney(data?.totalPayrollPaid)} tone="gold" />
        <StatCard icon={CalendarClock} label="Latest Run" value={data?.latestRun?.period_month || 'Pending'} tone="rose" />
      </div>

      <div className="section-head">
        <div>
          <p className="eyebrow">Recent Activity</p>
          <h2>Payslip Flow</h2>
        </div>
      </div>

      <div className="table-shell">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Code</th>
              <th>Month</th>
              <th>Net Pay</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(data?.recentPayslips || []).map((payslip) => (
              <tr key={payslip.id}>
                <td>{payslip.full_name}</td>
                <td>{payslip.employee_code}</td>
                <td>{payslip.period_month}</td>
                <td>{formatMoney(payslip.net_pay)}</td>
                <td><span className={`pill ${payslip.payment_status}`}>{payslip.payment_status}</span></td>
              </tr>
            ))}
            {!data?.recentPayslips?.length && (
              <tr><td colSpan="5" className="empty-cell">No payroll has been processed yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Employees({ employees, departments, canCreate, onCreated }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [viewMode, setViewMode] = useState('table');
  const [form, setForm] = useState({
    department_id: '',
    employee_code: '',
    full_name: '',
    designation: '',
    join_date: '',
    employment_type: 'full_time',
    bank_account: '',
    pan_number: ''
  });
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    await apiRequest('/employees', { method: 'POST', body: JSON.stringify(form) });
    setMessage('Employee created successfully.');
    setOpen(false);
    onCreated();
  }

  const filteredEmployees = useMemo(() => employees.filter((employee) => {
    const searchable = `${employee.full_name} ${employee.employee_code} ${employee.designation} ${employee.department_name}`.toLowerCase();
    const matchesQuery = searchable.includes(query.trim().toLowerCase());
    const matchesDepartment = department === 'all' || employee.department_name === department;
    return matchesQuery && matchesDepartment;
  }), [employees, query, department]);

  return (
    <section className="view-grid">
      <div className="section-head">
        <div>
          <p className="eyebrow">People</p>
          <h2>Employee Directory</h2>
          <span className="muted-line">{filteredEmployees.length} of {employees.length} employees shown</span>
        </div>
        {canCreate && (
          <button className="primary-button compact" onClick={() => setOpen(true)}>
            <Plus size={18} />
            Add Employee
          </button>
        )}
      </div>
      {message && <p className="success-text">{message}</p>}

      <div className="directory-toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search employee, code, role..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select value={department} onChange={(event) => setDepartment(event.target.value)} aria-label="Filter by department">
          <option value="all">All departments</option>
          {departments.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
        </select>
        <div className="segmented-control" aria-label="Directory view">
          <button className={viewMode === 'table' ? 'active' : ''} onClick={() => setViewMode('table')} type="button">
            <Table2 size={16} />
            Table
          </button>
          <button className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')} type="button">
            <Users size={16} />
            Cards
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="table-shell employee-table">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Code</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <div className="person-cell">
                      <span className="avatar small">{employee.full_name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
                      <strong>{employee.full_name}</strong>
                    </div>
                  </td>
                  <td>{employee.employee_code}</td>
                  <td>{employee.department_name}</td>
                  <td>{employee.designation}</td>
                  <td>{employee.employment_type.replace('_', ' ')}</td>
                  <td><span className={`pill ${employee.status}`}>{employee.status}</span></td>
                </tr>
              ))}
              {!filteredEmployees.length && <tr><td colSpan="6" className="empty-cell">No employees match the current filters.</td></tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="employee-grid">
          {filteredEmployees.map((employee) => (
            <motion.article className="employee-card" key={employee.id} layout whileHover={{ y: -3 }}>
              <div className="employee-card-top">
                <div className="avatar">{employee.full_name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</div>
                <span className={`pill ${employee.status}`}>{employee.status}</span>
              </div>
              <div>
                <h3>{employee.full_name}</h3>
                <p>{employee.designation}</p>
              </div>
              <dl>
                <div><dt>Code</dt><dd>{employee.employee_code}</dd></div>
                <div><dt>Department</dt><dd>{employee.department_name}</dd></div>
              </dl>
            </motion.article>
          ))}
          {!filteredEmployees.length && <div className="empty-state">No employees match the current filters.</div>}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form className="modal" onSubmit={submit} initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 16 }}>
              <div className="modal-head">
                <h3>Add Employee</h3>
                <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>
              <div className="form-grid">
                <input placeholder="Employee code" value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} required />
                <input placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
                <input placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} required />
                <input type="date" value={form.join_date} onChange={(e) => setForm({ ...form, join_date: e.target.value })} required />
                <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} required>
                  <option value="">Select department</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
                <select value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value })}>
                  <option value="full_time">Full time</option>
                  <option value="part_time">Part time</option>
                  <option value="contract">Contract</option>
                </select>
                <input placeholder="Bank account" value={form.bank_account} onChange={(e) => setForm({ ...form, bank_account: e.target.value })} required />
                <input placeholder="PAN number" value={form.pan_number} onChange={(e) => setForm({ ...form, pan_number: e.target.value })} required />
              </div>
              <button className="primary-button" type="submit"><CheckCircle2 size={18} /> Save Employee</button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Payroll({ payrollRuns, onProcessed }) {
  const [periodMonth, setPeriodMonth] = useState('2026-04');
  const [status, setStatus] = useState('');

  async function processPayroll() {
    setStatus('Processing payroll...');
    try {
      const response = await apiRequest('/payroll/process', {
        method: 'POST',
        body: JSON.stringify({ period_month: periodMonth })
      });
      setStatus(response.message);
      onProcessed();
    } catch (error) {
      setStatus(error.message);
    }
  }

  return (
    <section className="view-grid">
      <div className="process-panel">
        <div>
          <p className="eyebrow">Payroll Run</p>
          <h2>Process Monthly Salary</h2>
          <p>Calculates gross pay, deductions, tax, loss of pay, and net pay from attendance and salary components.</p>
        </div>
        <div className="payroll-actions">
          <input type="month" value={periodMonth} onChange={(event) => setPeriodMonth(event.target.value)} />
          <button className="primary-button" onClick={processPayroll}>
            <CircleDollarSign size={18} />
            Process
          </button>
        </div>
      </div>
      {status && <p className="success-text">{status}</p>}
      <div className="table-shell">
        <table>
          <thead><tr><th>Month</th><th>Processed By</th><th>Status</th><th>Processed At</th></tr></thead>
          <tbody>
            {payrollRuns.map((run) => (
              <tr key={run.id}>
                <td>{run.period_month}</td>
                <td>{run.processed_by_name}</td>
                <td><span className={`pill ${run.status}`}>{run.status}</span></td>
                <td>{new Date(run.processed_at).toLocaleString()}</td>
              </tr>
            ))}
            {!payrollRuns.length && <tr><td colSpan="4" className="empty-cell">No payroll runs yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Payslips({ payslips, canPay, onPaid }) {
  return (
    <section className="view-grid">
      <div className="section-head">
        <div>
          <p className="eyebrow">Payments</p>
          <h2>Payslips</h2>
        </div>
      </div>
      <div className="payslip-grid">
        {payslips.map((payslip) => (
          <motion.article className="payslip-card" key={payslip.id} whileHover={{ y: -4 }}>
            <div className="payslip-top">
              <div>
                <h3>{payslip.full_name}</h3>
                <p>{payslip.employee_code} · {payslip.period_month}</p>
              </div>
              <span className={`pill ${payslip.payment_status}`}>{payslip.payment_status}</span>
            </div>
            <div className="money-grid">
              <span>Gross <strong>{formatMoney(payslip.gross_pay)}</strong></span>
              <span>Deductions <strong>{formatMoney(payslip.total_deductions)}</strong></span>
              <span>Tax <strong>{formatMoney(payslip.tax_amount)}</strong></span>
              <span>Net <strong>{formatMoney(payslip.net_pay)}</strong></span>
            </div>
            {canPay && payslip.payment_status !== 'paid' && (
              <button className="secondary-button" onClick={async () => {
                await apiRequest(`/payroll/payslips/${payslip.id}/pay`, { method: 'PATCH' });
                onPaid();
              }}>
                <CheckCircle2 size={17} />
                Mark Paid
              </button>
            )}
          </motion.article>
        ))}
        {!payslips.length && <div className="empty-state">No payslips are available.</div>}
      </div>
    </section>
  );
}

function Departments({ departments }) {
  return (
    <section className="view-grid">
      <div className="section-head">
        <div>
          <p className="eyebrow">Organization</p>
          <h2>Departments</h2>
        </div>
      </div>
      <div className="department-grid">
        {departments.map((department) => (
          <motion.article className="department-card" key={department.id} whileHover={{ x: 4 }}>
            <Building2 size={22} />
            <div>
              <h3>{department.name}</h3>
              <p>{department.location}</p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

function Shell({ session, onLogout }) {
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState({
    dashboard: null,
    employees: [],
    departments: [],
    payrollRuns: [],
    payslips: []
  });
  const [loading, setLoading] = useState(true);

  const allowedNav = useMemo(
    () => navItems.filter((item) => item.roles.includes(session.user.role)),
    [session.user.role]
  );

  async function loadData() {
    setLoading(true);
    const canViewRuns = ['admin', 'hr_manager', 'payroll_officer'].includes(session.user.role);
    const [dashboard, employees, departments, payrollRuns, payslips] = await Promise.all([
      apiRequest('/dashboard'),
      apiRequest('/employees'),
      apiRequest('/departments'),
      canViewRuns ? apiRequest('/payroll/runs') : Promise.resolve([]),
      apiRequest('/payroll/payslips')
    ]);
    setData({ dashboard, employees, departments, payrollRuns, payslips });
    setLoading(false);
  }

  useEffect(() => {
    loadData().catch(() => setLoading(false));
  }, []);

  function chooseView(id) {
    setActiveView(id);
    setMobileOpen(false);
  }

  const content = {
    dashboard: <Dashboard data={data.dashboard} />,
    employees: (
      <Employees
        employees={data.employees}
        departments={data.departments}
        canCreate={['admin', 'hr_manager'].includes(session.user.role)}
        onCreated={loadData}
      />
    ),
    payroll: <Payroll payrollRuns={data.payrollRuns} onProcessed={loadData} />,
    payslips: <Payslips payslips={data.payslips} canPay={['admin', 'payroll_officer'].includes(session.user.role)} onPaid={loadData} />,
    departments: <Departments departments={data.departments} />
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="side-brand">
          <div className="brand-mark"><BadgeIndianRupee size={24} /></div>
          <div>
            <strong>Payroll</strong>
            <span>DBMS Suite</span>
          </div>
        </div>
        <nav>
          {allowedNav.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={activeView === item.id ? 'active' : ''} onClick={() => chooseView(item.id)}>
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div>
            <p className="eyebrow">Welcome back</p>
            <h1>{session.user.name}</h1>
          </div>
          <div className="top-actions">
            <span className="role-chip"><ShieldCheck size={16} /> {roleLabels[session.user.role]}</span>
            <button className="icon-button" aria-label="Logout" onClick={onLogout}><LogOut size={19} /></button>
          </div>
        </header>

        {loading ? (
          <div className="loading-state">Loading payroll workspace...</div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.main
              key={activeView}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25 }}
            >
              {content[activeView]}
            </motion.main>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(getStoredSession());

  function logout() {
    clearSession();
    setSession(null);
  }

  if (!session) {
    return <Login onLogin={setSession} />;
  }

  return <Shell session={session} onLogout={logout} />;
}
