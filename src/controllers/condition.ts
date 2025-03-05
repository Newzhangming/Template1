import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { IdSchema } from '../schema/common.ts';
import { firstSelect, listSelect } from '../schema/condition.ts';
import { removeScanKeys } from '../utils/cache.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class ConditionController {
  public async findFirst(c: Context) {
    try {
      const { id } = c.req.query();
      const where: Prisma.ConditionWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      }
      const prismaArgs: Prisma.ConditionFindFirstArgs = { select: firstSelect, where };
      const result = await prisma.condition.findFirst(prismaArgs);
      if (!result) {
        return c.json({ msg: '查无数据', data: null }, 200);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting area: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findMany(c: Context) {
    try {
      const { area_id, role_id, pageIndex = 1, pageSize = 10 } = c.req.query();
      const rdsKey = `condition:${area_id}-${role_id}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.ConditionWhereInput = { deleted: 'no' };
      if (area_id) where.area_id = { equals: area_id };
      if (role_id) where.role_id = { equals: role_id };

      const prismaArgs: Prisma.ConditionFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { id: 'desc' },
      };

      const [result, total] = await Promise.all([prisma.condition.findMany(prismaArgs), prisma.condition.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 10);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async delete(c: Context) {
    try {
      const { id } = c.req.query();
      const { success, error } = IdSchema.safeParse({ id });
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const [result] = await Promise.all([prisma.condition.update({ where: { id }, select: { id: true }, data: { deleted: 'yes' } }), removeScanKeys(redis, 'condition:')]);

      return c.json({ data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
