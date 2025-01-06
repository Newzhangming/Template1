import type { Context } from "hono";

import prisma from "../client/prisma";
import type { Prisma } from "../client/prisma.ts";
import { type Users, userSchema } from "../schema/users";

export class UsersController {
  async getAll(c: Context) {
    try {
      const where: Prisma.UserWhereInput = {};
      const prismaArgs: Prisma.UserFindManyArgs = { select: {}, where, orderBy: { id: 'desc' } };
      const result = await prisma.user.findMany(prismaArgs);
      return c.json({ data: result, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting users: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  async createUsers(c: Context) {
    try {
      const body:Users = await c.req.json();
      const { success, data, error } = userSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      await prisma.user.create({ data, select:{ id:true } });

      return c.json({ msg: "success" }, 201);

    } catch (e: unknown) {
      console.error(`Error getting users: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
