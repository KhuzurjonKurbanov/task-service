import { z } from 'zod';

/**
 * POST /tasks
 */
export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3),
  }),
});

/**
 * PATCH /tasks/:id/complete
 */
export const completeTaskSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

/**
 * DELETE /tasks/:id
 */
export const deleteTaskSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateTaskInput =
  z.infer<typeof createTaskSchema>['body'];
