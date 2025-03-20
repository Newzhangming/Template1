import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { IdSchema } from '../schema/common.ts';
import {
  findFirstSchema,
  firstSelect,
  listSelect,
  type Manager,
  managerSchema,
  type ManagerUpsert,
  type ManagerV2Patch,
  type ManagerV2Upsert,
  patchV2Schema,
  upsertSchema,
  upsertSelect,
  upsertV2Schema,
} from '../schema/manager.ts';
import { removeScanKeys } from '../utils/cache.ts';
import { toDate, toNullableDate } from '../utils/date.ts';
import { getSkip, getTake } from '../utils/digital.ts';
import { getGender } from '../utils/strings.ts';
import transformJson from '../utils/transform-track.ts';

export class ManagerController {
  public async findFirst(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = findFirstSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const rdsKey = `manager:id-${data.id || ''}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const result = JSON.parse(cacheString);
        return c.json({ msg: 'success', data: result }, 200);
      }

      const where: Prisma.Manager1WhereInput = {};
      if (data.id) {
        where.id = data.id;
      } else if (data.name && data.id_card) {
        where.name = data.name;
        where.id_card = data.id_card;
      }

      const prismaArgs: Prisma.Manager1FindFirstArgs = { select: firstSelect, where };

      const result = await prisma.manager1.findFirst(prismaArgs);
      if (result) {
        const promises = [];
        const [projCount, kpiCount] = await Promise.all([prisma.managersOnProjects.count({ where: { manager_id: result.id } }), prisma.managerTechKPI.count({ where: { manager_id: result.id } })]);

        const mgrData: Prisma.Manager1UncheckedUpdateInput = { proj_count: undefined, tech_kpi_count: undefined };
        if (projCount && result.proj_count !== projCount) mgrData.proj_count = projCount;
        if (kpiCount && result.tech_kpi_count !== kpiCount) mgrData.tech_kpi_count = kpiCount;
        if (projCount || kpiCount) {
          promises.push(prisma.manager1.update({ where: { id: result.id }, data: mgrData }));
          promises.push(removeScanKeys(redis, `manager:`));
        }

        promises.push(redis.set(rdsKey, JSON.stringify(result), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 5));
        await Promise.all(promises);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findMany(c: Context) {
    try {
      const { name, id_card, proj_count, exp_count, cert_name, cert_status, tech_kpi_count, proj_type, major, pageIndex = 1, pageSize = 10 } = c.req.query();
      const rdsKey = `manager:${name}-${id_card}-${proj_count}-${exp_count}-${cert_name}-${cert_status}-${tech_kpi_count}-${proj_type}-${major}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.Manager1WhereInput = {};
      if (name) where.name = { contains: name.trim() };
      if (id_card) where.id_card = id_card.trim();
      if (proj_count) where.proj_count = { gte: Number(proj_count) || 1 };
      if (exp_count) where.exp_count = { gte: Number(exp_count) || 1 };
      if (cert_name) where.cert_name = { contains: cert_name.trim() };
      if (cert_status) {
        where.cert_status = { equals: cert_status.trim() };
        if (cert_status === '待查') where.cert_status = { equals: null };
      }
      if (tech_kpi_count) where.tech_kpi_count = { gte: Number(tech_kpi_count.trim()) || 1 };
      if (proj_type) where.projects = { some: { project: { proj_type } } };
      if (major) where.certs = { some: { OR: [{ major }, { major_2: major }, { major_3: major }, { major_4: major }, { major_5: major }] } };

      const orderBy: Prisma.Manager1OrderByWithRelationInput = { updated_at: 'desc' };
      const prismaArgs: Prisma.Manager1FindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select: listSelect, where, orderBy };

      const [result, total] = await Promise.all([prisma.manager1.findMany(prismaArgs), prisma.manager1.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 3);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async noLendingTo(c: Context) {
    try {
      const { pageIndex = 1, pageSize = 10 } = c.req.query();
      const where: Prisma.Manager1WhereInput = { deleted: 'no', lending_no: { not: { equals: null } }, lending_to: { equals: null } };
      const prismaArgs: Prisma.Manager1FindManyArgs = {
        select: { id: true, name: true, lending_no: true },
        where,
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
      };
      const [result, total] = await Promise.all([prisma.manager1.findMany(prismaArgs), prisma.manager1.count({ where })]);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async noCertNames(c: Context) {
    try {
      const { pageIndex = 1, pageSize = 10 } = c.req.query();
      const where: Prisma.Manager1WhereInput = { cert_name: { equals: null }, id_card: { not: { equals: '--' } }, cert_status: { equals: null } };
      const prismaArgs: Prisma.Manager1FindManyArgs = {
        select: { id: true, name: true, id_card: true, cert_name: true, lending_no: true },
        where,
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
      };
      const [result, total] = await Promise.all([prisma.manager1.findMany(prismaArgs), prisma.manager1.count({ where })]);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  // 获取信息残缺的项目经理信息
  public async findManyDeformity(c: Context) {
    try {
      const { pageIndex = 1, pageSize = 10 } = c.req.query();
      // 原来的查询条件
      // const where: Prisma.Manager1WhereInput = { name: { not: { contains: '/' } }, cert_name: { equals: null }, id_card: { not: { equals: '--' } } };
      const where: Prisma.Manager1WhereInput = { name: { not: { contains: '/' } }, id_card: { not: { equals: '--' } }, certs: { none: {} } };
      const select = { id: true, name: true, id_card: true, updated_at: true };
      const prismaArgs: Prisma.Manager1FindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select, where, orderBy: { updated_at: 'asc' } };
      const [result, total] = await Promise.all([prisma.manager1.findMany(prismaArgs), prisma.manager1.count({ where })]);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async create(c: Context) {
    try {
      const body: Manager = await c.req.json();
      const { success, data, error } = managerSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const one = await prisma.manager1.findFirst({ select: { id: true }, where: { id_card: data.id_card, name: data.name } });
      if (one) {
        return c.json({ msg: '该项目经理已存在' }, 200);
      }

      const inputData = { ...data, gender: getGender(data.id_card) };
      const result = await prisma.manager1.create({ data: inputData, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 201);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async delete(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = IdSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      // const project = await prisma.project.findFirst({ select: { id: true }, where: { manager_id: data.id } });
      // if (project) {
      //   return c.json({ msg: '该项目经理已关联项目，无法删除' }, 400);
      // }

      const result = await prisma.manager1.delete({ where: { id: data.id } });
      if (result) {
        const rdsKey = `manager:id-${data.id || ''}`;
        await redis.del(rdsKey);
      }

      await Promise.all([
        prisma.manager1.delete({ where: { id: data.id } }),
        prisma.managersOnCompanies.deleteMany({ where: { manager_id: data.id } }),
        prisma.managerExperience.deleteMany({ where: { manager_id: data.id } }),
        prisma.managerTechKPI.deleteMany({ where: { manager_id: data.id } }),
        prisma.managerCert.deleteMany({ where: { manager_id: data.id } }),
      ]);

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  // 软删除项目经理(在四库一平台搜索不到，就在我们库里删除)
  public async patch(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = IdSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }
      const result = await prisma.manager1.update({ where: { id: data.id }, data: { deleted: 'yes' } });
      if (result) {
        const rdsKey = `manager:id-${result.id || ''}`;
        await redis.del(rdsKey);
      }
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  // 给从小程序采集的RPA使用
  public async patchV2(c: Context) {
    try {
      const { id } = c.req.query();
      const { error } = IdSchema.safeParse({ id });
      if (error) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }
      const body: ManagerV2Patch = await c.req.json();
      const { data } = patchV2Schema.safeParse(body);
      const patchData = Object.fromEntries(Object.entries({ ...data }).filter(([, value]) => value && value !== '--')) as Prisma.Manager1UncheckedUpdateInput;
      const result = await prisma.manager1.update({ where: { id }, data: patchData });
      if (result) {
        const rdsKey = `manager:id-${id || ''}`;
        await redis.del(rdsKey);
      }
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  // 以旧经理换新经理
  public async replace(c: Context) {
    try {
      const { old_id, new_id } = await c.req.json();
      // const projects = await prisma.project.findMany({ select: { id: true, manager_id: true }, where: { manager_id: old_id } });
      const promises = [];
      // if (Array.isArray(projects)) {
      //   for (const project of projects) {
      //     promises.push(prisma.project.update({ where: { id: project.id }, data: { manager_id: new_id } }));
      //   }
      // }

      const winning_bidders = await prisma.winningBidder.findMany({ select: { id: true, manager_id: true }, where: { manager_id: old_id } });
      if (Array.isArray(winning_bidders)) {
        for (const item of winning_bidders) {
          promises.push(prisma.winningBidder.update({ select: { id: true }, where: { id: item.id }, data: { manager_id: new_id } }));
        }
      }

      // const managers_on_companies = await prisma.managersOnCompanies.findMany({ select: { company_id: true, manager_id: true, manager1_id: true }, where: { manager1_id: old_id } });
      // if (Array.isArray(managers_on_companies)) {
      //   for (const item of managers_on_companies) {
      //     promises.push(
      //       prisma.managersOnCompanies.deleteMany({
      //         where: { company_id: item.company_id, manager_id: old_id },
      //       }),
      //       prisma.managersOnCompanies.upsert({
      //         create: { company_id: item.company_id, manager_id: new_id },
      //         update: { company_id: item.company_id, manager_id: new_id },
      //         where: { manager_id_company_id: { company_id: item.company_id, manager_id: new_id } },
      //       }),
      //     );
      //   }
      // }

      const managerExperiences = await prisma.managerExperience.findMany({ select: { id: true, cert_id: true, company_id: true, manager_id: true }, where: { manager_id: old_id } });
      if (Array.isArray(managerExperiences)) {
        for (const item of managerExperiences) {
          promises.push(
            prisma.managerExperience.update({
              where: { id: item.id },
              data: { manager_id: new_id },
            }),
          );
        }
      }

      const constructionPermits = await prisma.constructionPermit.findMany({ select: { id: true, manager_id: true }, where: { manager_id: old_id } });
      if (Array.isArray(constructionPermits)) {
        for (const item of constructionPermits) {
          promises.push(
            prisma.constructionPermit.update({
              where: { id: item.id },
              data: { manager_id: new_id },
            }),
          );
        }
      }

      const managerTechKPIs = await prisma.managerTechKPI.findMany({ select: { id: true, manager_id: true }, where: { manager_id: old_id } });
      if (Array.isArray(managerTechKPIs)) {
        for (const item of managerTechKPIs) {
          promises.push(
            prisma.managerTechKPI.update({
              where: { id: item.id },
              data: { manager_id: new_id },
            }),
          );
        }
      }

      const managerCerts = await prisma.managerCert.findMany({ select: { id: true, manager_id: true }, where: { manager_id: old_id } });
      if (Array.isArray(managerCerts)) {
        for (const item of managerCerts) {
          promises.push(
            prisma.managerCert.update({
              where: { id: item.id },
              data: { manager_id: new_id },
            }),
          );
        }
      }

      // 删除旧项目经理数据
      // promises.push(prisma.manager1.delete({ select: { id: true }, where: { id: old_id } }));

      const result = await Promise.all(promises);

      return c.json({ msg: 'success', data: { result } }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async update(c: Context) {
    try {
      const query = c.req.query();
      const idSchema = IdSchema.safeParse(query);
      if (!idSchema.success) {
        return c.json({ msg: idSchema.error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const body: ManagerUpsert = await c.req.json();
      const { success, data, error } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const inputData = { ...data, gender: getGender(data.id_card) };

      const result = await prisma.manager1.update({ select: upsertSelect, where: { id: query.id }, data: inputData });
      if (result) {
        const rdsKey = `manager:id-${result.id || ''}`;
        await redis.del(rdsKey);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async upsert(c: Context) {
    try {
      const body: ManagerUpsert = await c.req.json();
      const { success, data, error } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }
      const records = data?.records;
      delete data.records;
      data.gender = getGender(data.id_card);

      const update = Object.fromEntries(Object.entries({ ...data }).filter(([, value]) => !!value)) as Prisma.Manager1UncheckedUpdateInput;
      const valid_date = toDate(data.valid_date);

      const prismaArgs: Prisma.Manager1UpsertArgs = {
        where: { name_id_card: { name: data.name, id_card: data.id_card } },
        update: { ...update, valid_date },
        create: { ...data, valid_date },
        select: upsertSelect,
      };

      const result = await prisma.manager1.upsert(prismaArgs);
      const manager_id = result.id;
      const promises = [];

      if (records) {
        const newRecords = transformJson(records);
        for (const record of newRecords) {
          if (record.company_name) {
            const company = await prisma.company.upsert({ create: { name: record.company_name }, update: { name: record.company_name }, where: { name: record.company_name }, select: { id: true } });
            const company_id = company.id;
            promises.push(
              prisma.managerExperience.upsert({
                where: { manager_id_cert_id_start_date: { manager_id, cert_id: '', start_date: new Date(record.start_date) } },
                update: { company_id, manager_id, desc: record.desc, start_date: toNullableDate(record.start_date), end_date: toNullableDate(record.end_date) },
                create: { company_id, manager_id, desc: record.desc, start_date: toNullableDate(record.start_date), end_date: toNullableDate(record.end_date) },
              }),
            );
          }
        }
      }

      const experience = await Promise.all(promises);

      if (result) {
        const rdsKey = `manager:id-${result.id || ''}`;
        await redis.del(rdsKey);
      }

      return c.json({ msg: 'success', data: experience.length || result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async upsertV2(c: Context) {
    try {
      const body: ManagerV2Upsert = await c.req.json();
      const { success, data, error } = upsertV2Schema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const name = data.name;
      const id_card = data.id_card;
      const lending_to = data.lending_to || undefined;
      const source_id = data.source_id || undefined;
      const certs = data.certs || [];
      // 注意：这一行 lending_no 是为了补充到老数据表(manager1)里，新的lending_no写在managerCert表里了
      const lending_no = certs?.[0]?.lending_no || undefined;

      const name_id_card = { name, id_card };
      const cert_status = source_id || lending_to || certs.length ? '有效' : undefined;
      const deleted = source_id || lending_to || certs.length ? 'no' : undefined;
      const mgrData = { ...name_id_card, lending_to, lending_no, source_id, gender: getGender(id_card), cert_status, deleted };
      const manager = await prisma.manager1.upsert({ where: { name_id_card }, update: mgrData, create: mgrData, select: { id: true } });

      for (const cert of certs) {
        if (cert.cert_name) {
          const certCompany = await prisma.company.upsert({ where: { name: cert.company_name }, update: { name: cert.company_name }, create: { name: cert.company_name }, select: { id: true } });

          const managerCertData = {
            cert_name: cert.cert_name || undefined,
            lending_no: cert.lending_no || undefined,
            major: cert.major || undefined,
            valid_date: toDate(cert.valid_date),
            major_2: cert.major_2 || undefined,
            valid_date_2: toDate(cert.valid_date_2),
            major_3: cert.major_3 || undefined,
            valid_date_3: toDate(cert.valid_date_3),
            major_4: cert.major_4 || undefined,
            valid_date_4: toDate(cert.valid_date_4),
            major_5: cert.major_5 || undefined,
            valid_date_5: toDate(cert.valid_date_5),
            manager_id: manager.id,
            company_id: certCompany.id,
          };

          const mgrCertWhere = { manager_id_cert_name: { manager_id: manager.id, cert_name: cert.cert_name } };
          const managerCert = await prisma.managerCert.upsert({ create: managerCertData, update: managerCertData, where: mgrCertWhere });
          const manager_id_company_id = { manager_id: manager.id, company_id: certCompany.id };
          await prisma.managersOnCompanies.upsert({ create: manager_id_company_id, update: manager_id_company_id, where: { manager_id_company_id } });

          if (Array.isArray(cert.experiences) && cert.experiences.length) {
            const newExperiences = transformJson(cert.experiences);
            for (const experience of newExperiences) {
              if (!experience.start_date) continue;
              const expCompData = { name: experience.company_name };
              const expCompany = await prisma.company.upsert({ where: expCompData, update: expCompData, create: expCompData, select: { id: true } });
              const expData = {
                manager_id: manager.id,
                company_id: expCompany.id,
                cert_id: managerCert.id,
                start_date: toNullableDate(experience.start_date),
                end_date: toNullableDate(experience.end_date),
                desc: experience.desc,
              };
              const mgrWhere = { manager_id_cert_id_start_date: { manager_id: manager.id, cert_id: managerCert.id, start_date: new Date(experience.start_date) } };
              await prisma.managerExperience.upsert({ create: expData, update: expData, where: mgrWhere });
              const manager_id_company_id = { manager_id: manager.id, company_id: expCompany.id };
              await prisma.managersOnCompanies.upsert({ create: manager_id_company_id, update: manager_id_company_id, where: { manager_id_company_id } });
            }
          }
        }
      }

      if (manager) {
        const rdsKey = `manager:id-${manager.id || ''}`;
        await redis.del(rdsKey);
      }

      return c.json({ msg: 'success', data: manager }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
