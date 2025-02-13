import { describe, expect, it } from 'bun:test';

import redis from '../src/client/redis';
import { removeScanKeys } from '../src/utils/cache.ts';

describe('Redis cache', () => {
  it('should remove project_detail', async () => {
    expect(await removeScanKeys(redis, 'project_detail:abc', 10));
  });
});
