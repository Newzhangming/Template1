import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

export const upsertSchema = z.object({
  // 招标类型：施工、设计、监理、其他
  tender_type: z.string({ required_error: '招标类型分类是必填项' }).trim().max(6),
  // 数据等级：A、B、C、D
  data_level: z.enum(['A', 'B', 'C', 'D']),
  // 中标日期：2023-01-01
  wb_date: z.string().trim().optional(),
  // 中标金额
  wb_amount: z.number().min(0).optional(),
  // 中标编号：3710811801310101-BD-001
  wb_no: z.string({ required_error: '中标编号是必填项' }).trim(),

  // 项目名称
  proj_name: z.string().trim().optional(),

  // 项目编号
  proj_no: z.string().trim().optional(),

  // 项目分类：房屋建筑工程
  proj_type: z.string().optional(),

  // 总面积：10000
  total_area: z.number().min(0).optional(),

  // 项目经理姓名
  manager_name: z.string().trim().optional(),

  // 项目经理身份证
  manager_id_card: z.string().trim().toUpperCase().optional(),

  // 施工公司名称
  company_name: z.string().trim().optional(),

  // 施工公司社会信用代码
  social_credit_code: z.string().trim().optional(),

  // 企业角色
  role_type: z.string().trim().optional(),

  // 项目规模
  scale_desc: z.string().trim().optional(),

  // 数据来源：历史业绩补录、业务办理或--
  data_from: z.string().trim().optional(),
});

export type WinningBidderUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.WinningBidderSelect = {
  id: true,
};
