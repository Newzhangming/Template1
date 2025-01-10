import type { Prisma } from '@prisma/client';
import { z } from 'zod';

export const upsertSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  social_credit_code: z.string({ required_error: 'social_credit_code is required' }).trim().length(18, 'social_credit_code cannot be empty'),

  // 企业角色
  role_type: z.string({ required_error: '企业角色(role_type)是必填项' }).trim(),

  // 资质类别
  cert_type: z.string({ required_error: '资质类别(cert_type)是必填项' }).trim(),

  // 资质证书编号
  cert_no: z.string().trim().optional(),

  // 资质证书名称
  cert_name: z.string().trim().optional(),

  // 发证日期
  cert_date: z.string().trim().optional(),

  // 发证有效期
  cert_expire: z.string().trim().optional(),

  // 发证机关
  cert_office: z.string().trim().optional(),
});

export const deleteSchema = z.object({
  id: z.string().uuid({ message: 'id is not a valid uuid' }),
});

export type CompanyUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.CompanySelect = {
  id: true,
  updated_at: true,
};
