// JWT helpers.
// - Access token: short-lived, returned in the JSON body, sent by the client as `Authorization: Bearer`.
//   (Header-based so it works when the SPA and API are on different *.onrender.com sites.)
// - Refresh token: long-lived, HttpOnly cookie scoped to /api/auth, rotated on every refresh.
import jwt from 'jsonwebtoken';
import ms from 'ms';
import { config } from '../config.js';

export const REFRESH_COOKIE = 'refresh_token';
const REFRESH_PATH = '/api/auth';

// In production the SPA and API are cross-site, so the cookie must be SameSite=None; Secure.
const refreshCookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: config.isProd ? 'none' : 'lax',
  path: REFRESH_PATH,
};

export function signAccessToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpires,
  });
}

export function signRefreshToken(user) {
  return jwt.sign({ sub: String(user.id), tv: user.tokenVersion }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpires,
  });
}

export const verifyAccessToken = (token) => jwt.verify(token, config.jwt.accessSecret);
export const verifyRefreshToken = (token) => jwt.verify(token, config.jwt.refreshSecret);

export function setRefreshCookie(res, user) {
  res.cookie(REFRESH_COOKIE, signRefreshToken(user), {
    ...refreshCookieOptions,
    maxAge: ms(config.jwt.refreshExpires),
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
}
