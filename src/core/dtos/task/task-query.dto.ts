import { z } from 'zod';

export const taskQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().optional(),
    isDone: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    userId: z.string().uuid().optional(),
    sortBy: z.enum(['createdAt', 'title', 'dueDate', 'priority']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export type TaskQueryDto = z.infer<typeof taskQuerySchema>['query'];
