import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { requirePermission } from '../../middleware/permission.middleware';
import { createUserSchema } from '../../core/dtos/user/create-user.dto';
import { updateUserSchema } from '../../core/dtos/user/update-user.dto';
import { userQuerySchema } from '../../core/dtos/user/user-query.dto';
import {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
} from './user.controller';

const router = Router();

router.post(
  '/',
  authenticate,
  requirePermission('user:create'),
  validate(createUserSchema),
  createUser
);

router.get(
  '/',
  authenticate,
  requirePermission('user:read:all'),
  validate(userQuerySchema),
  getUsers
);

router.get(
  '/:id',
  authenticate,
  getUser
);

router.put(
  '/:id',
  authenticate,
  validate(updateUserSchema),
  updateUser
);

router.delete(
  '/:id',
  authenticate,
  requirePermission('user:delete'),
  deleteUser
);

export default router;
