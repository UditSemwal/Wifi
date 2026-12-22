import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

// Allows the request only with a valid "Authorization: Bearer <token>" header.
export function requireAdmin(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Please log in.');

  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    // Changing ADMIN_EMAIL also ends old sessions.
    if (payload.sub !== env.ADMIN_EMAIL) throw new Error('Unknown admin');
    req.admin = { email: payload.sub };
  } catch {
    throw new AppError(401, 'Your session has ended. Please log in again.');
  }
  next();
}
