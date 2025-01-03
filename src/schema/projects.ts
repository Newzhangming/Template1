import { z } from "zod";

import type { Prisma } from "../client/prisma.ts";

export const createSchema = z.object({
  proj_no: z.string({ required_error: "项目编号是必填项" }).trim().max(16),
  proj_name: z
    .string({ required_error: "项目名称是必填项" })
    .trim()
    .min(1, "项目名称是不允许为空"),
  data_level: z.enum(["A", "B", "C", "D"]),
  address: z.string().trim().max(200).optional(),
  scale_desc: z.string().trim().max(900).optional(),
  proj_use: z.string().trim().max(20).optional(),
  proj_type: z.string().trim().max(20).optional(),
  total_area: z.number().min(0).optional(),
});

export type ProjectCreate = z.infer<typeof createSchema>;

export const listSelect: Prisma.ProjectSelect = {
  id: true,
  proj_no: true,
  proj_name: true,
  data_level: true,
  proj_type: true,
  proj_use: true,
  address: true,
  scale_desc: true,
  total_area: true,
  created_at: true,
  proj_units: {
    select: {
      label: true,
      proj_id: true,
      unit_no: true,
      unit_name: true,
      unit_area: true,
      unit_cost: true,
    },
  },
  winning_bidder: {
    select: {
      label: true,
      data_level: true,
      company_id: true,
      company: {
        select: {
          company_name: true,
          social_credit_code: true,
        },
      },
      tender_type: true,
      wb_no: true,
      wb_amount: true,
      wb_date: true,
      manager_id: true,
      manager: {
        select: {
          name: true,
          id_card: true,
        },
      },
    },
  },
  construction_permits: {
    select: {
      label: true,
      data_level: true,
      cp_no: true,
      cp_date: true,
      cp_amount: true,
      cp_area: true,
    },
  },
  acceptance_filings: {
    select: {
      label: true,
      data_level: true,
      actual_area: true,
      actual_cost: true,
      actual_date: true,
      af_no: true,
      cp_no: true,
    },
  },
};

export const createSelect: Prisma.ProjectSelect = {
  ...listSelect,
  deleted: true,
  updated_at: true,
  manager: false,
};
