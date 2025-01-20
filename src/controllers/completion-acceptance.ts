import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type AcceptanceFilingUpsert, listSelect, upsertSchema } from '../schema/completion-acceptance.ts';

// 项目竣工验收备案
export class AcceptanceFilingController {
  public async upsert(c: Context) {
    try {
      const body: AcceptanceFilingUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update: Partial<AcceptanceFilingUpsert> = {};
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      if (data.actual_cost) {
        update.actual_cost = data.actual_cost;
      }
      if (data.actual_area) {
        update.actual_area = data.actual_area;
      }
      if (data.af_no) {
        update.af_no = data.af_no;
      }
      if (data.cp_no) {
        update.cp_no = data.cp_no;
      }

      const proj_start_date = data.proj_start_date ? new Date(data.proj_start_date) : undefined;
      const af_date = data.af_date ? new Date(data.af_date) : undefined;

      const company_name = data.company_name;
      const proj_name = data.proj_name;
      const scale_desc = data.scale_desc;
      let company_id = undefined;

      delete data.proj_name;
      delete data.company_name;
      delete data.scale_desc;

      if (company_name && scale_desc) {
        const result = await prisma.company.findFirst({ where: { name: company_name }, select: { id: true } });
        if (result) {
          company_id = result.id;
        }
      }

      if (proj_name) {
        const result = await prisma.project.findFirst({
          where: { proj_name },
          select: { id: true },
        });
        if (result) {
          const projData: Partial<Prisma.ProjectUncheckedUpdateInput> = {};
          if (scale_desc) {
            projData.scale_desc = scale_desc;
          }
          if (data.actual_area) {
            projData.total_area = data.actual_area;
          }
          await prisma.project.update({ where: { id: result.id }, data: projData });
        }
      }

      const prismaArgs: Prisma.AcceptanceFilingUpsertArgs = {
        select: listSelect,
        where: { cp_no: data.cp_no },
        create: { ...data, proj_start_date, af_date },
        update: { ...update, proj_start_date, af_date },
      };
      const result = await prisma.acceptanceFiling.upsert(prismaArgs);

      if (company_id && result.id) {
        await prisma.aFsOnCompanies.upsert({
          where: { company_id_af_id: { company_id, af_id: result.id } },
          create: { company_id, af_id: result.id },
          update: { company_id, af_id: result.id },
        });
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
