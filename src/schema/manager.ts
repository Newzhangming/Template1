import { z } from 'zod';

import type { Prisma } from '../client/prisma';
import { uuidRegex } from './common.ts';

const recordSchema = z.object({
  company_name: z.string({ required_error: '公司名称是必填项' }).trim().min(2, '公司名称最少是2个字'),

  start_date: z.string({ required_error: '开始时间是必填项' }).trim(),

  desc: z.string({ required_error: '描述是必填项' }).trim().min(2, '描述最少是2个字'),
});

const certSchema = z.object({
  // 证书名称：一级注册建造师
  cert_name: z.string().trim().optional(),

  company_name: z.string().trim().min(2, '公司名称最少是2个字'),

  // 挂证信息：鲁1332013201432126
  lending_no: z.string().trim().optional(),

  // 专业：建筑工程
  major: z.string().trim().optional(),

  // 证书有效期
  valid_date: z.string().trim().optional(),

  // 专业2：建筑工程
  major_2: z.string().trim().optional(),

  // 证书有效期2
  valid_date_2: z.string().trim().optional(),

  // 专业3：建筑工程
  major_3: z.string().trim().optional(),

  // 证书有效期3
  valid_date_3: z.string().trim().optional(),

  // 专业4：建筑工程
  major_4: z.string().trim().optional(),

  // 证书有效期4
  valid_date_4: z.string().trim().optional(),

  // 专业5：建筑工程
  major_5: z.string().trim().optional(),

  // 证书有效期5
  valid_date_5: z.string().trim().optional(),

  // 项目经理证书注册轨迹
  experiences: z.array(recordSchema).optional(),
});

export const upsertSchema = z.object({
  name: z.string({ required_error: '项目经理姓名是必填项' }).trim().min(2, '姓名最少是2个字'),

  id_card: z.string({ required_error: '身份证号是必填项' }).toUpperCase().trim().min(18, '身份证号长度为18位').toUpperCase(),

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

  // 挂证信息：宏益坤（山东）建筑工程有限公司
  lending_to: z.string().trim().optional(),

  // 挂证信息：鲁1332013201432126
  lending_no: z.string().trim().optional(),

  // 项目经理证书注册轨迹
  records: z.array(recordSchema).optional(),

  // 四库一平台的ID：002303160119970520
  source_id: z.string().trim().optional(),
});

export const upsertV2Schema = z.object({
  name: z.string({ required_error: '项目经理姓名是必填项' }).trim().min(2, '姓名最少是2个字'),

  id_card: z.string({ required_error: '身份证号是必填项' }).trim().toUpperCase().min(18, '身份证号长度为18位').toUpperCase(),

  // 挂证信息：宏益坤（山东）建筑工程有限公司
  lending_to: z.string().trim().min(1, { message: 'lending_to cannot be empty' }),

  // 四库一平台的ID：002303160119970520
  source_id: z.string().trim().optional(),

  certs: z.array(certSchema),
});

export const patchV2Schema = z.object({
  name: z.string().trim().optional(),

  id_card: z.string().trim().toUpperCase().optional(),

  phone: z.string().trim().optional(),

  cert_name: z.string().trim().optional(),

  cert_status: z.string().trim().optional(),

  lending_no: z.string().trim().optional(),

  // 挂证信息：宏益坤（山东）建筑工程有限公司
  lending_to: z.string().trim().optional(),

  deleted: z.string().trim().optional(),
});

export const managerSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  id_card: z.string().trim().min(18, '身份证号长度为18位').toUpperCase(),

  cert_name: z.string().trim().min(1, 'cert_name cannot be empty'),
});

export const findFirstSchema = z
  .object({
    id: z.string().trim().optional(),
    name: z.string().trim().optional(),
    id_card: z.string().trim().toUpperCase().optional(),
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
export type ManagerV2Upsert = z.infer<typeof upsertV2Schema>;
export type ManagerV2Patch = z.infer<typeof patchV2Schema>;

export const listSelect: Prisma.Manager1Select = {
  id: true,
  name: true,
  gender: true,
  id_card: true,
  cert_name: true,
  lending_no: true,
  lending_to: true,
  lending_province: true,
  proj_count: true,
  exp_count: true,
  cert_status: true,
  projects: { select: { project_id: true } },
  certs: { select: { experiences: { select: { id: true } }, cert_name: true, major: true, major_2: true, major_3: true, major_4: true, major_5: true } },
  tech_kpi_count: true,
  mgr_tech_kpis: { select: { id: true } },
  valid_date: true,
  updated_at: true,
};

export const upsertSelect: Prisma.Manager1Select = {
  id: true,
  name: true,
  gender: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  lending_no: true,
  lending_to: true,
  source_id: true,
  projects: {
    select: {
      project: {
        select: {
          id: true,
          proj_no: true,
          proj_name: true,
          region: true,
          acceptance_filings: { select: { proj_start_date: true, af_date: true } },
        },
      },
    },
  },
  experiences: { select: { start_date: true, end_date: true, desc: true, company_id: true, company: { select: { id: true, name: true } } } },
  valid_date: true,
  updated_at: true,
};

export const firstSelect: Prisma.Manager1Select = {
  id: true,
  name: true,
  gender: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  lending_no: true,
  lending_province: true,
  source_id: true,
  proj_count: true,
  tech_kpi_count: true,
  certs: {
    select: {
      id: true,
      cert_name: true,
      lending_no: true,
      major: true,
      valid_date: true,
      company: { select: { id: true, name: true } },
      experiences: {
        select: {
          id: true,
          start_date: true,
          end_date: true,
          desc: true,
          company_id: true,
          company: { select: { id: true, name: true } },
        },
      },
      major_2: true,
      valid_date_2: true,
      major_3: true,
      valid_date_3: true,
      major_4: true,
      valid_date_4: true,
      major_5: true,
      valid_date_5: true,
    },
  },
  projects: {
    select: {
      project: {
        select: {
          id: true,
          proj_no: true,
          proj_name: true,
          region: true,
          acceptance_filings: { select: { proj_start_date: true, af_date: true } },
          scale_desc: true,
          data_level: true,
          proj_tech_kpis: { select: { id: true } },
        },
      },
    },
  },
  experiences: { select: { id: true, start_date: true, end_date: true, desc: true, company_id: true, company: { select: { id: true, name: true } } } },
  valid_date: true,
  created_at: true,
  updated_at: true,
};
