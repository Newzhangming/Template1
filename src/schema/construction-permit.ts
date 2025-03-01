import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

const recordSchema = z.object({
  // 施工公司名称
  company_name: z.string({ required_error: '施工公司名称不能为空' }).trim(),

  // 社会信用代码
  social_credit_code: z.string({ required_error: '社会信用代码不能为空' }).trim().optional(),

  // 项目经理姓名
  manager_name: z.string({ required_error: '项目经理姓名不能为空' }).trim().optional(),

  // 项目经理身份证号码
  id_card: z.string({ required_error: '项目经理身份证号码不能为空' }).toUpperCase().trim().optional(),
});

export const upsertSchema = z.object({
  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 项目施工许可合同金额
  cp_amount: z.number({ message: '项目施工许可合同金额不能为空' }).min(0),

  // 项目施工面积
  cp_area: z.number({ message: '项目施工面积不能为空' }).min(0),

  // 发放项目施工许可证日期
  cp_date: z.string().trim().optional(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim().min(20, { message: '项目施工许可证编号至少20个字符' }),

  // 项目名称
  proj_name: z.string().trim().optional(),

  // 项目编号
  proj_no: z.string({ required_error: '项目编号不能为空' }).trim().optional(),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),

  // 建设规模
  scale_desc: z.string().trim().optional(),

  // 跨度（米）
  span: z.number().min(0).optional(),

  // 项目相关企业、人员
  records: z.array(recordSchema),
});

export type ConstructionPermitUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ConstructionPermitSelect = { id: true, updated_at: true };
