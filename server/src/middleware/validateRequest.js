import { ApiError } from '../utils/ApiError.js';

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'input',
    message: issue.message,
  }));
}

/**
 * Validates req.body against a Zod schema.
 */
export function validateRequest(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = formatZodIssues(result.error.issues);
      return next(new ApiError(400, errors[0]?.message || 'Validation failed', errors));
    }
    req.body = result.data;
    return next();
  };
}

/**
 * Validates req.query against a Zod schema.
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const errors = formatZodIssues(result.error.issues);
      return next(new ApiError(400, errors[0]?.message || 'Invalid query parameters', errors));
    }
    req.validatedQuery = result.data;
    return next();
  };
}

/**
 * Validates req.params against a Zod schema.
 */
export function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const errors = formatZodIssues(result.error.issues);
      return next(new ApiError(400, errors[0]?.message || 'Invalid URL parameters', errors));
    }
    req.params = result.data;
    return next();
  };
}
