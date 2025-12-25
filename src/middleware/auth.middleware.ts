import { Request, Response, NextFunction } from 'express';
import { JwtUtil } from '../utils/jwt.util';
import { UnauthorizedError } from '../utils/errors';

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = extractTokenFromHeader(req);

    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    const payload = JwtUtil.verifyAccessToken(token);

    req.user = {
      id: payload.userId,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions,
    };

    next();
  } catch (error) {
    next(error);
  }
};

function extractTokenFromHeader(req: Request): string | null {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');

  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
