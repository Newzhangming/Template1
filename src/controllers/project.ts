import Bun from 'bun';
import type { Context } from 'hono';

import prisma, { type Prisma, type Project } from '../client/prisma';
import redis from '../client/redis.ts';
import { companyUpsertSchema, detailSelect, type ProjectCompanyUpsert, type ProjectUnitUpsert, type ProjectUpsert, tinyListSelect, unitUpsertSchema, upsertSchema } from '../schema/project.ts';
import { removeScanKeys } from '../utils/cache.ts';
import { toNullableDate } from '../utils/date.ts';
import { getSkip, getTake } from '../utils/digital.ts';
import { getGender } from '../utils/strings.ts';

export class ProjectController {
  // 管理后台列表使用
  async findList(c: Context) {
    const {
      proj_name,
      proj_no,
      proj_use,
      region,
      data_level,
      wb_data_level,
      contract_data_level,
      cp_data_level,
      af_data_level,
      tech_data_level,
      conclusion,
      proj_type,
      date_logic,
      single_condition,
      pageIndex = 1,
      pageSize = 10,
    } = c.req.query();
    try {
      const rdsKey = `project:${proj_name}-${proj_no}-${proj_use}-${data_level}-${wb_data_level}-${contract_data_level}-${cp_data_level}-${af_data_level}-${tech_data_level}-${conclusion}-${proj_type}-${date_logic}-${pageIndex}-${pageSize}`;

      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) where.proj_name = { contains: proj_name.trim() };
      if (proj_no) where.proj_no = { equals: proj_no.trim() };
      const levels = ['A', 'B', 'C', 'D'];
      if (levels.includes(data_level)) {
        where.data_level = data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(data_level) + 1) } as Prisma.EnumDataLevelFilter);
      }
      if (conclusion) where.conclusion = conclusion.trim();
      if (proj_use) where.proj_use = { contains: proj_use.trim() };
      if (proj_type) where.proj_type = { equals: proj_type };
      if (date_logic) where.date_logic = Number(date_logic);
      if (region) where.region = { contains: region };

      // 招投标
      if (levels.includes(wb_data_level)) {
        where.winning_bidder = { some: { data_level: wb_data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(wb_data_level) + 1) } as Prisma.EnumDataLevelFilter) } };
      }
      // 合同
      if (levels.includes(contract_data_level)) {
        where.contracts = { some: { data_level: contract_data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(contract_data_level) + 1) } as Prisma.EnumDataLevelFilter) } };
      }
      // 施工许可
      if (levels.includes(cp_data_level)) {
        where.construction_permits = { some: { data_level: cp_data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(cp_data_level) + 1) } as Prisma.EnumDataLevelFilter) } };
      }
      // 竣工验收
      if (levels.includes(af_data_level)) {
        where.acceptance_filings = { some: { data_level: af_data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(af_data_level) + 1) } as Prisma.EnumDataLevelFilter) } };
      }
      // 技术指标
      if (levels.includes(tech_data_level)) {
        where.proj_tech_kpis = { some: { data_level: tech_data_level === 'A' ? 'A' : ({ in: levels.slice(0, levels.indexOf(tech_data_level) + 1) } as Prisma.EnumDataLevelFilter) } };
      }
      if (single_condition) {
        where.data_level = { in: ['A', 'B'] } as Prisma.EnumDataLevelFilter;
        where.acceptance_filings = { some: { data_level: { in: ['A', 'B'] } as Prisma.EnumDataLevelFilter } };
        // where.proj_tech_kpis = { some: { data_level: { in: ['A', 'B'] } as Prisma.EnumDataLevelFilter } };
        where.total_area = { gte: 60000 };
        where.acceptance_filings = { some: { proj_start_date: { gte: '2023-01-01' }, af_date: { gte: '2026-01-01' } } };
      }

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

      type extraTypes = {
        winning_bidder: [{ wb_date: string }];
        contracts: [{ sign_date: string }];
        construction_permits: [{ cp_date: string }];
        acceptance_filings: [{ proj_start_date: string; af_date: string }];
      };
      const result: Partial<(Project & extraTypes) | null> = await prisma.project.findFirst(prismaArgs);
      let finalResult = result;
      if (result) {
        // 招投标日期
        const wbDate = toNullableDate(result?.winning_bidder?.[0]?.wb_date);
        // 合同登记日期
        const contDate = toNullableDate(result?.contracts?.[0]?.sign_date);
        // 施工许可日期
        const cpDate = toNullableDate(result?.construction_permits?.[0]?.cp_date);
        // 实际开工日期
        const actualDate = toNullableDate(result?.acceptance_filings?.[0]?.proj_start_date);
        // 竣工验收日期
        const afDate = toNullableDate(result?.acceptance_filings?.[0]?.af_date);
        // 判断条件： 招投标日期要小于等于合同登记日期，合同登记日期要小于等于施工许可日期，施工许可日期要小于等于实际开工日期，实际开工日期要小于竣工验收日期，那date_logic就等于 1，否则就等于 -1
        const date_logic = wbDate && contDate && cpDate && actualDate && afDate ? (wbDate <= contDate && contDate <= cpDate && cpDate <= actualDate && actualDate < afDate ? 1 : -1) : -1;
        finalResult = { ...result, date_logic };
        await Promise.all([
          redis.set(rdsKey, JSON.stringify(finalResult), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 20), // 设置缓存
          result.date_logic !== 1 && prisma.project.update({ where: { id: result.id }, data: { date_logic } }),
        ]);
      }

      return c.json({ msg: 'success', data: finalResult }, 200);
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
        const manager_id_project_id = { manager_id: manager.id, project_id: project.id };
        await prisma.managersOnProjects.upsert({ select: { assigned_at: true }, where: { manager_id_project_id }, create: manager_id_project_id, update: manager_id_project_id });

        if (manager.id) {
          const managersOnProjectCount = await prisma.managersOnProjects.count({ where: { manager_id: manager.id } });
          if (managersOnProjectCount) {
            promises.push(prisma.manager1.update({ where: { id: manager.id }, data: { proj_count: managersOnProjectCount } }));
          }
        }
      }

      const result = await Promise.all(promises);
      return c.json({ msg: 'success', data: result.length }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async performance(c: Context) {
    const { keyword, pageIndex = 1, pageSize = 10 } = c.req.query();
    const rdsKey = `project-performance:${keyword}-${pageIndex}-${pageSize}`;
    const cacheString = await redis.get(rdsKey);
    if (cacheString) {
      const { total, result } = JSON.parse(cacheString);
      return c.json({ msg: 'success', total, data: result }, 200);
    }

    const where: Prisma.ProjectWhereInput = {};
    const select: Prisma.ProjectSelect = { id: true };

    if (keyword === 'single_condition') {
      select.proj_name = true;
      select.proj_no = true;
      select.total_area = true;
      select.data_level = true;
      select.construction_permits = { select: { cp_date: true } };
      select.managers = { select: { manager: { select: { name: true, certs: { select: { company: { select: { name: true } }, experiences: { select: { start_date: true, end_date: true } } } } } } } };
      select.acceptance_filings = {
        select: {
          actual_area: true,
          data_level: true,
          managers: { select: { manager: { select: { name: true } } } },
          companies: { select: { company: { select: { name: true } } } },
          proj_start_date: true,
          af_date: true,
        },
      };

      const data_level = { in: ['A', 'B'] } as Prisma.EnumDataLevelFilter;
      where.data_level = data_level;
      where.total_area = { gte: 60000 };
      where.acceptance_filings = {
        some: {
          data_level,
          proj_start_date: { not: null },
          af_date: { not: null },
          managers: { some: { manager: { certs: { some: { experiences: { some: { start_date: { not: null }, end_date: { not: null } } } } } } } },
        },
      };
    }

    const prismaArgs: Prisma.ProjectFindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select, where, orderBy: { created_at: 'desc' } };
    const [result, total] = await Promise.all([prisma.project.findMany(prismaArgs), prisma.project.count({ where })]);

    if (result && total) {
      await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!));
    }

    return c.json({ msg: 'success', total, data: result }, 200);
  }
}
