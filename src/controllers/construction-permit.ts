import type { Context } from "hono";

import prisma, { type Prisma } from "../client/prisma";
import { type ConstructionPermitUpsert, listSelect, upsertSchema } from "../schema/construction-permit.ts";

// 项目施工许可
export class ConstructionPermitController {
  public async upsert(c: Context) {
    try {
      const body: ConstructionPermitUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update: Partial<ConstructionPermitUpsert> = {};
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      if (data.cp_amount) {
        update.cp_amount = data.cp_amount;
      }
      if (data.cp_area) {
        update.cp_area = data.cp_area;
      }
      if (data.company_id) {
        update.company_id = data.company_id;
      }
      if (data.proj_id) {
        update.proj_id = data.proj_id;
      }

      const cp_date = data.cp_date ? new Date(data.cp_date) : undefined;

      const proj_no = data.proj_no;
      const company_name = data.company_name;
      let company_id = data.company_id;
      let proj_id = data.proj_id;

      delete data.proj_no;
      delete data.company_name;

      if (!data.company_id && company_name) {
        const result = await prisma.company.findFirst({
          where: { name: company_name },
          select: { id: true },
        });
        if (result) {
          company_id = result.id;
        }
      }

      if (!data?.proj_id && proj_no) {
        const result = await prisma.project.findFirst({
          where: { proj_no },
          select: { id: true },
        });
        if (result) {
          proj_id = result.id;
        }
      }

      const prismaArgs: Prisma.ConstructionPermitUpsertArgs = {
        select: listSelect,
        where: { cp_no: data.cp_no },
        create: { ...data, cp_date, proj_id, company_id },
        update: { ...update, cp_date, proj_id, company_id },
      };
      const result = await prisma.constructionPermit.upsert(prismaArgs);

      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
