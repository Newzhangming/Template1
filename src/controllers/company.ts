import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { IdSchema } from '../schema/common.ts';
import { type CompanyPatch, type CompanyUpdate, type CompanyUpsert, detailSelect, findFirstSchema, listSelect, patchSchema, updateSchema, upsertSchema } from '../schema/company.ts';
import { toNullableDate } from '../utils/date.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class CompanyController {
  public async findFirst(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = findFirstSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const rdsKey = `company:id-${data.id || ''}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const result = JSON.parse(cacheString);
        return c.json({ msg: 'success', data: result }, 200);
      }

      const { id, name, social_credit_code } = data;
      const where: Prisma.CompanyWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (name) {
        where.name = name;
      } else if (social_credit_code) {
        where.social_credit_code = social_credit_code;
      }
      const prismaArgs: Prisma.CompanyFindFirstArgs = { select: detailSelect, where };
      const result = await prisma.company.findFirst(prismaArgs);
      if (result) {
        await redis.set(rdsKey, JSON.stringify(result), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 3);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting company: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findMany(c: Context) {
    try {
      const { name, social_credit_code, pageIndex = 1, pageSize = 10 } = c.req.query();
      const rdsKey = `company:${name}-${social_credit_code}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.CompanyWhereInput = { deleted: 'no' };
      if (name) where.name = { contains: name };
      if (social_credit_code) where.social_credit_code = social_credit_code;
      const orderBy: Prisma.CompanyOrderByWithRelationInput = { updated_at: 'desc' };
      const prismaArgs: Prisma.CompanyFindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select: listSelect, where, orderBy };

      const [result, total] = await Promise.all([prisma.company.findMany(prismaArgs), prisma.company.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 3);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findManyNames(c: Context) {
    try {
      const { pageIndex = 1, pageSize = 10 } = c.req.query();
      // certificates: { none: {} }  能查出 certificates 为空的记录
      const where: Prisma.CompanyWhereInput = { deleted: 'no', role_type: '施工企业', certificates: { none: {} } };
      const orderBy: Prisma.CompanyOrderByWithRelationInput = { updated_at: 'desc' };
      const select: Prisma.CompanySelect = { id: true, name: true, social_credit_code: true };
      const prismaArgs: Prisma.CompanyFindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select, where, orderBy };

      const [result, total] = await Promise.all([prisma.company.findMany(prismaArgs), prisma.company.count({ where })]);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async create(c: Context) {
    try {
      return c.json({ msg: 'success', data: {} }, 201);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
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

      const result = await prisma.company.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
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

      const body: CompanyUpdate = await c.req.json();
      const { success, data, error } = updateSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const result = await prisma.company.update({ select: { id: true }, where: { id: query.id }, data });
      if (result) {
        const rdsKey = `company:id-${result.id || ''}`;
        await redis.set(rdsKey, JSON.stringify(result), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 2);
      }
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async upsert(c: Context) {
    try {
      const body: CompanyUpsert = await c.req.json();
      const { success, error, data } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const update: Partial<CompanyUpsert> = {};
      update.name = data.name && data.name !== '--' ? data.name : undefined;
      update.social_credit_code = data.social_credit_code && data.social_credit_code !== '--' ? data.social_credit_code : undefined;
      update.role_type = data.role_type && data.role_type !== '--' ? data.role_type : undefined;
      update.source_id = data.source_id || undefined;

      const records = data.records;
      delete data.records;

      const prismaArgs: Prisma.CompanyUpsertArgs = { select: { id: true }, where: { name: data.name }, create: data, update };
      const result = await prisma.company.upsert(prismaArgs);

      const company_id = result.id;
      const promises = [];
      if (records) {
        for (const record of records) {
          const cert_date = toNullableDate(record.cert_date);
          const cert_expire = toNullableDate(record.cert_expire);
          promises.push(
            prisma.companyCertificate.upsert({
              where: { cert_no_cert_name: { cert_no: record.cert_no, cert_name: record.cert_name } },
              create: { ...record, cert_date, cert_expire, company_id },
              update: { ...record, cert_date, cert_expire, company_id },
            }),
          );
        }
        await Promise.all(promises);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async patch(c: Context) {
    try {
      const { id } = c.req.query();
      const idSchema = IdSchema.safeParse({ id });
      if (!idSchema.success) {
        return c.json({ msg: idSchema.error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const body: CompanyPatch = await c.req.json();
      const { success, data, error } = patchSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const check = await prisma.company.findUnique({ where: { id }, select: { id: true } });
      if (!check) {
        return c.json({ msg: '请检查该 ID 对应的记录是否存在' }, 404);
      }

      const patchData = Object.fromEntries(Object.entries({ ...data }).filter(([_, value]) => value && value !== '--')) as Prisma.CompanyUncheckedUpdateInput;

      const result = await prisma.company.update({ where: { id }, data: patchData });
      if (result) {
        const rdsKey = `manager:id-${id || ''}`;
        await redis.del(rdsKey);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
