import { describe, expect, it } from 'vitest';
import { formatMoney, minorToMoney } from './templates.js';

describe('minorToMoney', () => {
  it('đổi cent của USD (2 chữ số lẻ)', () => {
    expect(formatMoney(minorToMoney(125_050, 'USD'))).toBe('$1,250.50');
  });

  it('không chia 100 với tiền không có phần lẻ như JPY', () => {
    expect(formatMoney(minorToMoney(1_500, 'JPY'))).toBe('¥1,500');
  });
});
