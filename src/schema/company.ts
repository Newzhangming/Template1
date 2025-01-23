import type { Prisma } from '@prisma/client';
import { z } from 'zod';

const recordSchema = z.object({
  // 资质类别
  cert_type: z.string().trim(),

  // 资质证书编号
  cert_no: z.string().trim(),

  // 资质证书名称
  cert_name: z.string().trim(),

  // 发证日期
  cert_date: z.string().trim().optional(),

  // 发证有效期
  cert_expire: z.string().trim().optional(),

  // 发证机关
  cert_office: z.string().trim().optional(),
});

export const upsertSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  // 统一社会信用代码
  social_credit_code: z.string({ required_error: 'social_credit_code is required' }).trim().optional(),

  // 企业角色
  role_type: z.string({ required_error: '企业角色(role_type)是必填项' }).trim().optional(),

  records: z.array(recordSchema).optional(),
});

export const IdSchema = z.object({
  id: z.string().uuid({ message: 'ID 必须是有效的 UUID' }),
});

export const deleteSchema = z.object({
  id: z.string().uuid({ message: 'id is not a valid uuid' }),
});

export type CompanyUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.CompanySelect = {
  id: true,
  name: true,
  role_type: true,
  social_credit_code: true,
  cert_name: true,
  cert_type: true,
  cert_date: true,
  cert_expire: true,
  cert_no: true,
  cert_office: true,
  updated_at: true,
  managers: {
    select: {
      manager: {
        select: {
          name: true,
          id_card: true,
        },
      },
    },
  },
};

export const firstSelect: Prisma.CompanySelect = {
  id: true,
  name: true,
  social_credit_code: true,
  cert_no: true,
  role_type: true,
  cert_name: true,
  cert_type: true,
  cert_date: true,
  cert_expire: true,
  cert_office: true,
  updated_at: true,
  managers: {
    select: {
      manager: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
};

export const upsertSelect: Prisma.CompanySelect = {
  id: true,
  updated_at: true,
};
