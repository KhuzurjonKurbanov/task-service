import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';
import { UnauthorizedError } from './errors';

export interface JwtPayload {
  userId: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export class JwtUtil {
  static generateAccessToken(payload: JwtPayload): string {
    return jwt.sign(payload, jwtConfig.secret, {
      expiresIn: jwtConfig.expiresIn,
    });
  }

  static generateRefreshToken(payload: { userId: string }): string {
    return jwt.sign(payload, jwtConfig.refreshSecret, {
      expiresIn: jwtConfig.refreshExpiresIn,
    });
  }

  static verifyAccessToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, jwtConfig.secret) as JwtPayload;
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  static verifyRefreshToken(token: string): { userId: string } {
    try {
      return jwt.verify(token, jwtConfig.refreshSecret) as { userId: string };
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }

  static getTokenExpiryDate(expiresIn: string): Date {
    const now = new Date();
    const duration = this.parseDuration(expiresIn);
    return new Date(now.getTime() + duration);
  }

  private static parseDuration(duration: string): number {
    const units: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new Error('Invalid duration format');
    }

    const [, value, unit] = match;
    return parseInt(value) * units[unit];
  }
}
