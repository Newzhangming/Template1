import { afterAll } from 'bun:test';

import redis from '../src/client/redis';

afterAll(async () => {
  console.log('After all tests');
  redis.disconnect();
  await redis.quit();
});
