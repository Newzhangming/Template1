import * as Sentry from '@sentry/bun';
import Bun from 'bun';
import type { Context } from 'hono';

import { post } from '../utils/http.ts';

export class FastGPTController {
  public async entrance(c: Context) {
    try {
      const body = await c.req.json();

      const [dataLevelResp, totalAreaResp, isHouseResp, addressResp, unitResp] = await Promise.all([
        post(Bun.env.FASTGPT_URL!, Bun.env.DATA_LEVEL_KEY!, body.content),
        post(Bun.env.FASTGPT_URL!, Bun.env.TOTAL_AREA_KEY!, body.content),
        post(Bun.env.FASTGPT_URL!, Bun.env.IS_HOUSE_KEY!, body.content),
        post(Bun.env.FASTGPT_URL!, Bun.env.PROJECT_ADDRESS_KEY!, body.content),
        post(Bun.env.FASTGPT_URL!, Bun.env.PROJECT_UNIT_KEY!, body.content),
      ]);

      const dataLevelRaw = dataLevelResp?.choices?.[0]?.message?.content || '{}';
      const dataLevelResult = JSON.parse(dataLevelRaw);

      const totalAreaRaw = totalAreaResp?.choices?.[0]?.message?.content || '{}';
      const totalAreaResult = JSON.parse(totalAreaRaw);

      const isHouseRaw = isHouseResp?.choices?.[0]?.message?.content || '{}';
      const isHouseResult = JSON.parse(isHouseRaw);

      const addressRaw = addressResp?.choices?.[0]?.message?.content || '{}';
      const addressResult = JSON.parse(addressRaw);

      const unitRaw = unitResp?.choices?.[0]?.message?.content || '[]';
      const unitResult = JSON.parse(unitRaw);

      return c.json(
        {
          msg: 'success',
          data: [dataLevelResult, totalAreaResult, isHouseResult, addressResult, ...unitResult],
        },
        200,
      );
    } catch (e: unknown) {
      Sentry.captureException(e);
      console.error(`fastgpt entrance: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
