import { Request, Response, NextFunction } from 'express';
import { UserService } from './user.service';
import { CreateUserDto } from '../../core/dtos/user/create-user.dto';
import { UpdateUserDto, UpdateUserParams } from '../../core/dtos/user/update-user.dto';

const userService = new UserService();

export const createUser = async (
  req: Request<{}, {}, CreateUserDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await userService.create(req.body);
    res.status(201).json({
      success: true,
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await userService.findAll(req.query as any);
    res.status(200).json({
      success: true,
      data: result.data.map((user) => user.toJSON()),
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

export const getUser = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await userService.findById(req.params.id);
    res.status(200).json({
      success: true,
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (
  req: Request<UpdateUserParams, {}, UpdateUserDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await userService.update(
      req.params.id,
      req.body,
      req.user!.id
    );
    res.status(200).json({
      success: true,
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    await userService.delete(req.params.id);
    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
