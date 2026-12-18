/**
 * Access tokens are kept in memory only. In HTTP mode the backend is expected
 * to issue the refresh token as a Secure, HttpOnly, SameSite cookie scoped to
 * `/api/v1/auth`, so JavaScript never sees it (XSS cannot steal it).
 */
let accessToken: string | null = null;
const listeners = new Set<(token: string | null) => void>();

export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) {
    accessToken = token;
    listeners.forEach((fn) => fn(token));
  },
  subscribe(fn: (token: string | null) => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
