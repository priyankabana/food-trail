import { ApiError } from '../utils/ApiError.js';

// Checks req.body against a zod schema before the controller runs.
// - Valid: req.body is replaced by the cleaned data (trimmed text, unknown fields removed).
// - Invalid: we reply 400 with one message per wrong field.
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new ApiError(400, 'Please check the highlighted fields', details);
  }

  req.body = result.data;
  next();
};
