import { isSupabaseConfigured, supabase } from './supabase';
import { handleLocalApiRequest } from './localEngine';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function isLocalSessionActive() {
  try {
    const raw = localStorage.getItem('simplifyme_local_session_v1');
    return Boolean(raw && JSON.parse(raw)?.user);
  } catch {
    return false;
  }
}

async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function apiRequest(path, { method = 'GET', body = null, headers = {}, requireAuth = true } = {}) {
  // Use built-in client-side workspace engine whenever Supabase/backend isn't configured or user is in local/demo mode
  if (!isSupabaseConfigured || isLocalSessionActive()) {
    return handleLocalApiRequest(path, { method, body });
  }

  const token = requireAuth ? await getAccessToken() : null;
  if (requireAuth && !token) {
    throw new ApiError('Your session has expired or you are not signed in. Please log in to continue.', 401);
  }

  const requestHeaders = {
    ...headers,
  };
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }
  if (body && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Graceful local fallback if backend server is unreachable (e.g. static preview)
    return handleLocalApiRequest(path, { method, body });
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    payload = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.message ||
      `Request failed with status ${response.status}. Please try again.`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export async function getBackendHealth() {
  if (!isSupabaseConfigured || isLocalSessionActive()) {
    return handleLocalApiRequest('/api/health', { method: 'GET' });
  }
  try {
    return await apiRequest('/api/health', { requireAuth: false });
  } catch {
    return handleLocalApiRequest('/api/health', { method: 'GET' });
  }
}
