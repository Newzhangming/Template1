import { describe, expect, test } from 'bun:test';

import { md5, md5WithSalt } from '../src/utils/crypto.ts';

describe('crypto tests', () => {
  test('md5 test1', () => {
    const actual = md5('test');
    expect(actual).toBe('098f6bcd4621d373cade4e832627b4f6');
    expect(actual).toHaveLength(32);
  });

  test('md5 test2', () => {
    const actual = md5('123456');
    const md5Again = md5WithSalt(actual);
    expect(actual).toBe('e10adc3949ba59abbe56e057f20f883e');
    expect(md5Again).toBe('3a5ec0e8193d2cb3ad4fe6a4dacb4f52');
    expect(actual).toHaveLength(32);
    expect(md5Again).toHaveLength(32);
  });

  test('md5 test3', () => {
    const actual = md5('123456');
    const md5Again = md5WithSalt('');
    expect(actual).toBe('e10adc3949ba59abbe56e057f20f883e');
    expect(md5Again).toBe('0f1ca51e703a9956af402c44e5499857');
  });
});
