import { useMemo, useState } from 'react';
import {
  formatCompactRupiah,
  formatRupiah,
  getCategoryColor,
  type Transaction,
} from '../lib/finance';

type DonutMode = 'expense' | 'comparison' | 'income';

interface SliceItem {
  label: string;
  amount: number;
  color: string;
  percentage: number;
  count: number;
}

interface CategoryDonutChartProps {
  transactions: Transaction[];
  monthLabel: string;
  selectedCategory: string | null;
  onSelectCategory?: (category: string | null) => void;
}

export function CategoryDonutChart({
  transactions,
  monthLabel,
  selectedCategory,
  onSelectCategory,
}: CategoryDonutChartProps) {
  const [mode, setMode] = useState<DonutMode>('expense');
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const { slices, totalAmount, totalIncome, totalExpense } = useMemo(() => {
    const incomeTxs = transactions.filter((t) => t.type === 'income');
    const expenseTxs = transactions.filter((t) => t.type === 'expense');
    const sumIncome = incomeTxs.reduce((acc, t) => acc + t.amount, 0);
    const sumExpense = expenseTxs.reduce((acc, t) => acc + t.amount, 0);

    if (mode === 'comparison') {
      const total = sumIncome + sumExpense;
      const list: SliceItem[] = [];
      if (sumIncome > 0) {
        list.push({
          label: 'Total Pemasukan',
          amount: sumIncome,
          color: '#16A34A',
          percentage: total > 0 ? (sumIncome / total) * 100 : 0,
          count: incomeTxs.length,
        });
      }
      if (sumExpense > 0) {
        list.push({
          label: 'Total Pengeluaran',
          amount: sumExpense,
          color: '#DC2626',
          percentage: total > 0 ? (sumExpense / total) * 100 : 0,
          count: expenseTxs.length,
        });
      }
      return {
        slices: list,
        totalAmount: total,
        totalIncome: sumIncome,
        totalExpense: sumExpense,
      };
    }

    const activeTxs = mode === 'income' ? incomeTxs : expenseTxs;
    const grouped = new Map<string, { amount: number; count: number }>();

    for (const tx of activeTxs) {
      const prev = grouped.get(tx.category) ?? { amount: 0, count: 0 };
      grouped.set(tx.category, {
        amount: prev.amount + tx.amount,
        count: prev.count + 1,
      });
    }

    const sum = activeTxs.reduce((acc, t) => acc + t.amount, 0);
    const list: SliceItem[] = Array.from(grouped.entries())
      .map(([category, info]) => ({
        label: category,
        amount: info.amount,
        color: getCategoryColor(category, mode === 'income' ? 'income' : 'expense'),
        percentage: sum > 0 ? (info.amount / sum) * 100 : 0,
        count: info.count,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      slices: list,
      totalAmount: sum,
      totalIncome: sumIncome,
      totalExpense: sumExpense,
    };
  }, [transactions, mode]);

  const activeSlice = useMemo(() => {
    const targetLabel = hoveredLabel ?? (mode === 'expense' ? selectedCategory : null);
    if (!targetLabel) return null;
    return slices.find((s) => s.label === targetLabel) ?? null;
  }, [hoveredLabel, selectedCategory, slices, mode]);

  // SVG stroke-dasharray donut geometry
  const size = 200;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedOffset = 0;
  const arcs = slices.map((slice) => {
    const dashLength = (slice.percentage / 100) * circumference;
    const gap = slices.length > 1 ? 2.5 : 0;
    const visibleLength = Math.max(0, dashLength - gap);
    const offset = accumulatedOffset;
    accumulatedOffset += dashLength;
    return {
      ...slice,
      visibleLength,
      offset,
    };
  });

  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

  return (
    <section
      aria-label="Ringkasan Grafik Lingkaran"
      className="bg-white border border-[#D8E5DB] rounded-xl p-5 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Ringkasan Grafik Lingkaran
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Otomatis terangkum per kategori · {monthLabel}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAF2EC] rounded-lg">
          <button
            type="button"
            onClick={() => setMode('expense')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'expense'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setMode('comparison')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'comparison'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Masuk vs Keluar
          </button>
          <button
            type="button"
            onClick={() => setMode('income')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'income'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pemasukan
          </button>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada data {mode === 'income' ? 'pemasukan' : 'transaksi'} pada {monthLabel}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Catat transaksi melalui kolom Catat Cepat di atas untuk melihat ringkasan otomatis.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          {/* Donut SVG */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center relative">
            <div className="relative w-[200px] h-[200px]">
              <svg
                viewBox={`0 0 ${size} ${size}`}
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`Grafik lingkaran ${mode}`}
              >
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#EAF2EC"
                  strokeWidth={strokeWidth}
                />
                {arcs.map((arc) => {
                  const isHighlighted =
                    hoveredLabel === arc.label ||
                    (mode === 'expense' && selectedCategory === arc.label);
                  const isDimmed =
                    (hoveredLabel !== null && hoveredLabel !== arc.label) ||
                    (mode === 'expense' &&
                      selectedCategory !== null &&
                      selectedCategory !== arc.label &&
                      hoveredLabel === null);

                  return (
                    <circle
                      key={arc.label}
                      cx={size / 2}
                      cy={size / 2}
                      r={radius}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={isHighlighted ? strokeWidth + 4 : strokeWidth}
                      strokeDasharray={`${arc.visibleLength} ${circumference - arc.visibleLength}`}
                      strokeDashoffset={-arc.offset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.35 : 1}
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredLabel(arc.label)}
                      onMouseLeave={() => setHoveredLabel(null)}
                      onClick={() => {
                        if (mode === 'expense' && onSelectCategory) {
                          onSelectCategory(selectedCategory === arc.label ? null : arc.label);
                        }
                      }}
                    />
                  );
                })}
              </svg>

              {/* Center metric display */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
                <span className="text-[11px] font-medium text-slate-500 truncate max-w-[116px]">
                  {activeSlice
                    ? activeSlice.label
                    : mode === 'comparison'
                      ? 'Selisih Bersih'
                      : mode === 'income'
                        ? 'Total Pemasukan'
                        : 'Total Pengeluaran'}
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {activeSlice
                    ? formatCompactRupiah(activeSlice.amount)
                    : mode === 'comparison'
                      ? formatCompactRupiah(totalIncome - totalExpense)
                      : formatCompactRupiah(totalAmount)}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {activeSlice
                    ? `${activeSlice.percentage.toFixed(1)}% · ${activeSlice.count}x`
                    : mode === 'comparison'
                      ? `Hemat ${savingsRate}%`
                      : `${slices.length} kategori`}
                </span>
              </div>
            </div>
          </div>

          {/* Clean unboxed breakdown list */}
          <div className="sm:col-span-7 divide-y divide-slate-100">
            {slices.map((slice) => {
              const isSelected = mode === 'expense' && selectedCategory === slice.label;
              const isHovered = hoveredLabel === slice.label;

              return (
                <button
                  key={slice.label}
                  type="button"
                  onMouseEnter={() => setHoveredLabel(slice.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                  onClick={() => {
                    if (mode === 'expense' && onSelectCategory) {
                      onSelectCategory(isSelected ? null : slice.label);
                    }
                  }}
                  className={`w-full py-2 px-2 -mx-2 rounded-lg flex items-center justify-between gap-3 text-left transition-colors ${
                    mode === 'expense' && onSelectCategory ? 'cursor-pointer' : 'cursor-default'
                  } ${isSelected || isHovered ? 'bg-[#F2F7F3]' : ''}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-slate-800 truncate">
                      {slice.label}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {slice.count}x
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums font-medium text-slate-900">
                      {formatRupiah(slice.amount)}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 w-11 text-right">
                      {slice.percentage.toFixed(1)}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
