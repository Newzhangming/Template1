import type { Prisma } from '@prisma/client';
import { z } from 'zod';

export const upsertSchema = z.object({
  name: z.string({ required_error: '项目经理姓名是必填项' }).trim().min(2, '姓名最少是2个字'),

  id_card: z.string({ required_error: '身份证号是必填项' }).trim().min(17, '身份证号最少是17位'),

  // 专业：建筑工程
  major: z.string().trim().optional(),

  // 证书名称：一级注册建造师
  cert_name: z.string().trim().optional(),

  // 证书状态：注销
  cert_status: z.string().trim().optional(),

  // 证书等级：B级
  cert_level: z.string().trim().optional(),

  // 证书有效期
  valid_date: z.string().trim().optional(),

  // 电话
  phone: z.string().trim().optional(),

  // 社保情况：社保唯一
  social_insurance: z.string().trim().optional(),

  // 职称证书等级：高级工程师
  title_rank: z.string().trim().optional(),

  // 挂证信息：中铁二十二局集团台州建设有限公司
  lending: z.string().trim().optional(),
});

export const managerSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),
  id_card: z.string({ required_error: 'id_card is required' }).trim().min(17, 'id_card cannot be empty'),
  cert_name: z.string({ required_error: 'cert_name is required' }).trim().min(1, 'cert_name cannot be empty'),
});

export const managerDeleteSchema = z.object({
  id: z.string().uuid({ message: 'id is not a valid uuid' }),
});

export type Manager = z.infer<typeof managerSchema>;
export type ManagerUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ManagerSelect = {
  id: true,
  name: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  projects: {
    select: {
      id: true,
      proj_name: true,
    },
  },
  experiences: {
    select: {
      start_date: true,
      end_date: true,
      desc: true,
      company_id: true,
      company: { select: { name: true } },
    },
  },
  created_at: true,
  updated_at: false,
};
