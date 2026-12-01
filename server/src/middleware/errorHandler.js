import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

const send = (res, status, code, message, details) =>
  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });

export function notFoundHandler(req, res) {
  send(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`);
}

// Central error handler: every error leaves the API as `{ error: { code, message, details? } }`.
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return send(res, err.status, err.code, err.message, err.details);
  }

  // Malformed JSON body (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // Prisma known request errors.
  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2025') return send(res, 404, 'NOT_FOUND', 'Resource not found');
    if (err.code === 'P2002') return send(res, 409, 'CONFLICT', 'Resource already exists');
  }
  if (err.name === 'PrismaClientValidationError') {
    return send(res, 400, 'VALIDATION_ERROR', 'Invalid data for database operation');
  }

  if (!config.isTest) console.error(err);
  send(res, 500, 'INTERNAL_ERROR', config.isProd ? 'Internal server error' : err.message);
}
