import * as Sentry from '@sentry/bun';
import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type ConstructionPermitUpsert, listSelect, upsertSchema } from '../schema/construction-permit.ts';
import { getGender } from '../utils/strings.ts';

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
      update.cp_no = data.cp_no ? data.cp_no : undefined;
      update.data_level = data.data_level ? data.data_level : undefined;
      update.cp_amount = data.cp_amount ? data.cp_amount : undefined;
      update.cp_area = data.cp_area ? data.cp_area : undefined;
      update.cp_no = data.cp_no ? data.cp_no : undefined;

      const cp_date = data.cp_date ? new Date(data.cp_date) : undefined;
      const proj_name = data.proj_name;
      delete data.proj_name;
      let proj_id = undefined;

      if (proj_name) {
        const result = await prisma.project.findFirst({ where: { proj_name }, select: { id: true } });
        if (result) {
          proj_id = result.id;
        }
      }

      const promises = [];
      for (const record of data.records) {
        const company = await prisma.company.upsert({
          create: { name: record.company_name, social_credit_code: record.social_credit_code || '' },
          update: { name: record.company_name, social_credit_code: record.social_credit_code || '' },
          where: { name: record.company_name },
          select: { id: true },
        });

        let manager_id = undefined;

        if (record.manager_name && record.id_card) {
          const manager = await prisma.manager.upsert({
            create: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
            update: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
            where: { name_id_card: { name: record.manager_name, id_card: record.id_card } },
            select: { id: true },
          });
          manager_id = manager.id;
        }

        const prismaArgs: Prisma.ConstructionPermitUpsertArgs = {
          select: listSelect,
          where: { cp_no: data.cp_no },
          create: { cp_date, proj_id, company_id: company.id, manager_id, data_level: data.data_level, cp_amount: data.cp_amount, cp_area: data.cp_area, cp_no: data.cp_no },
          update: { ...update, cp_date, proj_id, company_id: company.id, manager_id },
        };
        promises.push(prisma.constructionPermit.upsert(prismaArgs));
      }
      const result = await Promise.all(promises);

      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
