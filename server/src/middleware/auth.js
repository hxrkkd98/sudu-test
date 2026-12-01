import { verifyAccessToken } from '../utils/tokens.js';
import { unauthorized } from '../utils/httpError.js';

// Requires `Authorization: Bearer <accessToken>` and sets req.user.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized());

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: Number(payload.sub), email: payload.email };
    next();
  } catch {
    next(unauthorized('Invalid or expired token'));
  }
}
