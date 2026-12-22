import { AppError } from '../utils/errors.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'This address does not exist.'));
}

// Express recognises error handlers by their four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, fields: err.fields });
  }
  // Broken JSON or a body that is too large (raised by express.json).
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(err.status).json({ error: 'The request could not be read.' });
  }

  console.error(`${req.method} ${req.path}`, err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
}
