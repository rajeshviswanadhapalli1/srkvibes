const LIVE_API = 'https://srkvibes-backend.onrender.com/api/v1';
const configured = process.env.REACT_APP_API_URL || '';
// A localhost address is only for the dev machine. The public site must call the live API.
const pointsAtLocal = !configured || configured.includes('localhost') || configured.includes('127.0.0.1');
const API = process.env.NODE_ENV === 'production' && pointsAtLocal ? LIVE_API : (configured || LIVE_API);

const KEYS = {
  user: { access: 'srk_user_access', refresh: 'srk_user_refresh' },
  admin: { access: 'srk_admin_access', refresh: 'srk_admin_refresh' },
};

export function getTokens(role) {
  return {
    access: localStorage.getItem(KEYS[role].access),
    refresh: localStorage.getItem(KEYS[role].refresh),
  };
}

export function setTokens(role, accessToken, refreshToken) {
  if (accessToken) localStorage.setItem(KEYS[role].access, accessToken);
  if (refreshToken) localStorage.setItem(KEYS[role].refresh, refreshToken);
}

export function clearTokens(role) {
  localStorage.removeItem(KEYS[role].access);
  localStorage.removeItem(KEYS[role].refresh);
}

async function parse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return data;
}

async function refreshRole(role) {
  const refreshToken = getTokens(role).refresh;
  if (!refreshToken) throw new Error('Please sign in again.');
  const data = await parse(await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  }));
  setTokens(role, data.accessToken, data.refreshToken);
  return data;
}

export async function api(path, { method = 'GET', body, role = 'public', form } = {}) {
  const headers = {};
  if (!form) headers['Content-Type'] = 'application/json';
  const tokenRole = role === 'public' ? null : role;
  if (tokenRole) {
    const access = getTokens(tokenRole).access;
    if (access) headers.Authorization = `Bearer ${access}`;
  }

  const send = () => fetch(`${API}${path}`, {
    method,
    headers,
    body: form || (body != null ? JSON.stringify(body) : undefined),
  });

  let response = await send();
  if (response.status === 401 && tokenRole && getTokens(tokenRole).refresh) {
    try {
      const refreshed = await refreshRole(tokenRole);
      headers.Authorization = `Bearer ${refreshed.accessToken}`;
      response = await send();
    } catch {
      clearTokens(tokenRole);
    }
  }
  return parse(response);
}

export async function downloadApi(path, filename) {
  const access = getTokens('admin').access;
  const response = await fetch(`${API}${path}`, {
    headers: access ? { Authorization: `Bearer ${access}` } : {},
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || 'Download failed');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export { API };
