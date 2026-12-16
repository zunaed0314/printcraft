import { describe, expect, it } from 'vitest';
import { lineTotal, unitPriceForDesign } from '../src/services/pricing.service.js';

describe('custom T-shirt pricing', () => {
  it('charges the plain base price for white and black', () => {
    expect(unitPriceForDesign('#ffffff', 0)).toBe(100);
    expect(unitPriceForDesign('#000000', 0)).toBe(100);
  });
  it('charges the dyed base price for other colours', () => {
    expect(unitPriceForDesign('#ff0000', 0)).toBe(200);
  });
  it('adds a fee per layer and multiplies by quantity (matches the original PHP rules)', () => {
    const unit = unitPriceForDesign('#ffffff', 2); // 100 + 2*150
    expect(unit).toBe(400);
    expect(lineTotal(unit, 3)).toBe(1200);
  });
  it('is case-insensitive', () => {
    expect(unitPriceForDesign('#FFFFFF', 0)).toBe(100);
  });
});
