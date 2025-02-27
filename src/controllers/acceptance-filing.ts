import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type AcceptanceFilingUpsert, type AcceptanceFilingUpsertV2, upsertSchema, upsertSchemaV2 } from '../schema/acceptance-filing.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

// 项目竣工验收备案
export class AcceptanceFilingController {
  public async upsertV2(c: Context) {
    const body: AcceptanceFilingUpsertV2 = await c.req.json();
    try {
      const { success, error, data } = upsertSchemaV2.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      let proj_id = undefined;
      let baseTotalArea = 0;
      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const baseInput = { proj_name, proj_no, proj_type: data.proj_type || undefined, total_area: data.total_area || undefined };

      if (proj_name && proj_name.length >= 2 && proj_no && proj_no.length > 2) {
        const result = await prisma.project.upsert({
          select: { id: true, total_area: true },
          where: { proj_name },
          create: baseInput,
          update: baseInput,
        });
        proj_id = result.id;
        baseTotalArea = result.total_area || 0;
      }

      // 项目竣工验收备案的总面积
      let totalArea = 0;

      for (const record of data.records) {
        if (record) {
          totalArea += record.actual_area || 0;

          let company_id = undefined;
          let manager_id = undefined;
          if (record.company_name && record.social_credit_code) {
            const company = await prisma.company.upsert({
              create: { name: record.company_name, social_credit_code: record.social_credit_code },
              update: { name: record.company_name, social_credit_code: record.social_credit_code },
              where: { name: record.company_name },
              select: { id: true },
            });
            company_id = company.id;
          }

          if (record.manager_name && record.id_card && record.id_card !== '--') {
            const manager = await prisma.manager1.upsert({
              create: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
              update: { name: record.manager_name, id_card: record.id_card, gender: getGender(record.id_card) },
              where: { name_id_card: { name: record.manager_name, id_card: record.id_card } },
              select: { id: true },
            });
            manager_id = manager.id;
          }

          const afData = {
            data_level: record.data_level || undefined,
            actual_area: record.actual_area || undefined,
            actual_cost: record.actual_cost || undefined,
            proj_start_date: toNullableDate(record.proj_start_date),
            af_date: toNullableDate(record.af_date),
            af_no: record.af_no,
            cp_no: record.cp_no || undefined,
            data_from: record.data_from && record.data_from !== '--' ? record.data_from : undefined,
            scale_desc: record.scale_desc && record.scale_desc !== '--' ? record.scale_desc : undefined,
            structure: record.structure || undefined,
            span: record.span || undefined,
            proj_id,
          };
          const prismaArgs: Prisma.AcceptanceFilingUpsertArgs = { select: { id: true }, where: { af_no: record.af_no }, create: afData, update: afData };
          const resultAf = await prisma.acceptanceFiling.upsert(prismaArgs);

          const promises = [];

          if (manager_id) {
            const manager_id_project_id = { manager_id, project_id: proj_id! };
            promises.push(
              prisma.managersOnProjects.upsert({
                select: { assigned_at: true },
                where: { manager_id_project_id },
                create: manager_id_project_id,
                update: manager_id_project_id,
              }),
            );

            const af_id_manager_id = { af_id: resultAf.id, manager_id };
            promises.push(prisma.aFsOnManagers.upsert({ select: { assigned_at: true }, where: { af_id_manager_id }, create: af_id_manager_id, update: af_id_manager_id }));
          }

          if (company_id && resultAf.id) {
            promises.push(
              prisma.aFsOnCompanies.upsert({
                select: { assigned_at: true },
                where: { company_id_af_id: { company_id, af_id: resultAf.id } },
                create: { company_id, af_id: resultAf.id },
                update: { company_id, af_id: resultAf.id },
              }),
            );
          }

          if (company_id && manager_id) {
            promises.push(
              prisma.managersOnCompanies.upsert({
                select: { assigned_at: true },
                where: { manager_id_company_id: { manager_id, company_id } },
                create: { manager_id, company_id },
                update: { manager_id, company_id },
              }),
            );
            promises.push(
              prisma.managerExperience.upsert({
                select: { id: true },
                where: { company_id_manager_id_cert_id: { company_id, manager_id, cert_id: '' } },
                create: { manager_id, company_id, start_date: afData.proj_start_date, end_date: afData.af_date, desc: '' },
                update: { manager_id, company_id, start_date: afData.proj_start_date, end_date: afData.af_date, desc: '' },
              }),
            );
          }

          if (proj_id && company_id) {
            promises.push(
              prisma.projBaseOnCompanies.upsert({
                select: { assigned_at: true },
                where: { company_id_proj_id: { company_id, proj_id } },
                create: { company_id, proj_id },
                update: { company_id, proj_id },
              }),
            );
          }

          if (promises.length) {
            await Promise.all(promises);
          }

          company_id = undefined;
          manager_id = undefined;
          promises.length = 0;
        }
      }

      // 如果项目基本信息里的总面积为0，则更新项目基本信息里的总面积
      if (!baseTotalArea && totalArea > 0) {
        await prisma.project.update({ where: { id: proj_id }, data: { total_area: totalArea } });
      }

      return c.json({ msg: 'success', data: baseInput }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      console.warn(JSON.stringify(body));
      return c.json({ msg: e }, 500);
    }
  }

  public async upsert(c: Context) {
    try {
      const body: AcceptanceFilingUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const proj_start_date = toNullableDate(data.proj_start_date);
      const data_from = data.data_from && data.data_from !== '--' ? data.data_from : undefined;
      const scale_desc = data.scale_desc && data.data_from !== '--' ? data.scale_desc : undefined;
      const structure = data.structure && data.structure !== '--' ? data.structure : undefined;
      const span = data.span || 0;

      let proj_id = undefined;
      let company_id = undefined;
      let manager_id = undefined;
      // 项目基本信息总面积
      let projTotalArea = 0;

      if (data.company_name) {
        const result = await prisma.company.upsert({
          select: { id: true },
          where: { name: data.company_name },
          create: { name: data.company_name, social_credit_code: data.social_credit_code },
          update: { name: data.company_name, social_credit_code: data.social_credit_code },
        });
        company_id = result.id;
      } else {
        //
      }

      if (data.manager_name && data.manager_name !== '--' && data.id_card) {
        const result = await prisma.manager1.upsert({
          select: { id: true },
          where: { name_id_card: { name: data.manager_name, id_card: data.id_card } },
          create: { id_card: data.id_card, name: data.manager_name, gender: getGender(data.id_card) },
          update: { id_card: data.id_card, name: data.manager_name, gender: getGender(data.id_card) },
        });
        manager_id = result.id;
        await prisma.managersOnCompanies.upsert({
          select: { assigned_at: true },
          where: { manager_id_company_id: { manager_id, company_id: company_id! } },
          create: { company_id: company_id!, manager_id },
          update: { company_id: company_id!, manager_id },
        });
      }

      if (data.proj_name) {
        const result = await prisma.project.upsert({
          select: { id: true, total_area: true },
          where: { proj_name: data.proj_name },
          create: { proj_name: data.proj_name, proj_no: data.proj_no },
          update: { proj_name: data.proj_name, proj_no: data.proj_no },
        });
        proj_id = result.id;
        projTotalArea = result.total_area;
        const manager_id_project_id = { manager_id: manager_id!, project_id: proj_id! };
        await prisma.managersOnProjects.upsert({
          select: { assigned_at: true },
          where: { manager_id_project_id },
          create: manager_id_project_id,
          update: manager_id_project_id,
        });
      }

      const promises = [];
      // 项目竣工验收备案的总面积
      let totalArea = 0;
      for (const record of data.records) {
        const af_date = toNullableDate(record.af_date);
        totalArea += record.actual_area || 0;
        const prismaArgs: Prisma.AcceptanceFilingUpsertArgs = {
          select: { id: true },
          where: { af_no: record.af_no },
          create: { ...record, proj_start_date, proj_id, af_date, data_from, scale_desc, structure, span },
          update: { ...record, proj_start_date, proj_id, af_date, data_from, scale_desc, structure, span },
        };
        promises.push(prisma.acceptanceFiling.upsert(prismaArgs));
      }

      const result = await Promise.all(promises);
      promises.length = 0;

      for (const item of result) {
        if (company_id && item.id) {
          promises.push(
            prisma.aFsOnCompanies.upsert({
              select: { assigned_at: true },
              where: { company_id_af_id: { company_id, af_id: item.id } },
              create: { company_id, af_id: item.id },
              update: { company_id, af_id: item.id },
            }),
          );
        }
      }

      // 如果项目基本信息里的总面积为0，则更新项目基本信息里的总面积
      if (!projTotalArea && totalArea > 0) {
        promises.push(prisma.project.update({ where: { id: proj_id }, data: { total_area: totalArea } }));
      }

      if (company_id && proj_id) {
        const company_id_proj_id = { company_id, proj_id };
        promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
      }

      await Promise.all(promises);
      promises.length = 0;

      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
