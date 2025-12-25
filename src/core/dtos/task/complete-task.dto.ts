import { z } from 'zod';

export const completeTaskSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid task ID format'),
  }),
});

export type CompleteTaskParams = z.infer<typeof completeTaskSchema>['params'];
