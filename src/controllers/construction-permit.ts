import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type ConstructionPermitUpsert, upsertSchema } from '../schema/construction-permit.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

// 项目施工许可
export class ConstructionPermitController {
  public async upsert(c: Context) {
    try {
      const body: ConstructionPermitUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const update: Partial<ConstructionPermitUpsert> = {};
      update.cp_no = data.cp_no || undefined;
      update.data_level = data.data_level || undefined;
      update.cp_amount = data.cp_amount || undefined;
      update.cp_area = data.cp_area || undefined;
      update.cp_no = data.cp_no || undefined;
      update.scale_desc = data.scale_desc && data.scale_desc !== '--' ? data.scale_desc : undefined;
      update.span = data.span || 0;

      const cp_date = toNullableDate(data?.cp_date);
      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const total_area = data.total_area;
      const proj_type = data.proj_type;
      const data_from = data.data_from && data.data_from !== '--' ? data.data_from : undefined;
      const scale_desc = data.scale_desc && data.scale_desc !== '--' ? data.scale_desc : undefined;
      const span = data.span;

      let proj_id = undefined;

      if (proj_name && proj_name.length >= 2 && proj_no && proj_no.length > 2) {
        const project = await prisma.project.upsert({
          select: { id: true },
          where: { proj_name, proj_no },
          create: { proj_name, proj_no, total_area, proj_type },
          update: { proj_name, proj_no, total_area, proj_type },
        });
        proj_id = project.id;
      } else {
        return c.json({ msg: 'proj_name 和 proj_no 不能为空' }, 404);
      }

      const prismaArgs: Prisma.ConstructionPermitUpsertArgs = {
        select: { id: true },
        where: { cp_no: data.cp_no },
        create: { cp_date, proj_id, data_level: data.data_level, cp_amount: data.cp_amount, cp_area: data.cp_area, cp_no: data.cp_no, data_from, scale_desc, span },
        update: { ...update, cp_date, proj_id, data_from },
      };
      await prisma.constructionPermit.upsert(prismaArgs);

      const promises = [];
      for (const record of data.records) {
        const company = await prisma.company.upsert({
          create: { name: record.company_name, social_credit_code: record.social_credit_code || '' },
          update: { name: record.company_name, social_credit_code: record.social_credit_code || '' },
          where: { name: record.company_name },
          select: { id: true },
        });
        const company_id = company.id;
        let manager_id = undefined;

        if (record.manager_name && record.manager_name !== '--' && record.id_card) {
          const manager = await prisma.manager1.upsert({
            create: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
            update: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
            where: { name_id_card: { name: record.manager_name, id_card: record.id_card } },
            select: { id: true },
          });
          manager_id = manager.id;

          const manager_id_project_id = { manager_id, project_id: proj_id! };
          await prisma.managersOnProjects.upsert({
            select: { assigned_at: true },
            where: { manager_id_project_id },
            create: manager_id_project_id,
            update: manager_id_project_id,
          });
        }

        if (company_id && proj_id) {
          const company_id_proj_id = { company_id, proj_id };
          promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
        }
        if (manager_id && company_id) {
          const cpData = { company_id, manager_id, cp_no: data.cp_no };
          const prismaArgs: Prisma.ConstructionPermitUpsertArgs = { select: { id: true }, where: { cp_no: data.cp_no }, create: cpData, update: cpData };
          const constructionPermit = await prisma.constructionPermit.upsert(prismaArgs);

          const manager_id_company_id = { company_id, manager_id };
          promises.push(prisma.managersOnCompanies.upsert({ select: { assigned_at: true }, where: { manager_id_company_id }, create: manager_id_company_id, update: manager_id_company_id }));

          const cp_id_manager_id = { cp_id: constructionPermit.id, manager_id };
          promises.push(prisma.cPsOnManagers.upsert({ select: { assigned_at: true }, where: { cp_id_manager_id }, create: cp_id_manager_id, update: cp_id_manager_id }));
        }
      }

      const result = await Promise.all(promises);

      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
