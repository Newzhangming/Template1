import Bun from "bun";
import type { Context } from "hono";
import { sign } from "hono/jwt";

import prisma from "../client/prisma";
import { loginSchema, type Users } from "../schema/auth";

export class AuthController {
  async login(c: Context) {
    try {
      const body:Users = await c.req.json();
      const { success, data, error } = loginSchema.safeParse(body);
      if (! success) {
        return c.json({ error }, 400);
      }

      const getUsers = await prisma.user.findFirst({
        where: {
          email:  data.email,
        },
      });

      if (!getUsers) {
        return c.json({ msg: "Email/Password Incorrect" }, 200);
      }

      const verify = await Bun.password.verify (
        data.password,
        getUsers.password,
        "bcrypt"
      );
      if (!verify) {
        return c.json({ msg: "Email/Password Incorrect" }, 200);
      }

      const secret = Bun.env.JWT_SECRET as string;
      const token = await sign(
        {
          id: getUsers.id,
          email: getUsers.email,
          exp: Math.floor(Date.now() / 1000) + 60 * 60 * 5,
        },
        secret,
        "HS256"
      );

      return c.json({ data: { token: token }, msg: "Login Success" }, 200);
    } catch (error) {
      console.error(`Error getting users: ${error}`);
      return c.json({ msg: error }, 200);
    }
  }
}
