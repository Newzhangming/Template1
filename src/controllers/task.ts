import Bun from 'bun';
import type { Context } from 'hono';

import prisma from '../client/prisma';
import type { Prisma } from '../client/prisma.ts';
import { IdSchema } from '../schema/common.ts';
import { createManySchema, createSchema, listSelect, type TaskCreate, type TaskCreateMany, type TaskPatch, taskPatchSchema, type TaskUpdate, updateSchema } from '../schema/task.ts';
import { getSkip, getTake } from '../utils/digital.ts';

export class TaskController {
  public async findFirst(c: Context) {
    try {
      const { id, proj_name } = c.req.query();
      const where: Prisma.TaskWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      } else if (proj_name) {
        where.proj_name = proj_name;
      }
      const prismaArgs: Prisma.TaskFindFirstArgs = { select: listSelect, where };

      const result = await prisma.task.findFirst(prismaArgs);
      if (!result) {
        return c.json({ msg: '查无数据', data: null }, 200);
      }

      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findMany(c: Context) {
    try {
      const { proj_name, status, pageIndex = 1, pageSize = 10 } = c.req.query();
      const where: Prisma.TaskWhereInput = { deleted: 'no' };
      if (proj_name) {
        where.proj_name = { contains: proj_name };
      }
      if (status) {
        where.status = status;
      }
      const orderBy: Prisma.TaskOrderByWithRelationInput[] = [{ status: 'desc' }, { sort: 'desc' }, { updated_at: 'desc' }];
      const prismaArgs: Prisma.TaskFindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select: listSelect, where, orderBy };

      const promises = [];
      promises.push(prisma.task.findMany(prismaArgs));
      promises.push(prisma.task.count({ where }));
      const check = await prisma.task.findFirst({
        where: { status: '采集中' },
        select: { id: true, proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true },
      });
      if (check && check?.proj_base !== 0 && check?.proj_contract !== 0 && check?.proj_permit !== 0 && check?.proj_wb !== 0 && check?.proj_af !== 0) {
        promises.push(prisma.task.update({ where: { id: check.id }, data: { status: '已采完' } }));
      }

      const [result, total] = await Promise.all(promises);
      return c.json({ total, data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting tasks: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async findManyStatus(c: Context) {
    try {
      const { action, pageIndex = 1, pageSize = 4 } = c.req.query();
      let where: Prisma.TaskWhereInput = { deleted: 'no', status: '未开始', OR: [{ rpa_account: '' }, { rpa_account: null }] };
      let orderBy: Prisma.TaskOrderByWithRelationInput[] = [{ status: 'desc' }, { sort: 'desc' }, { updated_at: 'desc' }];
      let select: Prisma.TaskSelect = { proj_name: true, proj_no: true, status: true };

      if (action === 'multiple') {
        where = { OR: [{ proj_af_m: { gt: 1 } }, { proj_contract_m: { gt: 1 } }, { proj_permit_m: { gt: 1 } }, { proj_wb_m: { gt: 1 } }] };
        orderBy = [{ sort: 'desc' }, { updated_at: 'desc' }];
        select = { proj_name: true, proj_no: true, proj_af_m: true, proj_contract_m: true, proj_permit_m: true, proj_wb_m: true, rpa_account: true };
      }

      const prismaArgs: Prisma.TaskFindManyArgs = { skip: getSkip(pageIndex, getTake(pageSize)), take: getTake(pageSize), select, where, orderBy };
      const result = await prisma.task.findMany(prismaArgs);
      return c.json({ data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting tasks: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async create(c: Context) {
    try {
      const body: TaskCreate = await c.req.json();
      const { success, data, error } = createSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const first = await prisma.task.findFirst({ where: { proj_name: data.proj_name }, select: { id: true } });
      if (first) {
        return c.json({ msg: `已存在项目名「${data.proj_name}」的任务` }, 200);
      }

      const result = await prisma.task.create({ data, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 201);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async createMany(c: Context) {
    try {
      const body: TaskCreateMany = await c.req.json();
      const { success, data, error } = createManySchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }
      const promises = [];
      const uniqueNames = [...new Set(data.proj_name)];
      for (const name of uniqueNames) {
        if (!name) continue;
        const proj_name = name.trim();
        if (!proj_name) continue;
        promises.push(prisma.task.upsert({ where: { proj_name }, update: { proj_name }, create: { proj_name } }));
      }

      const result = await Promise.all(promises);
      return c.json({ msg: 'success', data: result.length }, 201);
    } catch (e: unknown) {
      console.error(`Error createMany task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async delete(c: Context) {
    try {
      const { proj_name, proj_no, id } = c.req.query();
      const where: Prisma.TaskWhereInput = {};
      if (id) {
        where.id = id;
      } else if (proj_no) {
        where.proj_no = proj_no;
      } else if (proj_name) {
        where.proj_name = proj_name;
      } else {
        return c.json({ msg: `参数错误` }, 400);
      }

      const first = await prisma.task.findFirst({ where, select: { id: true } });
      if (!first) {
        return c.json({ msg: `任务不存在` }, 200);
      }

      const result = await prisma.task.delete({ where: { id: first.id }, select: { id: true } });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async update(c: Context) {
    try {
      const { id } = c.req.query();
      const idSchema = IdSchema.safeParse({ id });
      if (!idSchema.success) {
        return c.json({ msg: idSchema.error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const body: TaskUpdate = await c.req.json();
      const { success, data, error } = updateSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const first = await prisma.task.findFirst({ where: { id }, select: { id: true } });
      if (!first) {
        return c.json({ msg: `任务ID「${id}」不存在` }, 200);
      }

      const updateData: Prisma.TaskUpdateInput = {};
      // 注意：还要在 schema/task.ts 文件中添加 action
      if (data.action === 'up') {
        updateData.sort = { increment: 1 };
      } else if (data.action === 'down') {
        updateData.sort = { decrement: 1 };
      } else if (data.action === 'reset') {
        updateData.proj_base = 0;
        updateData.proj_contract = 0;
        updateData.proj_permit = 0;
        updateData.proj_wb = 0;
        updateData.proj_af = 0;
        updateData.status = '未开始';
        updateData.rpa_account = null;
      }
      delete data.action;

      const patchData = Object.fromEntries(Object.entries({ ...data }).filter(([, value]) => value && value !== '--')) as Prisma.TaskUpdateInput;

      const result = await prisma.task.update({ where: { id }, data: { ...updateData, ...patchData }, select: listSelect });
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }

  public async patch(c: Context) {
    try {
      const body: TaskPatch = await c.req.json();
      const { success, data, error } = taskPatchSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error?.issues?.[0]?.message || '参数错误' }, 200);
      }

      const where: Prisma.TaskWhereUniqueInput = { proj_name: data.proj_name };
      const [first, second] = await Promise.all([
        prisma.task.findFirst({ where, select: { proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true } }),
        prisma.task.findFirst({ where: { proj_name: data.proj_name_real }, select: { id: true } }),
      ]);
      if (!first) {
        return c.json({ msg: `无法根据任务名「${data.proj_name}」查询到记录` }, 200);
      }

      const patchData = Object.fromEntries(Object.entries({ ...data }).filter(([, value]) => value && value !== '--')) as Prisma.TaskUncheckedUpdateInput & { proj_name_real?: string };
      patchData.status = '采集中';
      if (first.proj_base && first.proj_contract && first.proj_permit && first.proj_wb && (first.proj_af || data.proj_af)) {
        patchData.status = '已采完';
      }
      // 如果 second 值为空，就把 proj_name_real 的值给 proj_name
      if (data.proj_name_real && data.proj_name_real !== '--' && !second) {
        patchData.proj_name = data.proj_name_real;
      }
      delete patchData.proj_name_real;

      const promises = [];
      const prismaArgs: Prisma.TaskUpdateArgs = { select: listSelect, where, data: patchData };
      promises.push(prisma.task.update(prismaArgs));
      // 重置采集超过某个分钟数就重置采集状态
      const taskResetTime = Number(Bun.env.TASK_RESET_TIME || '30');
      promises.push(
        prisma.task.updateMany({
          where: { updated_at: { lt: new Date(Date.now() - taskResetTime * 60 * 1000) }, status: '采集中' },
          data: { status: '未开始', rpa_account: null, proj_base: 0, proj_contract: 0, proj_permit: 0, proj_wb: 0, proj_af: 0, proj_af_m: 0, proj_contract_m: 0, proj_permit_m: 0, proj_wb_m: 0 },
        }),
      );

      const check = await prisma.task.findFirst({
        where: { status: '采集中' },
        orderBy: { created_at: 'asc' },
        select: { id: true, proj_base: true, proj_contract: true, proj_permit: true, proj_wb: true, proj_af: true },
      });
      if (check && check?.proj_base !== 0 && check?.proj_contract !== 0 && check?.proj_permit !== 0 && check?.proj_wb !== 0 && check?.proj_af !== 0) {
        promises.push(prisma.task.update({ where: { id: check.id }, data: { status: '已采完' } }));
      }

      const [result] = await Promise.all(promises);
      return c.json({ msg: 'success', data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create task: ${e}`);
      return c.json({ msg: e }, 500);
    }
  }
}
