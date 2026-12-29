import type { BudgetCategory, BudgetItem } from '../types/spacecraft';

export const BUDGET_CATEGORIES: BudgetCategory[] = [
  'Furniture',
  'Flooring',
  'Wall Paint',
  'Lighting',
  'Decoration',
  'Labour',
  'Miscellaneous',
];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function getLineItemTotal(item: Pick<BudgetItem, 'estimatedCost' | 'quantity'>): number {
  const cost = Number.isFinite(item.estimatedCost) ? Math.max(0, item.estimatedCost) : 0;
  const qty = Number.isFinite(item.quantity) ? Math.max(1, Math.round(item.quantity)) : 1;
  return Math.round(cost * qty);
}

export function calculateBudgetSummary(items: BudgetItem[], targetBudgetInr: number) {
  const safeTarget = Number.isFinite(targetBudgetInr) ? Math.max(0, Math.round(targetBudgetInr)) : 0;
  const totalsByCategory = BUDGET_CATEGORIES.reduce(
    (acc, category) => {
      acc[category] = 0;
      return acc;
    },
    {} as Record<BudgetCategory, number>,
  );

  let totalEstimated = 0;
  for (const item of items) {
    const lineTotal = getLineItemTotal(item);
    totalEstimated += lineTotal;
    const cat = BUDGET_CATEGORIES.includes(item.category) ? item.category : 'Miscellaneous';
    totalsByCategory[cat] += lineTotal;
  }

  const remaining = safeTarget - totalEstimated;
  const utilizationPercent =
    safeTarget > 0 ? Math.round((totalEstimated * 100) / safeTarget) : totalEstimated > 0 ? 100 : 0;

  const categoryBreakdown = BUDGET_CATEGORIES.map((category) => ({
    category,
    amount: totalsByCategory[category],
    sharePercent:
      totalEstimated > 0 ? Math.round((totalsByCategory[category] * 100) / totalEstimated) : 0,
  })).filter((row) => row.amount > 0);

  return {
    totalEstimated,
    targetBudget: safeTarget,
    remaining,
    utilizationPercent,
    isOverBudget: totalEstimated > safeTarget,
    totalsByCategory,
    categoryBreakdown,
  };
}

export function buildDefaultBudgetItems(targetBudgetInr: number, roomType: string): BudgetItem[] {
  const base = Math.max(25000, Math.round(targetBudgetInr));
  const shares: Array<{ category: BudgetCategory; name: string; share: number; notes: string }> = [
    {
      category: 'Furniture',
      name: `Core ${roomType} seating & casework`,
      share: 0.36,
      notes: 'Estimated for solid timber / linen craftsmanship',
    },
    {
      category: 'Flooring',
      name: 'Wide-plank finish or natural stone polish',
      share: 0.16,
      notes: 'Includes underlay and skirting allowance',
    },
    {
      category: 'Wall Paint',
      name: 'Matte limewash / low-VOC emulsion finish',
      share: 0.08,
      notes: 'Two coats plus primer and wall prep',
    },
    {
      category: 'Lighting',
      name: 'Pendant luminaire, sconces & warm 2700K LEDs',
      share: 0.11,
      notes: 'Layered ambient and accent fixtures',
    },
    {
      category: 'Decoration',
      name: 'Woven rug, sheer linen drapery & ceramics',
      share: 0.1,
      notes: 'Soft furnishings and natural greenery',
    },
    {
      category: 'Labour',
      name: 'Carpentry, electrical & site finishing',
      share: 0.13,
      notes: 'Estimated regional contractor rates',
    },
    {
      category: 'Miscellaneous',
      name: 'Hardware, delivery & site contingency',
      share: 0.06,
      notes: '6% reserve for fittings and transport',
    },
  ];

  return shares.map((row, idx) => ({
    clientId: `default-${idx + 1}`,
    category: row.category,
    name: row.name,
    estimatedCost: Math.round((base * row.share) / 100) * 100,
    quantity: 1,
    notes: row.notes,
    isManualOverride: false,
  }));
}
