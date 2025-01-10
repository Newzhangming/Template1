import { z } from "zod";

import type { Prisma } from "../client/prisma.ts";

export const upsertSchema = z.object({
  // 数据等级
  data_level: z.enum(["A", "B", "C", "D"]),

  // 项目实际造价
  actual_cost: z.number({ message: '项目实际造价金额不能为空' }).min(0),

  // 项目实际面积
  actual_area: z.number({ message: '项目实际面积不能为空' }).min(0),

  // 项目实际开工日期
  proj_start_date: z.string().trim().optional(),

  // 项目实际竣工验收备案日期
  af_date: z.string().trim().optional(),

  // 项目竣工验收备案编号
  af_no: z.string({ required_error: '项目竣工验收备案编号不能为空' }).trim(),

  // 项目施工许可证编号
  cp_no: z.string({ required_error: '项目施工许可证编号不能为空' }).trim(),

  // 项目名称
  proj_name: z.string().trim().optional(),

  // 施工公司名称
  company_name: z.string().trim().optional(),

  // 项目建设规模
  scale_desc: z.string().trim().optional(),
});

export type AcceptanceFilingUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.AcceptanceFilingSelect = { id: true, updated_at: true, };

