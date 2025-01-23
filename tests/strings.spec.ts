import { describe, expect, it } from 'bun:test';

import { getGender } from '../src/utils/strings.ts';

describe('get gender from string', () => {
  it('test even number', () => {
    expect(getGender('450922**********40')).toBe('女');
  });
  it('test odd number', () => {
    expect(getGender('442525**********10')).toBe('男');
  });

  it('test empty', () => {
    expect(getGender('')).toBe('');
  });
});
