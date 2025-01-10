import { z } from "zod";

import type { Prisma } from "../client/prisma.ts";

export const upsertSchema = z.object({
  // 数据等级
  data_level: z.enum(["A", "B", "C", "D"]),

  // 项目施工许可合同金额
  cp_amount: z.number({ message: '项目施工许可合同金额不能为空' }).min(0),

  // 项目施工面积
  cp_area: z.number({ message: '项目施工面积不能为空' }).min(0),

  // 发放项目施工许可证日期
  cp_date: z.string().trim().optional(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim(),

  // 施工公司ID
  company_id: z.string().trim().optional().refine((val) => val ? z.string().uuid().safeParse(val).success : true,
    { message: '如果填写了 company_id，类型就必须是 UUID' }),

  // 项目ID
  proj_id: z.string().trim().optional().refine((val) => val ? z.string().uuid().safeParse(val).success : true,
    { message: '如果填写了 proj_id，类型就必须是 UUID' }),

  // 项目编号
  proj_no: z.string().trim().optional(),

  // 施工公司名称
  company_name: z.string().trim().optional(),
}).superRefine((data, ctx) => {
  if (!data.company_id && !data.company_name) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'company_id 和 company_name 不能同时为空',
      path: ['company_id', 'company_name'],
    });
  }
});

export type ConstructionPermitUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ConstructionPermitSelect = { id: true, updated_at: true, };

