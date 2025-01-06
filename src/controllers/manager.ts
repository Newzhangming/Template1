import type { Context } from "hono";

import prisma from "../client/prisma";
import type { Prisma } from "../client/prisma.ts";
import { listSelect, type Manager, managerDeleteSchema, managerSchema } from "../schema/manager.ts";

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
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findMany(c: Context) {
    try {
      const where: Prisma.ManagerWhereInput = { deleted: 'no' };
      const prismaArgs: Prisma.ManagerFindManyArgs = { select: listSelect, where, orderBy: { id: 'desc' } };

      const result = await prisma.manager.findMany(prismaArgs);
      return c.json({ data: result, msg: 'success' }, 200);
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
      return c.json({ msg: "success", data: result }, 201);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async delete(c: Context) {
    try {
      const body = await c.req.query();
      const { success, data, error } = managerDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.manager.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async update(c: Context) {
    try {
      const body = await c.req.query();
      const { success, data, error } = managerDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.manager.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
