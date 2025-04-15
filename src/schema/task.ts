import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

export const createManySchema = z.object({
  proj_name: z.string().array().min(1, '至少选择一个项目'),
});

export const createSchema = z.object({
  proj_name: z.string().trim().min(2, '项目名称至少2个汉字'),

  proj_no: z.string().trim().optional(),

  status: z.string().trim().optional(),
});

export const taskPatchSchema = z.object({
  proj_name: z.string().trim().min(2, '项目名称至少2个汉字'),

  proj_no: z.string().trim().optional(),

  source_id: z.string().trim().optional(),

  proj_name_real: z.string().trim().optional(),

  proj_base: z.number({ message: '项目基本信息状态必须是整数' }).int().optional(),

  proj_wb: z.number({ message: '项目招投标信息状态必须是整数' }).int().optional(),

  proj_contract: z.number({ message: '项目合同登记状态必须是整数' }).int().optional(),

  proj_permit: z.number({ message: '项目施工许可状态必须是整数' }).int().optional(),

  proj_af: z.number({ message: '项目竣工验收备案状态必须是整数' }).int().optional(),

  proj_wb_m: z.number({ message: '项目招投标信息记录是否为多条的值必须是整数' }).int().optional(),

  proj_contract_m: z.number({ message: '项目合同登记是否为多条的值必须是整数' }).int().optional(),

  proj_permit_m: z.number({ message: '项目施工许可是否为多条的值必须是整数' }).int().optional(),

  proj_af_m: z.number({ message: '项目竣工验收备案是否为多条的值必须是整数' }).int().optional(),

  rpa_account: z.string().trim().optional(),
});

export const updateSchema = z.object({
  // 注意：还要在 controller 里改
  action: z.enum(['up', 'down', 'reset']).optional(),

  proj_name: z.string().trim().optional(),

  proj_no: z.string().trim().optional(),

  sort: z.number().min(-100).max(3000).optional(),

  status: z.enum(['未开始', '采集中', '已采完']).optional(),
});

export type TaskCreate = z.infer<typeof createSchema>;
export type TaskCreateMany = z.infer<typeof createManySchema>;
export type TaskPatch = z.infer<typeof taskPatchSchema>;
export type TaskUpdate = z.infer<typeof updateSchema>;

export const listSelect: Prisma.TaskSelect = {
  id: true,
  proj_name: true,
  proj_no: true,
  proj_base: true,
  proj_wb: true,
  proj_contract: true,
  proj_permit: true,
  proj_af: true,
  proj_wb_m: true,
  proj_contract_m: true,
  proj_permit_m: true,
  proj_af_m: true,
  status: true,
  sort: true,
  rpa_account: true,
  created_at: true,
  updated_at: true,
};
