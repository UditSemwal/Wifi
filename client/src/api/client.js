// Every request to the NetBill server goes through this file.
// Without VITE_API_URL: the local server while developing, and the website's own
// address when online (client and server share one Vercel project).
const DEFAULT_URL = import.meta.env.DEV ? 'http://localhost:4000' : window.location.origin;
const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_URL).replace(/\/+$/, '');
const TOKEN_KEY = 'netbill_token';
const SLOW_AFTER_MS = 3000;

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// The app listens to these events: "slow" (the free server is waking up)
// and "logout" (the login has expired).
export const apiEvents = new EventTarget();
let slowRequests = 0;

function watchSlowRequest() {
  let counted = false;
  const announce = () =>
    apiEvents.dispatchEvent(new CustomEvent('slow', { detail: slowRequests > 0 }));
  const timer = setTimeout(() => {
    counted = true;
    slowRequests += 1;
    announce();
  }, SLOW_AFTER_MS);
  return () => {
    clearTimeout(timer);
    if (counted) {
      slowRequests -= 1;
      announce();
    }
  };
}

async function send(path, { method = 'GET', body, params, signal } = {}) {
  const url = new URL(`${API_URL}/api${path}`);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }

  const token = tokenStore.get();
  const done = watchSlowRequest();
  let response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Cannot reach the server. Check your internet and try again.');
  } finally {
    done();
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && token) apiEvents.dispatchEvent(new Event('logout'));
    throw new ApiError(
      response.status,
      data.error ?? 'The server is not responding properly. Try again in a minute.',
      data.fields,
    );
  }
  return response;
}

async function json(path, options) {
  const response = await send(path, options);
  return response.status === 204 ? null : response.json();
}

export const api = {
  get: (path, params, signal) => json(path, { params, signal }),
  post: (path, body) => json(path, { method: 'POST', body }),
  put: (path, body) => json(path, { method: 'PUT', body }),
  delete: (path) => json(path, { method: 'DELETE' }),

  // Downloads need the login header, so a plain link would not work.
  async download(path, filename, params) {
    const blob = await (await send(path, { params })).blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};
