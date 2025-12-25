import { Request, Response, NextFunction } from 'express';
import { TaskService } from './task.service';
import { CreateTaskDto } from '../../core/dtos/task/create-task.dto';
import { UpdateTaskDto, UpdateTaskParams } from '../../core/dtos/task/update-task.dto';
import { CompleteTaskParams } from '../../core/dtos/task/complete-task.dto';

const taskService = new TaskService();

export const createTask = async (
  req: Request<{}, {}, CreateTaskDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const task = await taskService.create(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      data: task.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // TODO temporary make hasAllAccess true
    const hasAllAccess = req.user!.permissions.includes('task:read:all');
    const result = await taskService.findAll(req.query as any, req.user!.id, true);
    res.status(200).json({
      success: true,
      data: result.data.map((task) => task.toJSON()),
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

export const getTask = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const hasAllAccess = req.user!.permissions.includes('task:read:all');
    const task = await taskService.findById(req.params.id, req.user!.id, hasAllAccess);
    res.status(200).json({
      success: true,
      data: task.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (
  req: Request<UpdateTaskParams, {}, UpdateTaskDto>,
  res: Response,
  next: NextFunction
) => {
  try {
    const hasAllAccess = req.user!.permissions.includes('task:update:all');
    const task = await taskService.update(
      req.params.id,
      req.body,
      req.user!.id,
      hasAllAccess
    );
    res.status(200).json({
      success: true,
      data: task.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const completeTask = async (
  req: Request<CompleteTaskParams>,
  res: Response,
  next: NextFunction
) => {
  try {
    const hasAllAccess = req.user!.permissions.includes('task:update:all');
    const task = await taskService.complete(req.params.id, req.user!.id, hasAllAccess);
    res.status(200).json({
      success: true,
      data: task.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const hasAllAccess = req.user!.permissions.includes('task:delete:all');
    await taskService.delete(req.params.id, req.user!.id, hasAllAccess);
    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const stats = await taskService.getUserTaskStats(req.user!.id);
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};
