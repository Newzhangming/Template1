import { describe, expect, it } from 'bun:test';

import redis from '../src/client/redis';

describe('Redis', () => {
  it('should connect', async () => {
    expect(await redis.ping()).toBe('PONG');
  });

  it('should return OK', async () => {
    expect(await redis.set('dev_test', 'value')).toBe('OK');
  });

  it('should return 1', async () => {
    expect(await redis.del('dev_test')).toBe(1);
  });

  it('set key and value', async () => {
    expect(await redis.set('dev_test2', 'value', 'EX', 60)).toBe('OK');
  });
});
