import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Plus, Save, Trash2 } from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  calculateBudgetSummary,
  formatINR,
  getLineItemTotal,
} from '../lib/budget';
import type { BudgetCategory, BudgetItem } from '../types/spacecraft';

interface BudgetPlannerProps {
  targetBudgetInr: number;
  items: BudgetItem[];
  onChangeTargetBudget: (amount: number) => void;
  onChangeItems: (items: BudgetItem[]) => void;
  onPersistBudget?: () => Promise<void>;
  canPersist?: boolean;
  savingBudget?: boolean;
}

const CHART_COLORS = [
  '#20221F',
  '#747D64',
  '#A58B69',
  '#CBBFA9',
  '#5D664E',
  '#8C857B',
  '#4B4F48',
];

export function BudgetPlanner({
  targetBudgetInr,
  items,
  onChangeTargetBudget,
  onChangeItems,
  onPersistBudget,
  canPersist = false,
  savingBudget = false,
}: BudgetPlannerProps) {
  const [newCategory, setNewCategory] = useState<BudgetCategory>('Furniture');
  const [newName, setNewName] = useState('');
  const [newCost, setNewCost] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newNotes, setNewNotes] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const summary = useMemo(
    () => calculateBudgetSummary(items, targetBudgetInr),
    [items, targetBudgetInr],
  );

  const updateItem = (clientId: string, patch: Partial<BudgetItem>) => {
    onChangeItems(
      items.map((row) =>
        row.clientId === clientId
          ? { ...row, ...patch, isManualOverride: true }
          : row,
      ),
    );
  };

  const removeItem = (clientId: string) => {
    onChangeItems(items.filter((row) => row.clientId !== clientId));
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const trimmed = newName.trim();
    const costNum = Number(newCost);
    const qtyNum = Math.max(1, Math.round(Number(newQty) || 1));

    if (!trimmed) {
      setAddError('Enter an item description.');
      return;
    }
    if (!Number.isFinite(costNum) || costNum < 0) {
      setAddError('Enter a valid non-negative INR cost.');
      return;
    }

    const next: BudgetItem = {
      clientId: `item-${Date.now()}`,
      category: newCategory,
      name: trimmed,
      estimatedCost: Math.round(costNum),
      quantity: qtyNum,
      notes: newNotes.trim(),
      isManualOverride: true,
    };
    onChangeItems([...items, next]);
    setNewName('');
    setNewCost('');
    setNewQty('1');
    setNewNotes('');
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#747D64] mb-2">
            Indicative Cost Estimator
          </p>
          <h2 className="font-editorial text-3xl text-[#20221F]">Intelligent Budget Planner</h2>
          <p className="text-sm text-[#4B4F48] mt-1">
            All figures are estimated INR planning costs. Edit any row directly to override totals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-[#4B4F48] flex items-center gap-2">
            Target Budget (₹)
            <input
              type="number"
              min={25000}
              step={5000}
              value={targetBudgetInr}
              onChange={(e) => onChangeTargetBudget(Math.max(0, Number(e.target.value) || 0))}
              className="w-36 px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-sm font-medium tabular-nums text-[#20221F] focus:outline-none focus:border-[#20221F]"
            />
          </label>
          {canPersist && onPersistBudget && (
            <button
              type="button"
              onClick={onPersistBudget}
              disabled={savingBudget}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#20221F] text-[#F7F5F0] text-xs font-medium hover:bg-[#747D64] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              {savingBudget ? 'Saving...' : 'Save Budget'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DDD3C4] bg-[#F0ECE3]">
        <div className="p-6 border-b lg:border-b-0 border-r border-[#DDD3C4]">
          <p className="text-xs text-[#6E716A] mb-1.5">Estimated total</p>
          <p className="font-editorial font-normal text-2xl md:text-3xl text-[#20221F] tabular-nums">
            {formatINR(summary.totalEstimated)}
          </p>
        </div>
        <div className="p-6 border-b lg:border-b-0 lg:border-r border-[#DDD3C4]">
          <p className="text-xs text-[#6E716A] mb-1.5">Target budget</p>
          <p className="font-editorial font-normal text-2xl md:text-3xl text-[#20221F] tabular-nums">
            {formatINR(summary.targetBudget)}
          </p>
        </div>
        <div className="p-6 border-r border-[#DDD3C4]">
          <p className="text-xs text-[#6E716A] mb-1.5">
            {summary.isOverBudget ? 'Over budget by' : 'Remaining budget'}
          </p>
          <p
            className={`font-editorial font-normal text-2xl md:text-3xl tabular-nums ${
              summary.isOverBudget ? 'text-[#87312A]' : 'text-[#4F5A41]'
            }`}
          >
            {formatINR(Math.abs(summary.remaining))}
          </p>
          {summary.isOverBudget && (
            <p className="inline-flex items-center gap-1 text-[11px] text-[#87312A] mt-1">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              Exceeds target
            </p>
          )}
        </div>
        <div className="p-6">
          <p className="text-xs text-[#6E716A] mb-1.5">Budget utilization</p>
          <p className="font-editorial font-normal text-2xl md:text-3xl text-[#20221F] tabular-nums">
            {summary.utilizationPercent}%
          </p>
          <div className="mt-2.5 h-1.5 w-full bg-[#DDD3C4] overflow-hidden">
            <div
              className={`h-full transition-all ${
                summary.isOverBudget ? 'bg-[#87312A]' : 'bg-[#747D64]'
              }`}
              style={{ width: `${Math.min(100, summary.utilizationPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        <div className="p-6 md:p-7 border border-[#DDD3C4] bg-[#F7F5F0] flex flex-col">
          <h3 className="font-editorial font-normal text-xl text-[#20221F] mb-1">Allocation Share</h3>
          <p className="text-xs text-[#6E716A] mb-4">Share of total estimated cost by category</p>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#4B4F48]">Add line items to view chart.</p>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.categoryBreakdown}
                    dataKey="amount"
                    nameKey="category"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {summary.categoryBreakdown.map((entry, idx) => (
                      <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => formatINR(Number(val))}
                    contentStyle={{
                      backgroundColor: '#F7F5F0',
                      borderColor: '#DDD3C4',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="mt-auto pt-4 border-t border-[#DDD3C4]/60 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs">
            {summary.categoryBreakdown.map((row, idx) => (
              <div key={row.category} className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <span className="truncate text-[#20221F]">{row.category}</span>
                <span className="text-[#6E716A] tabular-nums ml-auto">{row.sharePercent}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 md:p-7 border border-[#DDD3C4] bg-[#F7F5F0] flex flex-col">
          <h3 className="font-editorial font-normal text-xl text-[#20221F] mb-1">Category Spend (INR)</h3>
          <p className="text-xs text-[#6E716A] mb-4">Estimated expenditure per trade</p>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#4B4F48]">Add line items to view chart.</p>
          ) : (
            <div className="flex-1 min-h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.categoryBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 20, bottom: 4, left: 10 }}
                >
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#4B4F48' }}
                    axisLine={{ stroke: '#DDD3C4' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={88}
                    tick={{ fontSize: 11, fill: '#20221F' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown) => formatINR(Number(val))}
                    contentStyle={{
                      backgroundColor: '#F7F5F0',
                      borderColor: '#DDD3C4',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="amount" fill="#747D64" barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Itemized Editable Breakdown */}
      <div className="border border-[#DDD3C4] bg-[#F7F5F0]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#DDD3C4] bg-[#F0ECE3] text-left text-xs font-medium text-[#4B4F48]">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Item Description</th>
                <th className="py-3 px-4 w-32 text-right">Unit Cost (₹)</th>
                <th className="py-3 px-4 w-20 text-right">Qty</th>
                <th className="py-3 px-4 w-32 text-right">Line Total</th>
                <th className="py-3 px-4 w-12" aria-label="Actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD3C4]">
              {items.map((row) => (
                <tr key={row.clientId} className="align-middle hover:bg-[#F0ECE3]/50">
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Category for ${row.name}`}
                      value={row.category}
                      onChange={(e) =>
                        updateItem(row.clientId, { category: e.target.value as BudgetCategory })
                      }
                      className="bg-transparent text-xs font-medium text-[#20221F] focus:outline-none border-b border-transparent focus:border-[#20221F]"
                    >
                      {BUDGET_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="text"
                      aria-label={`Description for ${row.name}`}
                      value={row.name}
                      onChange={(e) => updateItem(row.clientId, { name: e.target.value })}
                      className="w-full bg-transparent text-[#20221F] font-medium focus:outline-none border-b border-transparent focus:border-[#20221F]"
                    />
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6E716A]">
                      <input
                        type="text"
                        aria-label={`Notes for ${row.name}`}
                        value={row.notes}
                        placeholder="Add note (optional)"
                        onChange={(e) => updateItem(row.clientId, { notes: e.target.value })}
                        className="flex-1 bg-transparent text-[11px] text-[#6E716A] focus:text-[#20221F] focus:outline-none border-b border-transparent focus:border-[#DDD3C4]"
                      />
                      {row.isManualOverride && (
                        <span className="shrink-0">· Override</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      aria-label={`Estimated unit cost for ${row.name}`}
                      value={row.estimatedCost}
                      onChange={(e) =>
                        updateItem(row.clientId, {
                          estimatedCost: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-28 text-right bg-transparent tabular-nums text-[#20221F] focus:outline-none border-b border-[#DDD3C4] focus:border-[#20221F]"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <input
                      type="number"
                      min={1}
                      max={99}
                      aria-label={`Quantity for ${row.name}`}
                      value={row.quantity}
                      onChange={(e) =>
                        updateItem(row.clientId, {
                          quantity: Math.max(1, Math.round(Number(e.target.value) || 1)),
                        })
                      }
                      className="w-14 text-right bg-transparent tabular-nums text-[#20221F] focus:outline-none border-b border-[#DDD3C4] focus:border-[#20221F]"
                    />
                  </td>
                  <td className="py-3 px-4 text-right font-medium tabular-nums text-[#20221F]">
                    {formatINR(getLineItemTotal(row))}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => removeItem(row.clientId)}
                      aria-label={`Remove ${row.name}`}
                      className="p-1.5 text-[#4B4F48] hover:text-[#87312A] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#6E716A]">
                    No budget items yet. Add your first line item below to calculate totals.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Add New Item Form */}
        <form onSubmit={handleAddItem} className="p-5 bg-[#F0ECE3] border-t border-[#DDD3C4]">
          <p className="text-xs font-medium text-[#20221F] mb-3">Add Budget Item</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-2">
              <label htmlFor="new-item-cat" className="block text-[11px] text-[#4B4F48] mb-1">
                Category
              </label>
              <select
                id="new-item-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as BudgetCategory)}
                className="w-full px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-xs text-[#20221F]"
              >
                {BUDGET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="new-item-name" className="block text-[11px] text-[#4B4F48] mb-1">
                Description
              </label>
              <input
                id="new-item-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Fluted oak TV console"
                className="w-full px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-xs text-[#20221F]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="new-item-notes" className="block text-[11px] text-[#4B4F48] mb-1">
                Notes (optional)
              </label>
              <input
                id="new-item-notes"
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Finish or supplier note"
                className="w-full px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-xs text-[#20221F]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="new-item-cost" className="block text-[11px] text-[#4B4F48] mb-1">
                Est. Cost (₹)
              </label>
              <input
                id="new-item-cost"
                type="number"
                min={0}
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                placeholder="18000"
                className="w-full px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-xs tabular-nums text-[#20221F]"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="new-item-qty" className="block text-[11px] text-[#4B4F48] mb-1">
                Qty
              </label>
              <input
                id="new-item-qty"
                type="number"
                min={1}
                max={999}
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-xs tabular-nums text-[#20221F]"
              />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#20221F] text-[#F7F5F0] text-xs font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Item
              </button>
            </div>
          </div>
          {addError && <p className="text-xs text-[#87312A] mt-2">{addError}</p>}
        </form>
      </div>
    </div>
  );
}
