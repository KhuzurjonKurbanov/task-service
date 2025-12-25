import { Request, Response, NextFunction } from 'express';
import { AppError } from './errors';

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Business errors
  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json({ message: err.message });
  }

  // Prisma errors (basic)
  if (err instanceof Error) {
    return res.status(500).json({
      message: 'Internal server error',
    });
  }

  return res.status(500).json({
    message: 'Unknown error',
  });
};
