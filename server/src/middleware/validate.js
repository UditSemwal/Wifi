import { AppError } from '../utils/errors.js';

// Checks req.body, req.query or req.params and puts clean values in req.valid.
// Example: validate({ params: idParams, body: customerBody })
export const validate = (schemas) => (req, _res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        fields[issue.path.join('.') || part] ??= issue.message;
      }
      throw new AppError(400, Object.values(fields)[0], fields);
    }
    req.valid[part] = result.data;
  }
  next();
};
