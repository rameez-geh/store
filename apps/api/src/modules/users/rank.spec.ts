import { describe, expect, it } from 'vitest';
import { outranks } from './rank.js';

describe('outranks', () => {
  it('allows only strictly less powerful targets (higher number)', () => {
    expect(outranks(10, 20)).toBe(true);
    expect(outranks(10, 11)).toBe(true);
    expect(outranks(10, 10)).toBe(false);
    expect(outranks(10, 0)).toBe(false);
    expect(outranks(0, 0)).toBe(false);
  });
});
