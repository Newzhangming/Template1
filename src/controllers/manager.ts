import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { listSelect, type Manager, managerDeleteSchema, managerSchema, type ManagerUpsert, upsertSchema } from '../schema/manager.ts';
import { toDate } from '../utils/date.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class ManagerController {
  public async findFirst(c: Context) {
    try {
      const { id, name, id_card } = c.req.query();
      const where: Prisma.ManagerWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (name && id_card) {
        where.name = name;
        where.id_card = id_card;
      }
      const prismaArgs: Prisma.ManagerFindFirstArgs = { select: listSelect, where };

      const result = await prisma.manager.findFirst(prismaArgs);
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findMany(c: Context) {
    try {
      const { name, id_card, pageIndex, pageSize } = c.req.query();
      const rdsKey = `manager:${name}-${id_card}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.ManagerWhereInput = { deleted: 'no' };
      if (name) where.name = { contains: name };
      if (id_card) where.id_card = id_card;

      const prismaArgs: Prisma.ManagerFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { id: 'desc' },
      };

      const [result, total] = await Promise.all([prisma.manager.findMany(prismaArgs), prisma.manager.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Bun.env.REDIS_CACHE_EXPIRE!);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting managers: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      const body: Manager = await c.req.json();
      const { success, data, error } = managerSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.manager.create({ data, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 201);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async delete(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = managerDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.manager.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async update(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = managerDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.manager.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async upsert(c: Context) {
    try {
      const body: ManagerUpsert = await c.req.json();
      const { success, data, error } = upsertSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const update = Object.fromEntries(Object.entries({ ...data }).filter(([_, value]) => !!value)) as Prisma.ManagerUncheckedUpdateInput;
      const valid_date = data.valid_date ? toDate(data.valid_date) : undefined;

      const prismaArgs: Prisma.ManagerUpsertArgs = {
        where: { name_id_card: { name: data.name, id_card: data.id_card } },
        update: { ...update, valid_date },
        create: { ...data, valid_date },
        select: listSelect,
      };

      const result = await prisma.manager.upsert(prismaArgs);
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
