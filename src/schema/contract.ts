import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

export const upsertSchema = z.object({
  // 合同编号：4101822210160001-HZ-001
  cont_no: z.string().trim().min(10, '合同编号不能为空'),

  // 合同金额
  cont_amount: z.number().optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 合同签订日期：2023-01-01
  sign_date: z.string().trim().optional(),

  // 项目编号(不能为空，但这里要 optional)
  proj_no: z.string().trim().optional(),

  // 项目名称(不能为空，但这里要 optional)
  proj_name: z.string().trim().optional(),

  // 施工公司名称(不能为空，但这里要 optional)
  company_name: z.string().trim().optional(),

  // 项目规模
  scale_desc: z.string().trim().optional(),
});

export type ContractUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ContractSelect = { id: true, updated_at: true };
