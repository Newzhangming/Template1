import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import { createSchema, listSelect, type TaskCreate, taskDeleteSchema } from '../schema/task.ts';

export class TaskController {
  public async findFirst(c: Context) {
    try {
      const { id, proj_name } = c.req.query();
      const where: Prisma.Task1WhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (proj_name) {
        where.proj_name = proj_name;
      }
      const prismaArgs: Prisma.Task1FindFirstArgs = { select: listSelect, where };

      const result = await prisma.task1.findFirst(prismaArgs);
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting task: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findMany(c: Context) {
    try {
      const where: Prisma.Task1WhereInput = { deleted: 'no' };
      const prismaArgs: Prisma.Task1FindManyArgs = { select: listSelect, where, orderBy: { id: 'desc' } };

      const result = await prisma.task1.findMany(prismaArgs);
      return c.json({ data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting tasks: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      const body: TaskCreate = await c.req.json();
      const { success, data, error } = createSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.task1.create({ data, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 201);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async delete(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = taskDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.task1.update({ where: { id: data.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async update(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = taskDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.task1.update({ where: { id: data.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
