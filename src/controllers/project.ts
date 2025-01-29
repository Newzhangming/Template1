import * as Sentry from '@sentry/bun';
import Bun from 'bun';
import type { Context } from 'hono';

import prisma, { type Prisma, prismaProject } from '../client/prisma';
import redis from '../client/redis.ts';
import {
  companyUpsertSchema,
  createSchema,
  createSelect,
  listSelect,
  type ProjectCompanyUpsert,
  type ProjectCreate,
  type ProjectUnitUpsert,
  type ProjectUpsert,
  tinyListSelect,
  unitUpsertSchema,
  upsertSchema,
} from '../schema/project.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class ProjectController {
  // 管理后台列表使用
  async findTinyList(c: Context) {
    const { proj_name, proj_no, data_level, pageIndex, pageSize } = c.req.query();
    try {
      const rdsKey = `project:${proj_name}-${proj_no}-${data_level}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) where.proj_name = { contains: proj_name };
      if (proj_no) where.proj_no = { equals: proj_no };
      if (data_level) where.data_level = data_level as Prisma.EnumDataLevelFilter;

      const prismaArgs: Prisma.ProjectFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: tinyListSelect,
        where,
        orderBy: { created_at: 'desc' },
      };
      const [result, total] = await Promise.all([prisma.project.findMany(prismaArgs), prisma.project.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Bun.env.REDIS_CACHE_EXPIRE!);
      }

      return c.json({ msg: 'success', total, data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  async findFirst(c: Context) {
    try {
      const { proj_name, proj_no, id } = c.req.query();
      const rdsKey = `project:${proj_name}-${proj_no}-${id}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const result = JSON.parse(cacheString);
        return c.json({ msg: 'success', data: result }, 200);
      }

      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) where.proj_name = proj_name;
      if (proj_no) where.proj_no = proj_no;
      if (id) where.id = id;

      const prismaArgs: Prisma.ProjectFindFirstArgs = { select: listSelect, where };
      const result = await prismaProject.project.findFirst(prismaArgs);
      if (result) {
        await redis.set(rdsKey, JSON.stringify(result), 'EX', Bun.env.REDIS_CACHE_EXPIRE!);
      }
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  async findMany(c: Context) {
    try {
      const { pageIndex, pageSize } = c.req.query();
      const where: Prisma.ProjectWhereInput = {};
      const prismaArgs: Prisma.ProjectFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { updated_at: 'desc' },
      };
      const [result, total] = await Promise.all([prismaProject.project.findMany(prismaArgs), prisma.project.count({ where })]);
      return c.json({ msg: 'success', total, data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      const body: ProjectCreate = await c.req.json();
      const { success, error, data } = createSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const prismaArgs: Prisma.ProjectCreateArgs = { select: createSelect, data };
      const result = await prismaProject.project.create(prismaArgs);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async upsert(c: Context) {
    try {
      const body: ProjectUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const update: Partial<ProjectUpsert> = {};
      if (data.proj_name) {
        update.proj_name = data.proj_name;
      }
      if (data.proj_no) {
        update.proj_no = data.proj_no;
      }
      if (data.total_area) {
        update.total_area = data.total_area;
      }
      if (data.proj_type) {
        update.proj_type = data.proj_type;
      }
      if (data.proj_use) {
        update.proj_use = data.proj_use;
      }
      if (data.address) {
        update.address = data.address;
      }
      if (data.region) {
        update.region = data.region;
      }
      if (data.scale_desc) {
        update.scale_desc = data.scale_desc;
      }
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      if (data.manager_name) {
        const manager = await prisma.manager.findFirst({
          where: { name: data.manager_name },
          select: { id: true },
        });
        if (manager) {
          update.manager_id = manager.id;
        }
        delete data.manager_name;
      }

      const prismaArgs: Prisma.ProjectUpsertArgs = {
        select: { id: true, proj_name: true },
        where: { proj_no: data.proj_no },
        create: data,
        update: update,
      };
      const result = await prismaProject.project.upsert(prismaArgs);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async unitUpsert(c: Context) {
    try {
      const body: ProjectUnitUpsert = await c.req.json();
      const { success, error, data } = unitUpsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const project = await prisma.project.findFirst({ where: { proj_no: data.proj_no }, select: { id: true } });
      if (!project) {
        return c.json({ msg: `无法根据项目编号:${data.proj_no}查询到项目信息` }, 200);
      }

      const promises = [];
      for (const unit of data.proj_units) {
        const unitData = {
          proj_id: project.id,
          unit_no: unit.unit_no,
          unit_name: unit.unit_name,
          unit_area: unit.unit_area,
          unit_cost: unit.unit_cost,
          height: unit.height,
        };
        promises.push(
          prisma.projectUnit.upsert({
            select: { id: true, updated_at: true },
            where: { proj_id_unit_no: { proj_id: project.id, unit_no: unit.unit_no } },
            create: unitData,
            update: unitData,
          }),
        );
      }
      const result = await Promise.all(promises);
      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async companyUpsert(c: Context) {
    try {
      const body: ProjectCompanyUpsert = await c.req.json();
      const { success, error, data } = companyUpsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const project = await prisma.project.findFirst({
        where: { proj_no: data.proj_no },
        select: { id: true },
      });
      if (!project) {
        return c.json({ msg: `无法根据项目编号:${data.proj_no}查询到项目信息` }, 200);
      }

      const companyPromises = [];
      for (const item of data.companies) {
        const companyData = { name: item.name, role_type: item.role_type, social_credit_code: item.social_credit_code };
        companyPromises.push(
          prisma.company.upsert({
            select: { id: true, name: true },
            where: { name: item.name },
            create: companyData,
            update: companyData,
          }),
        );
      }
      const companyResult = await Promise.all(companyPromises);

      const promises = [];
      for (const company of companyResult) {
        const company_id = company.id;
        const proj_id = project.id;
        promises.push(
          prisma.projBaseOnCompanies.upsert({
            select: { label: true },
            where: { company_id_proj_id: { company_id, proj_id } },
            create: { company_id, proj_id },
            update: { company_id, proj_id },
          }),
        );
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
