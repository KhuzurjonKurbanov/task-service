import { z } from 'zod';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(255),
    description: z.string().max(1000).optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    dueDate: z.coerce.date().optional(),
  }),
});

export type CreateTaskDto = z.infer<typeof createTaskSchema>['body'];
