import * as Sentry from '@sentry/bun';
import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import { type ContractUpsert, listSelect, upsertSchema } from '../schema/contract.ts';

export class ContractController {
  public async upsert(c: Context) {
    try {
      const body: ContractUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update: Partial<ContractUpsert> = {};
      if (data.proj_id) {
        update.proj_id = data.proj_id;
      }
      if (data.company_id) {
        update.company_id = data.company_id;
      }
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

      let company_id = data.company_id || '';
      let proj_id = data.proj_id || '';
      const proj_name = data.proj_name;
      const company_name = data.company_name;
      const scale_desc = data.scale_desc;

      delete data.proj_no;
      delete data.company_name;
      delete data.scale_desc;
      delete data.proj_name;
      delete data.proj_id;

      if (proj_name && !proj_id) {
        const project = await prisma.project.findFirst({
          where: { proj_name },
          select: { id: true, scale_desc: true },
        });
        if (project) {
          proj_id = project.id;
          if (!project.scale_desc) {
            await prisma.project.update({ where: { id: project.id }, data: { scale_desc } });
          }
        }
      } else {
        return c.json({ msg: 'proj_name 项目名称不能为空' }, 200);
      }
      if (!data?.company_id && company_name) {
        const company = await prisma.company.findFirst({
          where: { name: company_name },
          select: { id: true },
        });
        if (company) {
          company_id = company.id;
        }
      }

      if (company_id && proj_id) {
        await prisma.projBaseOnCompanies.upsert({
          where: { company_id_proj_id: { company_id, proj_id } },
          create: { company_id, proj_id },
          update: { company_id, proj_id },
        });
      }

      const prismaArgs: Prisma.ContractUpsertArgs = {
        select: listSelect,
        where: { cont_no: data.cont_no },
        create: { ...data, sign_date, proj_id, company_id },
        update: { ...update, sign_date, proj_id, company_id },
      };
      const result = await prisma.contract.upsert(prismaArgs);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
