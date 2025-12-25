import { z } from 'zod';

/**
 * POST /users
 */
export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

/**
 * PUT /users/:id
 */
export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    email: z.string().email().optional(),
  }),
});

export type CreateUserInput =
  z.infer<typeof createUserSchema>['body'];

export type UpdateUserInput =
  z.infer<typeof updateUserSchema>['body'];
