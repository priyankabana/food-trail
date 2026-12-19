import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Every error in the app ends up here and is sent back in the same shape:
//   { "error": { "message": "...", "details": [ { "field": "...", "message": "..." } ] } }
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    // A database rule was broken, e.g. closing time before opening time
    status = 400;
    message = 'Please check the highlighted fields';
    details = Object.values(err.errors).map((e) => ({
      field: e.path.split('.').pop(),
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    // e.g. /api/trails/abc where "abc" is not a valid id
    status = 400;
    message = 'Invalid id';
  } else if (err.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  } else if (err.code === 11000) {
    // Two sign-ups with the same email at the same moment
    status = 409;
    message = 'This email is already registered';
  }

  // An unexpected crash: log it for us, but do not show its internal message to users.
  // (Errors we create ourselves with ApiError, like 502 "map search is down", keep their message.)
  if (status === 500 && !(err instanceof ApiError)) {
    console.error(err);
    message = 'Something went wrong on our side. Please try again';
  }

  res.status(status).json({ error: { message, ...(details && { details }) } });
}
