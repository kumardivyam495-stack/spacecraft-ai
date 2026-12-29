import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultBudgetItems,
  calculateBudgetSummary,
  formatINR,
  getLineItemTotal,
} from './budget';

test('formatINR formats Indian currency grouping cleanly', () => {
  assert.equal(formatINR(250000), '₹2,50,000');
  assert.equal(formatINR(0), '₹0');
});

test('getLineItemTotal multiplies unit cost by quantity and guards negatives', () => {
  assert.equal(getLineItemTotal({ estimatedCost: 12000, quantity: 3 }), 36000);
  assert.equal(getLineItemTotal({ estimatedCost: -500, quantity: 2 }), 0);
  assert.equal(getLineItemTotal({ estimatedCost: 1000, quantity: 0 }), 1000);
});

test('calculateBudgetSummary sums categories, computes remaining, and detects over-budget', () => {
  const items = [
    {
      clientId: '1',
      category: 'Furniture' as const,
      name: 'Sofa',
      estimatedCost: 85000,
      quantity: 1,
      notes: '',
      isManualOverride: false,
    },
    {
      clientId: '2',
      category: 'Lighting' as const,
      name: 'Pendant',
      estimatedCost: 15000,
      quantity: 2,
      notes: '',
      isManualOverride: true,
    },
  ];

  const under = calculateBudgetSummary(items, 200000);
  assert.equal(under.totalEstimated, 115000);
  assert.equal(under.remaining, 85000);
  assert.equal(under.utilizationPercent, 58);
  assert.equal(under.isOverBudget, false);
  assert.equal(under.totalsByCategory.Furniture, 85000);
  assert.equal(under.totalsByCategory.Lighting, 30000);

  const over = calculateBudgetSummary(items, 100000);
  assert.equal(over.isOverBudget, true);
  assert.equal(over.remaining, -15000);
});

test('buildDefaultBudgetItems covers all 7 categories near target', () => {
  const items = buildDefaultBudgetItems(300000, 'Living Room');
  assert.equal(items.length, 7);
  const summary = calculateBudgetSummary(items, 300000);
  assert.ok(summary.totalEstimated >= 295000 && summary.totalEstimated <= 305000);
});
