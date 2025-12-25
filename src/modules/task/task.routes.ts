import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { createTaskSchema } from '../../core/dtos/task/create-task.dto';
import { updateTaskSchema } from '../../core/dtos/task/update-task.dto';
import { completeTaskSchema } from '../../core/dtos/task/complete-task.dto';
import { taskQuerySchema } from '../../core/dtos/task/task-query.dto';
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  completeTask,
  deleteTask,
  getTaskStats,
} from './task.controller';

const router = Router();

router.post(
  '/',
  authenticate,
  validate(createTaskSchema),
  createTask
);

router.get(
  '/',
  authenticate,
  validate(taskQuerySchema),
  getTasks
);

router.get(
  '/stats',
  authenticate,
  getTaskStats
);

router.get(
  '/:id',
  authenticate,
  getTask
);

router.put(
  '/:id',
  authenticate,
  validate(updateTaskSchema),
  updateTask
);

router.patch(
  '/:id/complete',
  authenticate,
  validate(completeTaskSchema),
  completeTask
);

router.delete(
  '/:id',
  authenticate,
  deleteTask
);

export default router;
