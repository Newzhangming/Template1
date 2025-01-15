import type { Prisma } from '@prisma/client';
import { z } from 'zod';

export const createSchema = z.object({
  proj_name: z.string({ required_error: '项目名称是必填项' }).trim().min(3, '项目名称至少3个字'),
});

export const taskDeleteSchema = z.object({
  id: z.string({ required_error: '项目ID是必填项' }).trim(),
});

export type TaskCreate = z.infer<typeof createSchema>;

export const listSelect: Prisma.Task1Select = { id: true, proj_name: true, status: true, updated_at: true };
