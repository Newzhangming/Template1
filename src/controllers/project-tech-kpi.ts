import type { Context } from 'hono';

import prisma from '../client/prisma.ts';
import { type ProjectTechKpiUpsert, upsertSchema } from '../schema/project-tech-kpi.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

export class ProjectTechKpiController {
  public async upsert(c: Context) {
    try {
      const body: ProjectTechKpiUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const input = {
        kpi_no: data.kpi_no,
        kpi_type: data.kpi_type,
        kpi_desc: data.kpi_desc,
        data_level: data.data_level,
        start_date: toNullableDate(data.start_date),
        end_date: toNullableDate(data.end_date),
      };

      const proj_name_no = { proj_name: data.proj_name, proj_no: data.proj_no };
      const project = await prisma.project.upsert({
        where: proj_name_no,
        create: { ...proj_name_no, total_area: data.total_area, proj_type: data.proj_type },
        update: { ...proj_name_no, total_area: data.total_area, proj_type: data.proj_type },
        select: { id: true },
      });
      const company = await prisma.company.upsert({
        where: { name: data.company_name },
        create: { name: data.company_name, social_credit_code: data.social_credit_code },
        update: { name: data.company_name, social_credit_code: data.social_credit_code },
      });

      const company_id = company.id;
      const proj_id = project.id;
      let manager_id = undefined;

      const manager_name = data.manager_name;
      const manager_id_card = data.manager_id_card;
      if (manager_name && manager_id_card) {
        const name_id_card = { name: manager_name, id_card: manager_id_card };
        const gender = getGender(manager_id_card);
        const manager = await prisma.manager.upsert({
          where: { name_id_card },
          create: { ...name_id_card, gender },
          update: { ...name_id_card, gender },
        });
        manager_id = manager.id;
      }

      const promises = [];
      promises.push(prisma.projectTechKPI.upsert({ select: { id: true }, where: { kpi_no: data.kpi_no }, create: { ...input, proj_id, company_id }, update: { ...input, proj_id, company_id } }));

      promises.push(
        prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id: { company_id, proj_id } }, create: { company_id, proj_id }, update: { company_id, proj_id } }),
      );

      if (manager_id) {
        promises.push(
          prisma.managersOnCompanies.upsert({
            select: { assigned_at: true },
            where: { manager_id_company_id: { manager_id, company_id } },
            create: { manager_id, company_id },
            update: { manager_id, company_id },
          }),
        );
        promises.push(prisma.project.update({ where: { id: proj_id }, data: { manager_id, conclusion: 'pass' } }));
      }

      const [result] = await Promise.all(promises);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
