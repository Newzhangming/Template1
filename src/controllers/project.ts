import Bun from 'bun';
import type { Context } from 'hono';

import prisma, { type Prisma } from '../client/prisma';
import redis from '../client/redis.ts';
import { companyUpsertSchema, detailSelect, type ProjectCompanyUpsert, type ProjectUnitUpsert, type ProjectUpsert, tinyListSelect, unitUpsertSchema, upsertSchema } from '../schema/project.ts';
import { removeScanKeys } from '../utils/cache.ts';
import { getSkip, getTake } from '../utils/digital.ts';
import { getGender } from '../utils/strings.ts';

export class ProjectController {
  // 管理后台列表使用
  async findList(c: Context) {
    const { proj_name, proj_no, proj_use, data_level, conclusion, pageIndex = 1, pageSize = 10 } = c.req.query();
    try {
      const rdsKey = `project:${proj_name}-${proj_no}-${proj_use}-${data_level}-${conclusion}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) where.proj_name = { contains: proj_name };
      if (proj_no) where.proj_no = { equals: proj_no };
      const levels = ['A', 'B', 'C', 'D'];
      if (levels.includes(data_level)) {
        where.data_level = data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(data_level) + 1) } as Prisma.EnumDataLevelFilter);
      }
      if (conclusion) where.conclusion = conclusion;
      if (proj_use) where.proj_use = { contains: proj_use };

      const prismaArgs: Prisma.ProjectFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: tinyListSelect,
        where,
        orderBy: { created_at: 'desc' },
      };
      const [result, total] = await Promise.all([prisma.project.findMany(prismaArgs), prisma.project.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 2);
      }

      return c.json({ msg: 'success', total, data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  async findFirst(c: Context) {
    try {
      const { proj_name, proj_no, id } = c.req.query();
      // 缓存key的顺序不能变动，要与upsert方法里保持一致
      const rdsKey = `project_detail:${proj_no}-${proj_name}-${id}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const result = JSON.parse(cacheString);
        return c.json({ msg: 'success', data: result }, 200);
      }

      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) where.proj_name = proj_name;
      if (proj_no) where.proj_no = proj_no;
      if (id) where.id = id;

      const prismaArgs: Prisma.ProjectFindFirstArgs = { select: detailSelect, where };
      const result = await prisma.project.findFirst(prismaArgs);
      if (result) {
        await redis.set(rdsKey, JSON.stringify(result), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 10);
      }
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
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
      if (data.data_level) {
        update.data_level = data.data_level;
      }
      const extra = {
        scale_desc: data.scale_desc && data.scale_desc !== '--' ? data.scale_desc : undefined,
        source_id: data.source_id || undefined,
        data_from: data.data_from && data.data_from !== '--' ? data.data_from : undefined,
        conclusion: data.conclusion || undefined,
        remark: data.remark || undefined,
      };

      if (data.manager_name && data.manager_name !== '--') {
        const manager = await prisma.manager1.findFirst({ where: { name: data.manager_name }, select: { id: true } });
        if (manager) {
          update.manager_id = manager.id;
          data.manager_id = manager.id;
        }
        delete data.manager_name;
      }

      const prismaArgs: Prisma.ProjectUpsertArgs = {
        select: { id: true, proj_name: true, proj_no: true },
        where: { proj_no: data.proj_no },
        create: { ...data, ...extra },
        update: { ...update, ...extra },
      };
      const [result] = await Promise.all([prisma.project.upsert(prismaArgs), removeScanKeys(redis, `project_detail:${data.proj_no}`)]);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async unitUpsert(c: Context) {
    try {
      const body: ProjectUnitUpsert = await c.req.json();
      const { success, error, data } = unitUpsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const project = await prisma.project.findFirst({ where: { proj_no: data.proj_no }, select: { id: true } });
      if (!project) {
        return c.json({ msg: `无法根据项目编号:${data.proj_no}查询到项目信息` }, 200);
      }

      const promises = [];
      for (const unit of data.proj_units) {
        const unitData = { proj_id: project.id, unit_no: unit.unit_no, unit_name: unit.unit_name, unit_area: unit.unit_area, unit_cost: unit.unit_cost, height: unit.height };
        promises.push(prisma.projectUnit.upsert({ select: { id: true }, where: { proj_id_unit_no: { proj_id: project.id, unit_no: unit.unit_no } }, create: unitData, update: unitData }));
      }
      const result = await Promise.all(promises);
      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async companyUpsert(c: Context) {
    try {
      const body: ProjectCompanyUpsert = await c.req.json();
      const { success, error, data } = companyUpsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const project = await prisma.project.findFirst({ where: { proj_no: data.proj_no }, select: { id: true } });
      if (!project) {
        return c.json({ msg: `无法根据项目编号:${data.proj_no}查询到项目信息` }, 200);
      }

      const companyPromises = [];
      const managerPromises = [];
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

        if (item.manager_name && item.id_card && item.manager_name !== '--') {
          const managerData = { name: item.manager_name, id_card: item.id_card, gender: getGender(item.id_card) };
          managerPromises.push(
            prisma.manager1.upsert({
              select: { id: true, name: true },
              where: { name_id_card: { name: item.manager_name, id_card: item.id_card } },
              create: managerData,
              update: managerData,
            }),
          );
        }
      }
      const companyResult = await Promise.all(companyPromises);
      const managerResult = await Promise.all(managerPromises);

      const promises = [];
      for (const company of companyResult) {
        const company_id_proj_id = { company_id: company.id, proj_id: project.id };
        promises.push(prisma.projBaseOnCompanies.upsert({ select: { assigned_at: true }, where: { company_id_proj_id }, create: company_id_proj_id, update: company_id_proj_id }));
      }

      for (const manager of managerResult) {
        // promises.push(prisma.project.update({ where: { id: project.id }, data: { manager_id: manager.id } }));
        const manager_id_project_id = { manager_id: manager.id, project_id: project.id };
        await prisma.managersOnProjects.upsert({
          select: { assigned_at: true },
          where: { manager_id_project_id },
          create: manager_id_project_id,
          update: manager_id_project_id,
        });
      }

      const result = await Promise.all(promises);
      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
