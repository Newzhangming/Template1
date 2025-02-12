import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type AcceptanceFilingUpsert, upsertSchema } from '../schema/acceptance-filing.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

// 项目竣工验收备案
export class AcceptanceFilingController {
  public async upsert(c: Context) {
    try {
      const body: AcceptanceFilingUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const proj_start_date = toNullableDate(data.proj_start_date);
      const data_from = data.data_from && data.data_from !== '--' ? data.data_from : undefined;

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
        const result = await prisma.manager.upsert({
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
      } else {
        //
      }

      if (data.proj_name) {
        const result = await prisma.project.upsert({
          select: { id: true, total_area: true },
          where: { proj_name: data.proj_name },
          create: { proj_name: data.proj_name, proj_no: data.proj_no, manager_id },
          update: { proj_name: data.proj_name, proj_no: data.proj_no, manager_id },
        });
        proj_id = result.id;
        projTotalArea = result.total_area;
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
          create: { ...record, proj_start_date, proj_id, af_date, data_from },
          update: { ...record, proj_start_date, proj_id, af_date, data_from },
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
