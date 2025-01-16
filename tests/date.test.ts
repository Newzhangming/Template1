import { describe, expect, it } from 'bun:test';

import { toDate } from '../src/utils/date.ts';

describe('Date', () => {
  it('should convert', () => {
    expect(toDate('2027年11月24日')).toBeDate();
  });
});
