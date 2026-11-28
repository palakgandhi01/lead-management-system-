const API_BASE = import.meta.env.VITE_API_URL || '/api';

let authToken = localStorage.getItem('leadflow_token') || '';
let onUnauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token || '';
  if (token) {
    localStorage.setItem('leadflow_token', token);
  } else {
    localStorage.removeItem('leadflow_token');
  }
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'ERROR', details = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(endpoint, { method = 'GET', body, skipAuthRedirect = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    const errObj = payload?.error || {};
    throw new ApiError(errObj.message || `Request failed (${response.status})`, {
      status: response.status,
      code: errObj.code || 'HTTP_ERROR',
      details: errObj.details || null,
    });
  }

  return payload;
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: credentials, skipAuthRedirect: true }),
  register: (data) =>
    request('/auth/register', { method: 'POST', body: data, skipAuthRedirect: true }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const leadsApi = {
  list: ({ search = '', status = 'All', source = 'All', sortBy = 'createdAt', sortOrder = 'desc' } = {}) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'All') params.set('status', status);
    if (source && source !== 'All') params.set('source', source);
    if (sortBy) params.set('sortBy', sortBy);
    if (sortOrder) params.set('sortOrder', sortOrder);
    const qs = params.toString();
    return request(`/leads${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => request(`/leads/${id}`),
  create: (data) => request('/leads', { method: 'POST', body: data }),
  update: (id, data) => request(`/leads/${id}`, { method: 'PUT', body: data }),
  updateStatus: (id, status) => request(`/leads/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => request(`/leads/${id}`, { method: 'DELETE' }),
  addFollowUp: (leadId, data) => request(`/leads/${leadId}/follow-ups`, { method: 'POST', body: data }),
  toggleFollowUp: (leadId, followUpId, completed) =>
    request(`/leads/${leadId}/follow-ups/${followUpId}`, { method: 'PATCH', body: { completed } }),
};
