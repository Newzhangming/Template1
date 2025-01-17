import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

export const upsertSchema = z
  .object({
    // 合同编号：4101822210160001-HZ-001
    cont_no: z.string({ required_error: '合同编号不能为空' }).trim(),

    // 合同金额
    cont_amount: z.number().optional(),

    // 数据等级
    data_level: z.enum(['A', 'B', 'C', 'D']),

    // 合同签订日期：2023-01-01
    sign_date: z.string().trim().optional(),

    // 项目ID
    proj_id: z
      .string()
      .trim()
      .optional()
      .refine((val) => (val ? z.string().uuid().safeParse(val).success : true), { message: '如果填写了 proj_id，类型就必须是 UUID' }),

    // 项目编号
    proj_no: z.string().trim().optional(),

    // 项目名称(不能为空，但这里要 optional)
    proj_name: z.string().trim().optional(),

    // 公司ID
    company_id: z
      .string()
      .optional()
      .refine((val) => (val ? z.string().uuid().safeParse(val).success : true), { message: '如果填写了 company_id，类型就必须是 UUID' }),

    // 施工公司名称
    company_name: z.string().trim().optional(),

    // 项目规模
    scale_desc: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.company_id && !data.company_name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'company_id 和 company_name 不能同时为空',
        path: ['company_id', 'company_name'],
      });
    }
  });

export type ContractUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ContractSelect = { id: true, updated_at: true };
