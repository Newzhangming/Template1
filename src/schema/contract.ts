import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

/*
const recordSchema = z.object({
  // 合同编号：4101822210160001-HZ-001
  cont_no: z.string().trim().min(10, '合同编号不能为空'),

  // 合同金额
  cont_amount: z.number().min(0).optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 合同签订日期：2023-01-01
  sign_date: z.string().trim().optional(),

  // 施工公司名称(不能为空，但这里要 optional)
  company_name: z.string().trim().optional(),

  // 统一社会信用代码(不能为空，但这里要 optional)
  social_credit_code: z.string().trim().optional(),

  // 项目规模
  scale_desc: z.string().trim().optional(),
});

export const upsertSchemaV2 = z.object({
  // 项目名称(不能为空，但这里要 optional)
  proj_name: z.string().trim().optional(),

  // 项目编号(不能为空，但这里要 optional)
  proj_no: z.string().trim().optional(),

  // 项目分类：房屋建筑工程
  proj_type: z.string().optional(),

  // 总面积：10000
  total_area: z.number(0).optional(),

  records: z.array(recordSchema).optional(),
});
*/

export const upsertSchema = z.object({
  // 项目名称(不能为空，但这里要 optional)
  proj_name: z.string().trim().optional(),

  // 施工公司名称(不能为空，但这里要 optional)
  company_name: z.string().trim().optional(),

  // 统一社会信用代码(不能为空，但这里要 optional)
  social_credit_code: z.string().trim().optional(),

  // 项目分类：房屋建筑工程
  proj_type: z.string().optional(),

  // 总面积：10000
  total_area: z.number().min(0).optional(),

  // 合同编号：4101822210160001-HZ-001
  cont_no: z.string().trim().min(10, '合同编号不能为空'),

  // 合同金额
  cont_amount: z.number().min(0).optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 合同签订日期：2023-01-01
  sign_date: z.string().trim().optional(),

  // 项目编号(不能为空，但这里要 optional)
  proj_no: z.string().trim().optional(),

  // 项目建设规模
  scale_desc: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),
});

// export type ContractUpsertV2 = z.infer<typeof upsertSchemaV2>;
export type ContractUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.Contract1Select = { id: true, updated_at: true };
