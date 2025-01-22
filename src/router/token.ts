import type { Context, Next } from 'hono';
import { decode } from 'hono/jwt';

export const checkToken = async (c: Context, next: Next) => {
  try {
    const tokenToVerify = c.req.header('Authorization') || '';
    if (!tokenToVerify) {
      return c.json({ msg: '鉴权码缺失' }, 401);
    }
    const { payload } = decode(tokenToVerify);
    if (!payload) {
      return c.json({ msg: 'token解码失败，请重新登录' }, 401);
    }

    delete payload.exp;
    c.set('user', payload);

    return await next();
  } catch {
    return c.json({ msg: '鉴权码缺失' }, 401);
  }
};
