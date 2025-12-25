import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from '../../core/dtos/auth/register.dto';
import { LoginDto } from '../../core/dtos/auth/login.dto';
import { RefreshTokenDto } from '../../core/dtos/auth/refresh-token.dto';

const authService = new AuthService();

export const register = async (
  req: Request<{}, {}, RegisterDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request<{}, {}, LoginDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  req: Request<{}, {}, RefreshTokenDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await authService.refreshToken(req.body.refreshToken);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request<{}, {}, RefreshTokenDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    await authService.logout(req.body.refreshToken);
    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await authService.getProfile(req.user!.id);
    res.status(200).json({
      success: true,
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};
