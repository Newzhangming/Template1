import { z } from 'zod';

const recordSchema = z.object({
  // 项目经理姓名
  manager_name: z.string().trim(),

  // 项目经理身份证号码
  manager_id_card: z.string().trim().toUpperCase().optional(),

  // 本人在工程中所起作用
  proj_role: z.string().trim().optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),
});

export const upsertSchemaV2 = z.object({
  // 项目名称
  proj_name: z.string().trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string().trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 业绩记录编号
  kpi_no: z.string().trim(),

  // 施工公司名称
  company_name: z.string({ message: '施工单位名称不能为空' }).trim(),

  // 社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 业绩类型：施工、设计、监理、其他
  kpi_type: z.string().trim().optional(),

  // 工作开始时间
  start_date: z.string().trim().optional(),

  // 工作结束时间
  end_date: z.string().trim().optional(),

  // 工程项目规模等级及详细技术指标
  kpi_desc: z.string().trim().optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),

  records: z.array(recordSchema).optional(),
});

export const upsertSchema = z.object({
  // 项目名称
  proj_name: z.string().trim().min(2, { message: '项目名称不能少于2个汉字' }),

  // 项目编号
  proj_no: z.string().trim().min(10, { message: '项目编号不能少于10个字符' }),

  // 项目总面积
  total_area: z.number().min(0).optional(),

  // 项目类型
  proj_type: z.string().trim().optional(),

  // 业绩记录编号
  kpi_no: z.string().trim(),

  // 施工公司名称
  company_name: z.string({ message: '施工单位名称不能为空' }).trim(),

  // 社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 项目经理姓名
  manager_name: z.string().trim().optional(),

  // 项目经理身份证号码
  manager_id_card: z.string().trim().toUpperCase().optional(),

  // 业绩类型：施工、设计、监理、其他
  kpi_type: z.string().trim().optional(),

  // 工作开始时间
  start_date: z.string().trim().optional(),

  // 工作结束时间
  end_date: z.string().trim().optional(),

  // 工程项目规模等级及详细技术指标
  kpi_desc: z.string().trim().optional(),

  // 数据等级
  data_level: z.enum(['A', 'B', 'C', 'D']),
});

export type ProjectTechKpiUpsert = z.infer<typeof upsertSchema>;
export type ProjectTechKpiUpsertV2 = z.infer<typeof upsertSchemaV2>;
