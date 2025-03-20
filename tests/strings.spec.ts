import { describe, expect, it } from 'bun:test';

import { getGender, getProvinceName } from '../src/utils/strings.ts';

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

describe('get province name from string', () => {
  it('test short string', () => {
    expect(getProvinceName('鄂242131324737')).toBe('湖北');
  });
  it('test long string', () => {
    expect(getProvinceName('宁2642018201903503')).toBe('宁夏');
  });
  it('test long string2', () => {
    expect(getProvinceName('闽2352008200918279')).toBe('福建');
  });
  it('test long string 3', () => {
    expect(getProvinceName('豫1412006200801989')).toBe('河南');
  });
  it('test long string4', () => {
    expect(getProvinceName('皖1342018201902822')).toBe('安徽');
  });
  it('test long string 5', () => {
    expect(getProvinceName('川2512012201375652')).toBe('四川');
  });
  it('test empty', () => {
    expect(getProvinceName('B14206100001415')).toBe('');
  });
});
