import Bun from "bun";
import type { Context } from "hono";

import { post } from "../utils/http.ts";

export class FastGPTController {
  public async entrance(c: Context) {
    try {
      const body = await c.req.json();
      const dataLevelResp = await post(Bun.env.FASTGPT_URL!, Bun.env.DATA_LEVEL_KEY!, body.content);
      const dataLevelRaw = dataLevelResp?.choices?.[0]?.message?.content || '{}';
      const dataLevelResult = JSON.parse(dataLevelRaw);
      return c.json({ msg: "success", data: [dataLevelResult] }, 200);
    } catch (e: unknown) {
      console.error(`Error create manager: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
