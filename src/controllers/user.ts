import * as Sentry from '@sentry/bun';
import Bun from 'bun';
import type { Context } from 'hono';
import { sign } from 'hono/jwt';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import redis from '../client/redis.ts';
import { firstSelect, listSelect, loginSchema, type UserLogin } from '../schema/user.ts';
import { md5WithSalt } from '../utils/crypto.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class UserController {
  public async login(c: Context) {
    try {
      const body: UserLogin = await c.req.json();
      const { success, data, error } = loginSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const name = data?.name || '';
      const password = data?.password || '';
      const result = await prisma.user.findFirst({
        where: { name, password: md5WithSalt(password) },
        select: { id: true, name: true },
      });
      if (!result) {
        return c.json({ msg: '用户名或密码错误' }, 200);
      }

      const secret = Bun.env.JWT_SECRET as string;
      const exp = Math.floor(Date.now() / 1000) + Number(Bun.env.AUTH_TOKEN_EXPIRE!);
      const token = await sign({ ...result, exp }, secret, 'HS256');

      return c.json({ msg: 'success', data: { ...result, token } }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error login: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findFirst(c: Context) {
    try {
      const { id, name } = c.req.query();
      const where: Prisma.UserWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (name) {
        where.name = name;
      }
      const prismaArgs: Prisma.UserFindFirstArgs = { select: firstSelect, where };
      const result = await prisma.user.findFirst(prismaArgs);
      if (!result) {
        return c.json({ msg: '查无数据', data: null }, 200);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error getting user: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findMany(c: Context) {
    try {
      const { name, pageIndex = 1, pageSize = 10 } = c.req.query();
      const rdsKey = `user:${name}-${pageIndex}-${pageSize}`;
      const cacheString = await redis.get(rdsKey);
      if (cacheString) {
        const { total, result } = JSON.parse(cacheString);
        return c.json({ msg: 'success', total, data: result }, 200);
      }

      const where: Prisma.UserWhereInput = { deleted: 'no' };
      if (name) where.name = { contains: name };

      const prismaArgs: Prisma.UserFindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { id: 'desc' },
      };

      const [result, total] = await Promise.all([prisma.user.findMany(prismaArgs), prisma.user.count({ where })]);
      if (result && total) {
        await redis.set(rdsKey, JSON.stringify({ total, result }), 'EX', Bun.env.REDIS_CACHE_EXPIRE!);
      }
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      return c.json({ msg: 'success', data: {} }, 201);
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`Error create user: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
