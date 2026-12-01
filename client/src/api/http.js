// Thin fetch wrapper used by every store.
// - Adds `Authorization: Bearer <accessToken>` and sends cookies (refresh token).
// - 60s timeout + one automatic retry for GETs: Render free services can take ~1 min to wake up.
// - Reports "slow" requests so the UI can show a "waking up the server" banner.
// - On 401, tries one silent token refresh, then replays the request.

/** Normalises VITE_API_BASE_URL: accepts "/api", "https://host/api" or a bare "host". */
export function resolveBaseUrl(raw) {
  let url = (raw ?? '').trim() || '/api';
  if (!url.startsWith('/') && !/^https?:\/\//.test(url)) url = `https://${url}`;
  url = url.replace(/\/+$/, '');
  if (!url.endsWith('/api')) url += '/api';
  return url;
}

const BASE_URL = resolveBaseUrl(import.meta.env.VITE_API_BASE_URL);
const TIMEOUT_MS = 60_000;
const SLOW_AFTER_MS = 2_500;

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details ?? [];
  }
}

// Wiring set by the auth store / app shell (avoids circular imports).
const hooks = {
  getToken: () => null,
  refresh: async () => false,
  onUnauthorized: () => {},
  onSlowChange: () => {},
};
export const configureHttp = (overrides) => Object.assign(hooks, overrides);

let pendingSlow = 0;
const markSlow = (delta) => {
  pendingSlow += delta;
  hooks.onSlowChange(pendingSlow > 0);
};

async function rawFetch(method, path, { body, query } = {}) {
  const url = new URL(BASE_URL + path, window.location.origin);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = hooks.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let slow = false;
  const slowTimer = setTimeout(() => {
    slow = true;
    markSlow(1);
  }, SLOW_AFTER_MS);

  try {
    return await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
    clearTimeout(slowTimer);
    if (slow) markSlow(-1);
  }
}

async function toApiError(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* non-JSON error body */
  }
  const e = payload?.error ?? {};
  return new ApiError(res.status, e.code ?? 'HTTP_ERROR', e.message ?? `Request failed (${res.status})`, e.details);
}

export async function request(method, path, options = {}) {
  const { retry = method === 'GET' ? 1 : 0, skipAuthRefresh = false } = options;

  let res;
  try {
    res = await rawFetch(method, path, options);
  } catch (err) {
    // Network error or timeout. Only GETs are retried, so an order is never created twice.
    if (retry > 0) return request(method, path, { ...options, retry: retry - 1 });
    const timedOut = err?.name === 'AbortError';
    throw new ApiError(0, timedOut ? 'TIMEOUT' : 'NETWORK_ERROR', timedOut
      ? 'The server took too long to respond. Please try again.'
      : 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 401 && !skipAuthRefresh) {
    if (await hooks.refresh()) return request(method, path, { ...options, skipAuthRefresh: true });
    hooks.onUnauthorized();
  }
  if (!res.ok) throw await toApiError(res);

  const data = res.status === 204 ? null : await res.json();
  return { data, headers: res.headers };
}

export const api = {
  get: (path, query, opts) => request('GET', path, { ...opts, query }),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
};
