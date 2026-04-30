const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export function getStoredSession() {
  const raw = localStorage.getItem('payroll_session');
  return raw ? JSON.parse(raw) : null;
}

export function storeSession(session) {
  localStorage.setItem('payroll_session', JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem('payroll_session');
}

export async function apiRequest(path, options = {}) {
  const session = getStoredSession();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...options.headers
    }
  });

  const contentType = response.headers.get('content-type');
  const data = contentType?.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed.');
  }

  return data;
}

