import { z } from 'zod';

export const updateTaskSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid task ID format'),
  }),
  body: z.object({
    title: z.string().min(3).max(255).optional(),
    description: z.string().max(1000).optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: z.coerce.date().optional(),
    isDone: z.boolean().optional(),
  }),
});

export type UpdateTaskDto = z.infer<typeof updateTaskSchema>['body'];
export type UpdateTaskParams = z.infer<typeof updateTaskSchema>['params'];
