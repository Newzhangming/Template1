import { z } from 'zod';

import type { Prisma } from '../client/prisma';
import { uuidRegex } from './common.ts';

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

export const updateSchema = z.object({
  name: z.string({ required_error: '企业名称是必填项' }).trim().min(6, '企业名称至少6个汉字'),

  // 统一社会信用代码
  social_credit_code: z.string({ required_error: '企业社会信用代码是必填项' }).trim().length(18, '企业社会信用代码至少18个字符'),

  // 企业角色
  role_type: z.string({ required_error: '企业角色(role_type)是必填项' }).trim().optional(),
});

export const upsertSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  // 统一社会信用代码
  social_credit_code: z.string({ required_error: 'social_credit_code is required' }).trim().optional(),

  // 企业角色
  role_type: z.string({ required_error: '企业角色(role_type)是必填项' }).trim().optional(),

  // 四库一平台的ID：002105291254754454
  source_id: z.string().trim().optional(),

  records: z.array(recordSchema).optional(),
});

export const patchSchema = z.object({
  // 企业名称
  name: z.string().trim().optional(),

  // 统一社会信用代码
  social_credit_code: z.string().trim().optional(),

  deleted: z.string().trim().optional(),
});

export const findFirstSchema = z
  .object({
    id: z.string().trim().optional(),
    name: z.string().trim().optional(),
    social_credit_code: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if (data.id && !uuidRegex.test(data.id)) {
        return false;
      }
      return !data.name;
    },
    { message: 'ID和企业名称至少填写一项' },
  );

export type CompanyUpsert = z.infer<typeof upsertSchema>;
export type CompanyUpdate = z.infer<typeof updateSchema>;
export type CompanyPatch = z.infer<typeof patchSchema>;

export const listSelect: Prisma.CompanySelect = {
  id: true,
  name: true,
  role_type: true,
  social_credit_code: true,
  updated_at: true,
  certificates: {
    select: {
      id: false,
      cert_name: true,
      cert_type: true,
      cert_no: true,
      cert_date: true,
      cert_expire: true,
      cert_office: true,
    },
  },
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

export const detailSelect: Prisma.CompanySelect = {
  id: true,
  name: true,
  role_type: true,
  social_credit_code: true,
  source_id: true,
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
          id: true,
          name: true,
          id_card: true,
          cert_name: true,
        },
      },
    },
  },
  certificates: {
    select: {
      id: false,
      cert_name: true,
      cert_type: true,
      cert_no: true,
      cert_date: true,
      cert_expire: true,
      cert_office: true,
    },
  },
};
