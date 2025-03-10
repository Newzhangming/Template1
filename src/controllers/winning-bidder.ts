import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { upsertSchema, type WinningBidderUpsert } from '../schema/winning-bidder.ts';
import { toNullableDate } from '../utils/date.ts';
import { getGender } from '../utils/strings.ts';

export class WinningBidderController {
  public async upsert(c: Context) {
    try {
      const body: WinningBidderUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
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
      if (data.wb_no) {
        update.wb_no = data.wb_no;
      }
      const wb_date = toNullableDate(data.wb_date) || undefined;

      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const proj_type = data.proj_type;
      const total_area = data.total_area;
      const company_name = data.company_name;
      const social_credit_code = data.social_credit_code;
      const manager_name = data.manager_name;
      const manager_id_card = data.manager_id_card;
      const role_type = data.role_type;
      const scale_desc = data.scale_desc && data.scale_desc !== '--' ? data.scale_desc : undefined;
      const data_from = data.data_from && data.data_from !== '--' ? data.data_from : undefined;
      let proj_id = undefined;
      let company_id = undefined;
      let manager_id = undefined;

      delete data.proj_name;
      delete data.proj_no;
      delete data.proj_type;
      delete data.total_area;
      delete data.company_name;
      delete data.social_credit_code;
      delete data.manager_name;
      delete data.manager_id_card;
      delete data.role_type;
      delete data.wb_date;
      delete data.scale_desc;
      delete data.data_from;

      if (company_name) {
        const company = await prisma.company.findFirst({
          where: { name: company_name },
          select: { id: true },
        });
        if (company) {
          company_id = company.id;
        } else {
          const company = await prisma.company.create({
            data: { name: company_name, role_type, social_credit_code },
            select: { id: true },
          });
          company_id = company.id;
        }
      }

      if (manager_name && manager_id_card && manager_name !== '--') {
        const result = await prisma.manager1.upsert({
          where: { name_id_card: { name: manager_name, id_card: manager_id_card } },
          create: { id_card: manager_id_card, name: manager_name, gender: getGender(manager_id_card) },
          update: { id_card: manager_id_card, name: manager_name, gender: getGender(manager_id_card) },
          select: { id: true },
        });
        manager_id = result.id;
      }

      const promises = [];

      if (proj_name && proj_name.length >= 2 && proj_no && proj_no.length > 2) {
        const desc = scale_desc && scale_desc.length > 10 ? scale_desc : undefined;
        const project = await prisma.project.upsert({
          where: { proj_name, proj_no },
          create: { proj_name, proj_no, total_area, proj_type, scale_desc },
          update: { proj_name, proj_no, total_area, proj_type, scale_desc: desc },
          select: { id: true },
        });
        proj_id = project.id;
      } else {
        return c.json({ msg: 'proj_name 和 proj_no 不能为空' }, 404);
      }

      const prismaArgs: Prisma.WinningBidderUpsertArgs = {
        select: { id: true, updated_at: true },
        where: { wb_no: data.wb_no },
        create: { ...data, wb_date, company_id, proj_id, manager_id, data_from, scale_desc },
        update: { ...update, wb_date, company_id, proj_id, manager_id, data_from, scale_desc },
      };
      promises.push(prisma.winningBidder.upsert(prismaArgs));

      if (manager_id) {
        const manager_id_company_id = { manager_id, company_id: company_id! };
        promises.push(prisma.managersOnCompanies.upsert({ select: { assigned_at: true }, where: { manager_id_company_id }, create: manager_id_company_id, update: manager_id_company_id }));

        const manager_id_project_id = { manager_id, project_id: proj_id! };
        promises.push(prisma.managersOnProjects.upsert({ select: { assigned_at: true }, where: { manager_id_project_id }, create: manager_id_project_id, update: manager_id_project_id }));
      }

      if (company_id && proj_id) {
        const company_id_proj_id = { company_id: company_id!, proj_id: proj_id! };
        promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
      }
      const [result] = await Promise.all(promises);

      if (manager_id) {
        const managersOnProjectCount = await prisma.managersOnProjects.count({ where: { manager_id } });
        if (managersOnProjectCount) {
          await prisma.manager1.update({ where: { id: manager_id }, data: { proj_count: managersOnProjectCount } });
        }
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
