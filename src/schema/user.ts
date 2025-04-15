import { z } from 'zod';

import type { Prisma } from '../client/prisma';

export const loginSchema = z.object({
  name: z.string({ required_error: '用户名长度4~20' }).trim().min(4).max(20),

  password: z.string({ required_error: '密码长度6~20' }).trim().min(6).max(20),
});

export type UserLogin = z.infer<typeof loginSchema>;

export const listSelect: Prisma.UserSelect = {
  id: true,
  name: true,
  role: true,
};

export const firstSelect: Prisma.UserSelect = {
  id: true,
  name: true,
  role: true,
};
