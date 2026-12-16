
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = 'Bad request', code = 'BAD_REQUEST', details?: unknown) {
    return new AppError(400, code, message, details);
  }
  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
    return new AppError(401, code, message);
  }
  static forbidden(message = 'You do not have permission to do this', code = 'FORBIDDEN') {
    return new AppError(403, code, message);
  }
  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new AppError(404, code, message);
  }
  static conflict(message = 'Conflict', code = 'CONFLICT', details?: unknown) {
    return new AppError(409, code, message, details);
  }
  static unprocessable(message = 'Unprocessable entity', code = 'UNPROCESSABLE', details?: unknown) {
    return new AppError(422, code, message, details);
  }
  static tooMany(message = 'Too many requests, please try again later', code = 'RATE_LIMITED') {
    return new AppError(429, code, message);
  }
}
