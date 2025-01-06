import Bun from "bun";
import type { Context, Next } from "hono";

export const checkHeader = async (c: Context, next: Next) => {
  const accessToken = c.req.header('Access-Token');
  const accessKeys = Bun.env.OUTER_ACCESS_KEY?.split('|') || [];
  for (const key of accessKeys) {
    const [, value] = key.split(':');
    if (value === accessToken) {
      return await next();
    }
  }
  return c.json({ msg: "Unauthorized" }, 401);
};
