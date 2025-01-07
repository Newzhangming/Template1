import type { Context } from "hono";

import prisma from "../client/prisma";
import type { Prisma } from "../client/prisma.ts";
import { companyDeleteSchema, listSelect } from "../schema/company.ts";

export class CompanyController {
  public async findFirst(c: Context) {
    try {
      const { id } = c.req.query();
      const where: Prisma.CompanyWhereInput = { deleted: 'no' };
      if (id) {
        where.id = id;
      }
      const prismaArgs: Prisma.CompanyFindFirstArgs = { select: listSelect, where };

      const result = await prisma.company.findFirst(prismaArgs);
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error getting company: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async findMany(c: Context) {
    try {
      const where: Prisma.CompanyWhereInput = { deleted: 'no' };
      const prismaArgs: Prisma.CompanyFindManyArgs = { select: listSelect, where, orderBy: { id: 'desc' } };

      const result = await prisma.company.findMany(prismaArgs);
      return c.json({ data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting companies: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      return c.json({ msg: "success", data: {} }, 201);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async delete(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = companyDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.company.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async update(c: Context) {
    try {
      const body = c.req.query();
      const { success, data, error } = companyDeleteSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const result = await prisma.company.update({ where: { id: data?.id }, data: { deleted: 'yes' }, select: { id: true } });
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error create company: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
