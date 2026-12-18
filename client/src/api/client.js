// The only place that talks to the server. Pages call api.get / api.post / ...
// and get back the parsed JSON body (e.g. { data, page, total }).
const BASE_URL = `${import.meta.env.VITE_API_URL || ''}/api/v1`;
const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Every failed request becomes one of these, so callers only need one catch shape.
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(method, path, body) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  }

  if (res.status === 204) return null;
  const json = await res.json().catch(() => null);

  if (!res.ok) {
    // A 401 while we hold a token means it expired: log out. (A failed login has no token yet.)
    if (res.status === 401 && getToken()) {
      clearToken();
      window.location.assign('/login');
    }
    const error = json?.error;
    throw new ApiError(res.status, error?.code, error?.message || 'Request failed', error?.details);
  }
  return json;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
