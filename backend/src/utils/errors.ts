export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    code = 'APP_ERROR',
    details?: unknown,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const BadRequest = (msg: string, details?: unknown) =>
  new AppError(400, msg, 'BAD_REQUEST', details);
export const Unauthorized = (msg = 'Unauthorized') =>
  new AppError(401, msg, 'UNAUTHORIZED');
export const Forbidden = (msg = 'Forbidden') =>
  new AppError(403, msg, 'FORBIDDEN');
export const NotFound = (msg = 'Resource not found') =>
  new AppError(404, msg, 'NOT_FOUND');
export const Conflict = (msg: string) => new AppError(409, msg, 'CONFLICT');
export const PayloadTooLarge = (msg: string) =>
  new AppError(413, msg, 'PAYLOAD_TOO_LARGE');
export const UnsupportedMediaType = (msg: string) =>
  new AppError(415, msg, 'UNSUPPORTED_MEDIA_TYPE');
