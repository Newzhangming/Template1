import type { Context } from 'hono';

import prisma from '../client/prisma';
import { type ContractUpsert, upsertSchema } from '../schema/contract.ts';

export class ContractController {
  public async upsert(c: Context) {
    try {
      const body: ContractUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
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
      const proj_type = data.proj_type;
      const total_area = data.total_area;
      const company_name = data.company_name;
      const social_credit_code = data.social_credit_code;
      const scale_desc = data.scale_desc && data.scale_desc !== '--' ? data.scale_desc : undefined;
      const data_from = data.data_from && data.data_from !== '--' ? data.data_from : undefined;

      delete data.proj_no;
      delete data.proj_type;
      delete data.total_area;
      delete data.company_name;
      delete data.social_credit_code;
      delete data.scale_desc;
      delete data.proj_name;
      delete data.data_from;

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

      if (company_name) {
        const code = social_credit_code && social_credit_code.length > 5 ? social_credit_code : undefined;
        const company = await prisma.company.upsert({
          where: { name: company_name },
          create: { name: company_name, social_credit_code },
          update: { name: company_name, social_credit_code: code },
          select: { id: true },
        });
        company_id = company.id;
      } else {
        return c.json({ msg: 'company_name 不能为空' }, 404);
      }

      const company_id_proj_id = { company_id, proj_id };
      if (company_id && proj_id) {
        promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
      }
      promises.push(
        prisma.contract1.upsert({
          where: { cont_no: data.cont_no },
          create: { ...data, ...company_id_proj_id, sign_date, data_from, scale_desc },
          update: { ...update, ...company_id_proj_id, sign_date, data_from, scale_desc },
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

  /*
  public async upsertV2(c: Context) {
    try {
      const body: ContractUpsertV2 = await c.req.json();
      const { success, error, data } = upsertSchemaV2.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      let proj_id = '';
      const proj_name = data.proj_name;
      const proj_no = data.proj_no;
      const proj_type = data.proj_type;
      const total_area = data.total_area;

      if (proj_name && proj_name.length >= 2 && proj_no && proj_no.length > 2) {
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
   */
}
