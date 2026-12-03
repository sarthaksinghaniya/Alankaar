const API_BASE = '';

export function getToken() {
  return localStorage.getItem('alankaar_admin_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('alankaar_admin_token', token);
  } else {
    localStorage.removeItem('alankaar_admin_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.responseType === 'blob') {
    if (!res.ok) {
      let msg = 'Request failed';
      try {
        const j = await res.json();
        msg = j.detail || msg;
      } catch {}
      throw new Error(msg);
    }
    return res.blob();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || data.message || `Request failed (${res.status})`);
  }
  return data;
}
