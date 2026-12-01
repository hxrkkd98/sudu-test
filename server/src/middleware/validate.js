import { badRequest } from '../utils/httpError.js';

// Validates req.body / req.query / req.params against zod schemas.
// Parsed (trimmed, coerced) values are stored on `req.validated`, because Express 5 makes req.query read-only.
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const details = [];

  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (result.success) {
      validated[part] = result.data;
    } else {
      for (const issue of result.error.issues) {
        details.push({ field: issue.path.join('.') || part, message: issue.message });
      }
    }
  }

  if (details.length) return next(badRequest('Request validation failed', details));
  req.validated = validated;
  next();
};
