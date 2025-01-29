import type { Prisma } from '@prisma/client';
import { z } from 'zod';

export const createSchema = z.object({
  proj_name: z.string().trim().min(3, '项目名称至少3个字'),

  proj_no: z.string().trim().optional(),
});

export const taskPatchSchema = z.object({
  proj_name: z.string().trim().min(3, '项目名称至少3个字'),

  proj_no: z.string().trim().optional(),

  proj_name_real: z.string().trim().optional(),

  proj_base: z.number({ message: '项目基本信息状态必须是整数' }).int().optional(),

  proj_wb: z.number({ message: '项目招投标信息状态必须是整数' }).int().optional(),

  proj_contract: z.number({ message: '项目合同登记状态必须是整数' }).int().optional(),

  proj_permit: z.number({ message: '项目施工许可状态必须是整数' }).int().optional(),

  proj_af: z.number({ message: '项目竣工验收备案状态必须是整数' }).int().optional(),

  rpa_account: z.string().trim().optional(),
});

export const updateSchema = z.object({
  // 注意：还要在 controller 里改
  action: z.enum(['up', 'down', 'reset']).optional(),
});

export type TaskCreate = z.infer<typeof createSchema>;
export type TaskPatch = z.infer<typeof taskPatchSchema>;
export type TaskUpdate = z.infer<typeof updateSchema>;

export const listSelect: Prisma.Task1Select = {
  id: true,
  proj_name: true,
  proj_no: true,
  proj_base: true,
  proj_wb: true,
  proj_contract: true,
  proj_permit: true,
  proj_af: true,
  status: true,
  sort: true,
  rpa_account: true,
  created_at: true,
  updated_at: true,
};
