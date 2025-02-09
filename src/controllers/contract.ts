import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type ContractUpsert, type ContractUpsertV2, listSelect, upsertSchema, upsertSchemaV2 } from '../schema/contract.ts';
import { toNullableDate } from '../utils/date.ts';

export class ContractController {
  public async upsert(c: Context) {
    try {
      const body: ContractUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update: Partial<ContractUpsert> = {};
      if (data.cont_no) {
        update.cont_no = data.cont_no;
      }
      if (data.cont_amount) {
        update.cont_amount = data.cont_amount;
      }
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      const sign_date = data.sign_date ? new Date(data.sign_date) : undefined;

      let company_id = '';
      let proj_id = '';
      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const company_name = data.company_name;
      const scale_desc = data.scale_desc;

      delete data.proj_no;
      delete data.company_name;
      delete data.scale_desc;
      delete data.proj_name;

      const promises = [];

      if (proj_no) {
        const project = await prisma.project.findFirst({ where: { proj_no }, select: { id: true, scale_desc: true } });
        if (project) {
          proj_id = project.id;
          if (!project.scale_desc) {
            promises.push(prisma.project.update({ where: { id: project.id }, data: { scale_desc } }));
          }
        } else {
          return c.json({ msg: `无法根据 ${proj_no} 查询到项目记录` }, 404);
        }
      } else if (proj_name) {
        const project = await prisma.project.findFirst({ where: { proj_name }, select: { id: true, scale_desc: true } });
        if (project) {
          proj_id = project.id;
          if (!project.scale_desc) {
            promises.push(prisma.project.update({ where: { id: project.id }, data: { scale_desc } }));
          }
        } else {
          return c.json({ msg: `无法根据 ${proj_name} 查询到项目记录` }, 404);
        }
      } else {
        return c.json({ msg: 'proj_name 项目名称不能为空' }, 200);
      }

      if (company_name) {
        const company = await prisma.company.findFirst({ where: { name: company_name }, select: { id: true } });
        if (company) {
          company_id = company.id;
        } else {
          return c.json({ msg: `无法根据 ${company_name} 查询到公司记录` }, 404);
        }
      } else {
        return c.json({ msg: 'company_name 公司名称不能为空' }, 200);
      }

      const company_id_proj_id = { company_id, proj_id };
      promises.push(prisma.projBaseOnCompanies.upsert({ where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
      const prismaArgs: Prisma.ContractUpsertArgs = {
        select: listSelect,
        where: { cont_no: data.cont_no },
        create: { ...data, ...company_id_proj_id, sign_date },
        update: { ...update, ...company_id_proj_id, sign_date },
      };
      promises.push(prisma.contract.upsert(prismaArgs));
      promises.push(
        prisma.contract1.upsert({
          where: { cont_no: data.cont_no },
          create: { ...data, ...company_id_proj_id, sign_date },
          update: { ...update, ...company_id_proj_id, sign_date },
          select: { id: true },
        }),
      );

      const results = await Promise.all(promises);

      return c.json({ msg: 'success', data: results.pop() }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async upsertV2(c: Context) {
    try {
      const body: ContractUpsertV2 = await c.req.json();
      const { success, error, data } = upsertSchemaV2.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      let proj_id = '';
      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const proj_type = data.proj_type;
      const total_area = data.total_area;

      if (proj_name && proj_name.length > 2 && proj_no && proj_no.length > 2) {
        const project = await prisma.project.upsert({
          where: { proj_name, proj_no },
          create: { proj_name, proj_no, total_area, proj_type },
          update: { proj_name, proj_no, total_area, proj_type },
        });
        proj_id = project.id;
      } else {
        return c.json({ msg: 'proj_name 和 proj_no 不能为空' }, 200);
      }

      const promises = [];
      const records = data?.records || [];
      for (const record of records) {
        if (record) {
          const sign_date = toNullableDate(record.sign_date);
          const company_name = record.company_name!;
          const code = record.social_credit_code && record.social_credit_code.length > 5 ? record.social_credit_code : undefined;
          const company = await prisma.company.upsert({
            where: { name: company_name },
            create: { name: company_name, social_credit_code: record.social_credit_code },
            update: { name: company_name, social_credit_code: code },
            select: { id: true },
          });
          delete record.company_name;
          delete record.social_credit_code;

          const company_id = company.id;
          promises.push(
            prisma.contract1.upsert({
              where: { cont_no: record.cont_no },
              create: { ...record, company_id, proj_id, sign_date },
              update: { ...record, company_id, proj_id, sign_date },
              select: { id: true },
            }),
          );

          const company_id_proj_id = { company_id, proj_id };
          promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
        }
      }

      const results = await Promise.all(promises);

      return c.json({ msg: 'success', data: results.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
