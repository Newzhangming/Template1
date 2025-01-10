import type { Context } from "hono";

import prisma, { type Prisma } from "../client/prisma";
import { upsertSchema, type WinningBidderUpsert } from "../schema/winning-bidder.ts";

export class WinningBidderController {
  public async upsert(c: Context) {
    try {
      const body: WinningBidderUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update: Partial<WinningBidderUpsert> = {};
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      if (data.tender_type) {
        update.tender_type = data.tender_type;
      }
      if (data.wb_amount !== undefined) {
        update.wb_amount = data.wb_amount;
      }
      if (data.wb_date) {
        update.wb_date = new Date(data.wb_date).toString();
      }
      if (data.wb_no) {
        update.wb_no = data.wb_no;
      }
      if (data.manager_id) {
        update.manager_id = data.manager_id;
      }
      if (data.proj_id) {
        update.proj_id = data.proj_id;
      }
      if (data.company_id) {
        update.company_id = data.company_id;
      }
      const wb_date = data.wb_date ? new Date(data.wb_date) : undefined;

      const proj_no = data.proj_no;
      const company_name = data.company_name;
      const social_credit_code = data.social_credit_code;
      const manager_name = data.manager_name;
      const manager_id_card = data.manager_id_card;
      const role_type = data.role_type;
      const scale_desc = data.scale_desc;

      delete data.proj_no;
      delete data.company_name;
      delete data.social_credit_code;
      delete data.manager_name;
      delete data.manager_id_card;
      delete data.role_type;
      delete data.wb_date;
      delete data.scale_desc;

      if (!data?.proj_id && proj_no) {
        const project = await prisma.project.findFirst({
          where: { proj_no },
          select: { id: true, scale_desc: true },
        });
        if (project) {
          data.proj_id = project.id;
          if (!project.scale_desc) {
            await prisma.project.update({
              where: { id: project.id },
              data: { scale_desc },
            });
          }
        }
      }
      if (!data?.company_id && company_name) {
        const company = await prisma.company.findFirst({
          where: { name: company_name },
          select: { id: true },
        });
        if (company) {
          data.company_id = company.id;
        } else {
          const company = await prisma.company.create({
            data: { name: company_name, role_type, social_credit_code },
            select: { id: true },
          });
          data.company_id = company.id;
        }
      }
      if (!data?.manager_id && manager_name && manager_id_card) {
        const manager = await prisma.manager.findFirst({
          where: { name: manager_name },
          select: { id: true, id_card: true },
        });
        if (manager) {
          data.manager_id = manager.id;
          if ((manager.id_card?.indexOf("*") > 0 || !manager.id_card) && manager_id_card) {
            await prisma.manager.update({ where: { id: manager.id }, data: { id_card: manager_id_card } });
          }
        }
      }

      const prismaArgs: Prisma.WinningBidderUpsertArgs = {
        select: { id: true, updated_at: true, },
        where: { wb_no: data.wb_no, proj_id: data.proj_id, },
        create: { ...data, wb_date },
        update: { ...update, wb_date },
      };
      const result = await prisma.winningBidder.upsert(prismaArgs);

      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
