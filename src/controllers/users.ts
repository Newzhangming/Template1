import type { Context } from "hono";

import prisma from "../client/prisma";
import { userSchema } from "../schema/users";

export class UsersController {
  async getAll(c: Context) {
    try {
      const users = await prisma.user.findMany({ orderBy: { id: 'desc' } });
      return c.json({ data: users, msg: 'success' }, 200);
    } catch (e: unknown) {
      console.error(`Error getting users: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  async createUsers(c: Context) {
    try {
      const body = await c.req.json();
      const validate = userSchema.safeParse(body);
      if(!validate.success) {
        return c.json({ msg: validate.error }, 200);
      }

      await prisma.user.create({ data: { ...validate.data } });

      return c.json({ msg: "success" }, 201);

    } catch (e: unknown) {
      console.error(`Error getting users: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
