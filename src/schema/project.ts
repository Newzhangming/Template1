import { z } from 'zod';

import type { Prisma } from '../client/prisma.ts';

export const createSchema = z.object({
  proj_no: z.string({ required_error: '项目编号是必填项' }).trim().max(16),
  proj_name: z.string({ required_error: '项目名称是必填项' }).trim().min(1, '项目名称是不允许为空'),
  data_level: z.enum(['A', 'B', 'C', 'D']),
  address: z.string().trim().max(200).optional(),
  scale_desc: z.string().trim().max(900).optional(),
  proj_use: z.string().trim().max(20).optional(),
  proj_type: z.string().trim().max(20).optional(),
  total_area: z.number().min(0).optional(),
});

export const upsertSchema = z.object({
  // 项目名称：隆盛水木清华一期A地块建设项目
  proj_name: z.string({ required_error: '项目编号是必填项' }).trim().min(3).max(30),
  // 项目编号：4101822210160001
  proj_no: z.string({ required_error: '项目编号是必填项' }).trim().length(16),
  // 项目分类：房屋建筑工程
  proj_type: z.string({ required_error: '项目分类是必填项' }).trim().max(6),
  // 数据等级：A、B、C、D
  data_level: z.enum(['A', 'B', 'C', 'D']),
  // 工程用途：商住楼、居住建筑配套工程、工业建筑、排水、道路、居住建筑、工业建筑
  proj_use: z.string().trim().max(8).optional(),
  // 行政区划：河南省-郑州市-荥阳市
  region: z.string().trim().max(28).optional(),
  // 总面积：10000
  total_area: z.number().min(0).optional(),
  // 建设规模：框剪结构，1号楼、2号楼、3号楼地上30层，4号楼地上24层，其中商业裙楼地上3层，地下室地下2层。总建筑面积143473.53平方米，其中地上建筑（不包括商业裙楼）建筑面积88559.97平方米，商业裙楼建筑面积22300.28平方米，地下室建筑面积32613.28平方米。
  scale_desc: z.string().trim().max(274).optional(),
  // 具体地点: 荥阳市棋源路与演武路交叉口东北侧
  address: z.string({ message: '具体地点长度不能200字符' }).trim().max(200).optional(),
  // 项目经理ID: xxx
  manager_id: z.string().optional(),
  // .refine((val) => (val ? z.string().uuid().safeParse(val).success : true), { message: '如果填写了 manager_id，类型就必须是 UUID' }),
  // 项目经理姓名: xxx
  manager_name: z.string().optional(),
});

const unitSchema = z.object({
  // 单体编号
  unit_no: z.string({ required_error: '单体编号是必填项' }).trim().max(40),

  // 单体名称
  unit_name: z.string({ required_error: '单体名称是必填项' }).trim().max(66),

  // 单体面积
  unit_area: z.number().min(0),

  // 单体造价
  unit_cost: z.number().min(0),

  // 单体高度
  height: z.number().min(0),
});

export const unitUpsertSchema = z.object({
  // 项目名称：隆盛水木清华一期A地块建设项目
  proj_name: z.string({ required_error: '项目名称是必填项' }).trim().min(3).max(60),

  // 项目编号：4101822210160001
  proj_no: z.string({ required_error: '项目编号是必填项' }).trim().length(16),

  // 项目单体信息
  proj_units: z.array(unitSchema).min(1, { message: '单体信息不能为空' }),
});

// 项目参与单位及相关负责人
const companySchema = z.object({
  // 企业角色
  role_type: z.string({ required_error: '企业角色(role_type)是必填项' }).trim(),

  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),

  social_credit_code: z.string({ required_error: '企业社会信用代码是必填项' }).trim().length(18, 'social_credit_code cannot be empty'),

  manager_name: z.string({ required_error: '负责人姓名是必填项' }).trim().min(2, '负责人姓名最少2个字'),

  id_card: z.string({ required_error: '负责人身份证号码是必填项' }).trim().min(17, '负责人身份证号码长度不正确'),
});
export const companyUpsertSchema = z.object({
  // 项目名称：隆盛水木清华一期A地块建设项目
  proj_name: z.string({ required_error: '项目名称是必填项' }).trim().min(3).max(60),

  // 项目编号：4101822210160001
  proj_no: z.string({ required_error: '项目编号是必填项' }).trim().length(16),

  // 项目参与单位及相关负责人
  companies: z.array(companySchema).min(1, { message: '项目参与单位及相关负责人不能为空' }),
});

export type ProjectCreate = z.infer<typeof createSchema>;
export type ProjectUpsert = z.infer<typeof upsertSchema>;
export type ProjectUnitUpsert = z.infer<typeof unitUpsertSchema>;
export type ProjectCompanyUpsert = z.infer<typeof companyUpsertSchema>;

export const tinyListSelect: Prisma.ProjectSelect = {
  proj_no: true,
  proj_name: true,
  data_level: true,
  proj_type: true,
  total_area: true,
  updated_at: true,
};
export const listSelect: Prisma.ProjectSelect = {
  id: true,
  proj_no: true,
  proj_name: true,
  data_level: true,
  proj_type: true,
  proj_use: true,
  region: true,
  address: true,
  scale_desc: true,
  total_area: true,
  updated_at: true,
  contract: {
    select: {
      label: true,
      sign_date: true,
      cont_amount: true,
      data_level: true,
      company: {
        select: {
          name: true,
        },
      },
    },
  },
  proj_units: {
    select: {
      id: false,
      label: true,
      unit_name: true,
      unit_area: true,
      unit_cost: true,
    },
  },
  companies: {
    select: {
      company: {
        select: {
          id: true,
          name: true,
          role_type: true,
          social_credit_code: true,
        },
      },
    },
  },
  winning_bidder: {
    select: {
      id: true,
      label: true,
      data_level: true,
      company: {
        select: {
          id: true,
          name: true,
          role_type: true,
          social_credit_code: true,
          managers: true,
        },
      },
      tender_type: true,
      wb_no: true,
      wb_amount: true,
      wb_date: true,
      manager: {
        select: {
          id: true,
          name: true,
          id_card: true,
          companies: true,
        },
      },
    },
  },
  construction_permits: {
    select: {
      id: true,
      label: true,
      data_level: true,
      cp_no: true,
      cp_date: true,
      cp_amount: true,
      cp_area: true,
      company: {
        select: {
          id: true,
          name: true,
        },
      },
      manager: {
        select: {
          id: true,
          name: true,
          id_card: true,
        },
      },
    },
  },
  // 竣工验收备案
  acceptance_filings: {
    select: {
      id: true,
      label: true,
      data_level: true,
      actual_area: true,
      actual_cost: true,
      proj_start_date: true,
      af_date: true,
      af_no: true,
      cp_no: true,
      companies: {
        select: {
          company: {
            select: {
              id: true,
              name: true,
              role_type: true,
              social_credit_code: true,
              managers: {
                select: {
                  manager: {
                    select: {
                      id: true,
                      id_card: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  // 竣工验收
  completion_acceptances: {
    select: {
      id: true,
      label: true,
      data_level: true,
      actual_area: true,
      actual_cost: true,
      proj_start_date: true,
      ca_date: true,
      cp_no: true,
      companies: {
        select: {
          company: {
            select: {
              id: true,
              name: true,
              role_type: true,
              social_credit_code: true,
              managers: {
                select: {
                  manager: {
                    select: {
                      id: true,
                      id_card: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

export const createSelect: Prisma.ProjectSelect = {
  ...listSelect,
  deleted: true,
  updated_at: true,
  manager: false,
};
