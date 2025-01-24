import type { Prisma } from '@prisma/client';
import { z } from 'zod';

import { uuidRegex } from './common.ts';

const recordSchema = z.object({
  company_name: z.string({ required_error: '公司名称是必填项' }).trim().min(2, '公司名称最少是2个字'),

  start_date: z.string({ required_error: '开始时间是必填项' }).trim(),

  desc: z.string({ required_error: '描述是必填项' }).trim().min(2, '描述最少是2个字'),
});

export const upsertSchema = z.object({
  name: z.string({ required_error: '项目经理姓名是必填项' }).trim().min(2, '姓名最少是2个字'),

  id_card: z.string({ required_error: '身份证号是必填项' }).trim().min(18, '身份证号长度为18位').toUpperCase(),

  gender: z.string().trim().optional(),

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

  // 挂证信息：宏益坤（山东）建筑工程有限公司
  lending_to: z.string().trim().optional(),

  // 挂证信息：鲁1332013201432126
  lending_no: z.string().trim().optional(),

  // 项目经理证书注册轨迹
  records: z.array(recordSchema).optional(),
});

export const managerSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  id_card: z.string({ required_error: '身份证号是必填项' }).trim().min(18, '身份证号长度为18位').toUpperCase(),

  cert_name: z.string({ required_error: 'cert_name is required' }).trim().min(1, 'cert_name cannot be empty'),
});

export const findFirstSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    id_card: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.id && !uuidRegex.test(data.id)) {
        return false;
      }
      return !!data.id || (data.name && data.id_card);
    },
    { message: '要么传有效的ID，要么传有效的姓名和身份证' },
  );

export type Manager = z.infer<typeof managerSchema>;
export type ManagerUpsert = z.infer<typeof upsertSchema>;

export const listSelect: Prisma.ManagerSelect = {
  id: true,
  name: true,
  gender: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  lending_no: true,
  lending_to: true,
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
  valid_date: true,
  updated_at: true,
};

export const upsertSelect: Prisma.ManagerSelect = {
  id: true,
  name: true,
  gender: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  lending_no: true,
  lending_to: true,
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
  valid_date: true,
  updated_at: true,
};
