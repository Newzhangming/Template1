import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

const recordSchema = z.object({
  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 项目实际造价
  actual_cost: z.number({ message: '项目实际造价金额不能为空' }).min(0),

  // 项目实际面积
  actual_area: z.number({ message: '项目实际面积不能为空' }).min(0),

  // 项目实际竣工验收备案日期
  af_date: z.string().trim().optional(),

  // 项目竣工验收备案编号
  af_no: z.string({ required_error: '项目竣工验收备案编号不能为空' }).trim(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim().optional(),
});

const managerSchema = z.object({
  // 施工公司名称
  company_name: z.string().trim().optional(),

  // 社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 项目经理姓名
  manager_name: z.string().trim().optional(),

  // 项目经理身份证号码
  id_card: z.string().trim().optional(),
});

const recordSchemaV3 = z.object({
  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 项目实际造价
  actual_cost: z.number({ message: '项目实际造价金额不能为空' }).min(0),

  // 项目实际面积
  actual_area: z.number({ message: '项目实际面积不能为空' }).min(0),

  // 项目实际竣工验收备案日期
  af_date: z.string().trim().optional(),

  // 项目竣工验收备案编号
  af_no: z.string({ required_error: '项目竣工验收备案编号不能为空' }).trim(),

  // 项目实际竣工验收备案建设规模
  scale_desc: z.string().trim().optional(),

  // 结构体系
  structure: z.string().trim().optional(),

  // 跨度（米）
  span: z.number().min(0).optional(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim().optional(),

  // 项目名称
  proj_name: z.string().trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string().trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目实际开工日期
  proj_start_date: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),

  managers: z.array(managerSchema).optional(),
});
export const upsertSchemaV3 = z.object({
  // 项目名称
  proj_name: z.string({ message: '项目名称不能为空' }).trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string({ required_error: '项目编号不能为空' }).trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 项目验收备案信息
  records: z.array(recordSchemaV3),
});
export type AcceptanceFilingUpsertV3 = z.infer<typeof upsertSchemaV3>;

const recordSchemaV2 = z.object({
  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  // 项目实际造价
  actual_cost: z.number({ message: '项目实际造价金额不能为空' }).min(0),

  // 项目实际面积
  actual_area: z.number({ message: '项目实际面积不能为空' }).min(0),

  // 项目实际竣工验收备案日期
  af_date: z.string().trim().optional(),

  // 项目竣工验收备案编号
  af_no: z.string({ required_error: '项目竣工验收备案编号不能为空' }).trim(),

  // 项目实际竣工验收备案建设规模
  scale_desc: z.string().trim().optional(),

  // 结构体系
  structure: z.string().trim().optional(),

  // 跨度（米）
  span: z.number().min(0).optional(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim().optional(),

  // 项目名称
  proj_name: z.string().trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string().trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 施工公司名称
  company_name: z.string().trim().optional(),

  // 社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 项目经理姓名
  manager_name: z.string().trim().optional(),

  // 项目经理身份证号码
  id_card: z.string().trim().optional(),

  // 项目实际开工日期
  proj_start_date: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),
});
export const upsertSchemaV2 = z.object({
  // 项目名称
  proj_name: z.string({ message: '项目名称不能为空' }).trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string({ required_error: '项目编号不能为空' }).trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 项目验收备案信息
  records: z.array(recordSchemaV2),
});
export type AcceptanceFilingUpsertV2 = z.infer<typeof upsertSchemaV2>;

export const upsertSchema = z.object({
  // 项目名称
  proj_name: z.string({ message: '项目名称不能为空' }).trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string({ required_error: '项目编号不能为空' }).trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 施工公司名称
  company_name: z.string().trim().optional(),

  // 社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 项目经理姓名
  manager_name: z.string().trim().optional(),

  // 项目经理身份证号码
  id_card: z.string().trim().optional(),

  // 项目实际开工日期
  proj_start_date: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),

  // 项目实际竣工验收备案建设规模
  scale_desc: z.string().trim().optional(),

  // 结构体系
  structure: z.string().trim().optional(),

  // 跨度（米）
  span: z.number().min(0).optional(),

  // 项目验收备案信息
  records: z.array(recordSchema),
});
export type AcceptanceFilingUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.AcceptanceFilingSelect = { id: true, updated_at: true };
