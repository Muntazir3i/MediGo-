import { describe, expect, it } from 'vitest';
import {
  calculateDiscountRange,
  calculateDiscountScenario,
  calculateProfitMargin,
  formatMarginPercent,
} from './profitMargin.js';

describe('profit margin calculations', () => {
  it('calculates cost with GST, profit and margin at MRP', () => {
    const result = calculateProfitMargin({
      rate: 100,
      gstPercentage: 12,
      mrp: 150,
    });

    expect(result.costWithGst).toBe(112);
    expect(result.profit).toBe(38);
    expect(result.marginPercent).toBe(25.33);
    expect(result.markupPercent).toBe(33.93);
    expect(result.isLoss).toBe(false);
  });

  it('calculates discount scenario and break-even discount', () => {
    const scenario = calculateDiscountScenario({
      rate: 100,
      gstPercentage: 12,
      mrp: 150,
      discountPercent: 10,
    });

    expect(scenario.discountAmount).toBe(15);
    expect(scenario.sellingPrice).toBe(135);
    expect(scenario.profit).toBe(23);
    expect(scenario.marginPercent).toBe(17.04);

    const range = calculateDiscountRange({
      rate: 100,
      gstPercentage: 12,
      mrp: 150,
      targetMarginPercent: 10,
    });

    expect(range.maxDiscountPercent).toBe(25.33);
    expect(range.breakEvenSellingPrice).toBe(112);
    expect(range.recommendedDiscountPercent).toBe(17.04);
    expect(range.hasValidMrp).toBe(true);
  });

  it('flags a loss when the discount goes below cost', () => {
    const result = calculateDiscountScenario({
      rate: 100,
      gstPercentage: 12,
      mrp: 150,
      discountPercent: 30,
    });

    expect(result.sellingPrice).toBe(105);
    expect(result.profit).toBe(-7);
    expect(result.isLoss).toBe(true);
  });

  it('handles invalid or missing values safely', () => {
    const result = calculateDiscountRange({});

    expect(result.marginPercent).toBeNull();
    expect(result.maxDiscountPercent).toBe(0);
    expect(result.recommendedDiscountPercent).toBe(0);
    expect(result.hasValidMrp).toBe(false);
  });

  it('formats margin values', () => {
    expect(formatMarginPercent(25.333)).toBe('+25.33%');
    expect(formatMarginPercent(-2)).toBe('-2.00%');
    expect(formatMarginPercent(null)).toBe('—');
  });
});
