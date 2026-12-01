import * as authService from '../services/auth.service.js';
import { REFRESH_COOKIE, clearRefreshCookie, setRefreshCookie } from '../utils/tokens.js';

// Each auth success returns `{ user, accessToken }` and (re)sets the HttpOnly refresh cookie.
const respondWithSession = (res, { user, accessToken }, status = 200) => {
  setRefreshCookie(res, user);
  res.status(status).json({ user: authService.toPublicUser(user), accessToken });
};

export async function register(req, res) {
  respondWithSession(res, await authService.register(req.validated.body), 201);
}

export async function login(req, res) {
  respondWithSession(res, await authService.login(req.validated.body));
}

export async function refresh(req, res) {
  try {
    respondWithSession(res, await authService.refresh(req.cookies?.[REFRESH_COOKIE]));
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
}

export function logout(req, res) {
  clearRefreshCookie(res);
  res.json({ ok: true });
}

export async function logoutAll(req, res) {
  await authService.revokeAllSessions(req.user.id);
  clearRefreshCookie(res);
  res.json({ ok: true });
}

export async function me(req, res) {
  res.json({ user: await authService.getUser(req.user.id) });
}
