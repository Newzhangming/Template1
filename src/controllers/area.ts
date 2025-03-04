import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { firstSelect, listSelect } from '../schema/area.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class AreaController {
  public async findFirst(c: Context) {
    try {
      const { id, name } = c.req.query();
      const where: Prisma.AreaWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (name) {
        where.name = name;
      }
      const prismaArgs: Prisma.AreaFindFirstArgs = { select: firstSelect, where };
      const result = await prisma.area.findFirst(prismaArgs);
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
      const { pageIndex = 1, pageSize = 10 } = c.req.query();
      const rdsKey = `area:${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.AreaWhereInput = { deleted: 'no' };

      const prismaArgs: Prisma.AreaFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { id: 'desc' },
      };

      const [result, total] = await Promise.all([prisma.area.findMany(prismaArgs), prisma.area.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Number(Bun.env.REDIS_CACHE_EXPIRE!) * 100);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
