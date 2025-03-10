import type { Context } from 'hono';

import prisma from '../client/prisma.ts';
import { type ProjectTechKpiUpsert, type ProjectTechKpiUpsertV2, upsertSchema, upsertSchemaV2 } from '../schema/project-tech-kpi.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

export class ProjectTechKpiController {
  public async upsertV2(c: Context) {
    try {
      const body: ProjectTechKpiUpsertV2 = await c.req.json();
      const { success, error, data } = upsertSchemaV2.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const proj_name_no = { proj_name: data.proj_name, proj_no: data.proj_no };
      const project = await prisma.project.upsert({
        where: proj_name_no,
        create: { ...proj_name_no, total_area: data.total_area, proj_type: data.proj_type },
        update: { ...proj_name_no, total_area: data.total_area, proj_type: data.proj_type },
        select: { id: true },
      });
      if (!project?.id) {
        return c.json({ msg: 'proj_name 和 proj_no 不能为空' }, 404);
      }

      const company = await prisma.company.upsert({
        select: { id: true },
        where: { name: data.company_name },
        create: { name: data.company_name, social_credit_code: data.social_credit_code },
        update: { name: data.company_name, social_credit_code: data.social_credit_code },
      });
      if (!company?.id) {
        return c.json({ msg: 'company_name 不能为空' }, 404);
      }

      const company_id = company.id;
      const proj_id = project.id;
      const company_id_proj_id = { company_id, proj_id };

      const input = {
        kpi_no: data.kpi_no,
        kpi_type: data.kpi_type,
        kpi_desc: data.kpi_desc,
        data_level: data.data_level,
        start_date: toNullableDate(data.start_date),
        end_date: toNullableDate(data.end_date),
      };

      const promises = [];
      promises.push(prisma.projectTechKPI.upsert({ select: { id: true }, where: { kpi_no: data.kpi_no }, create: { ...input, ...company_id_proj_id }, update: { ...input, ...company_id_proj_id } }));

      promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));

      if (data?.records) {
        for (const item of data.records) {
          if (item.manager_name && item.manager_id_card && item.manager_id_card !== '--') {
            const name_id_card = { name: item.manager_name, id_card: item.manager_id_card };
            const mgrData = { ...name_id_card, gender: getGender(item.manager_id_card), tech_kpi_count: data.records.length };
            const manager = await prisma.manager1.upsert({ select: { id: true }, where: { name_id_card }, create: mgrData, update: mgrData });

            const manager_id_project_id = { manager_id: manager.id, project_id: proj_id };
            promises.push(prisma.managersOnProjects.upsert({ select: { assigned_at: true }, where: { manager_id_project_id }, create: manager_id_project_id, update: manager_id_project_id }));

            const manager_id_company_id = { manager_id: manager.id, company_id };
            promises.push(prisma.managersOnCompanies.upsert({ select: { assigned_at: true }, where: { manager_id_company_id }, create: manager_id_company_id, update: manager_id_company_id }));

            const managerTechKPIData = { ...input, ...company_id_proj_id, proj_role: item.proj_role, manager_id: manager.id };
            const kpi_no_manager_id = { kpi_no: data.kpi_no, manager_id: manager.id };
            promises.push(prisma.managerTechKPI.upsert({ select: { id: true }, where: { kpi_no_manager_id }, create: managerTechKPIData, update: managerTechKPIData }));
          }
        }
      }

      const [result] = await Promise.all(promises);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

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
        const manager = await prisma.manager1.upsert({
          where: { name_id_card },
          create: { ...name_id_card, gender },
          update: { ...name_id_card, gender },
        });
        manager_id = manager.id;

        const manager_id_project_id = { manager_id, project_id: proj_id! };
        await prisma.managersOnProjects.upsert({ select: { assigned_at: true }, where: { manager_id_project_id }, create: manager_id_project_id, update: manager_id_project_id });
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
      }

      const [result] = await Promise.all(promises);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
