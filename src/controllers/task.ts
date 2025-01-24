import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import { IdSchema } from '../schema/common.ts';
import { createSchema, listSelect, type TaskCreate, type TaskPatch, taskPatchSchema } from '../schema/task.ts';
import { getSkip, getTake } from '../utils/digital.ts';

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
      const { proj_name, status, pageIndex, pageSize } = c.req.query();
      const where: Prisma.Task1WhereInput = { deleted: 'no' };
      if (proj_name) {
        where.proj_name = { contains: proj_name };
      }
      if (status) {
        where.status = status;
      }
      const prismaArgs: Prisma.Task1FindManyArgs = {
        skip: getSkip(pageIndex, getTake(pageSize)),
        take: getTake(pageSize),
        select: listSelect,
        where,
        orderBy: { created_at: 'desc' },
      };

      const promises = [];
      promises.push(prisma.task1.findMany(prismaArgs));
      promises.push(prisma.task1.count({ where }));
      const check = await prisma.task1.findFirst({
        where: { status: '采集中' },
        orderBy: { updated_at: 'desc' },
        select: { id: true, proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true },
      });
      if (check && check?.proj_base !== 0 && check?.proj_contract !== 0 && check?.proj_permit !== 0 && check?.proj_wb !== 0 && check?.proj_af !== 0) {
        promises.push(prisma.task1.update({ where: { id: check.id }, data: { status: '已采完' } }));
      }

      const [result, total] = await Promise.all(promises);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting tasks: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findManyStatus(c: Context) {
    try {
      const where: Prisma.Task1WhereInput = { deleted: 'no', status: { not: '已采完' } };
      const prismaArgs: Prisma.Task1FindManyArgs = { select: { proj_name: true, status: true }, where, orderBy: { updated_at: 'desc' } };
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
      const { success, data, error } = IdSchema.safeParse(body);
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
      const { success, data, error } = IdSchema.safeParse(body);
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

  public async patch(c: Context) {
    try {
      const body: TaskPatch = await c.req.json();
      const { success, data, error } = taskPatchSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const where: Prisma.Task1WhereUniqueInput = { proj_name: data.proj_name };
      const one = await prisma.task1.findFirst({ where, select: { proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true } });
      if (!one) {
        return c.json({ msg: `无法根据项目名:「${data.proj_name}」查询到任务信息` }, 200);
      }

      const patchData = Object.fromEntries(Object.entries({ ...data }).filter(([_, value]) => !!value)) as Prisma.Task1UncheckedUpdateInput & { proj_name_real?: string };
      patchData.status = '采集中';
      if (one.proj_base && one.proj_contract && one.proj_permit && one.proj_wb && (one.proj_af || data.proj_af)) {
        patchData.status = '已采完';
      }
      if (data.proj_name_real && data.proj_name_real !== '--') {
        patchData.proj_name = data.proj_name_real;
      }
      delete patchData.proj_name_real;

      const promises = [];
      const prismaArgs: Prisma.Task1UpdateArgs = { select: listSelect, where, data: patchData };
      promises.push(prisma.task1.update(prismaArgs));

      const check = await prisma.task1.findFirst({
        where: { status: '采集中' },
        orderBy: { created_at: 'asc' },
        select: { id: true, proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true },
      });
      if (check && check?.proj_base !== 0 && check?.proj_contract !== 0 && check?.proj_permit !== 0 && check?.proj_wb !== 0 && check?.proj_af !== 0) {
        promises.push(prisma.task1.update({ where: { id: check.id }, data: { status: '已采完' } }));
      }

      const [result] = await Promise.all(promises);
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
