import { useMemo, useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import {
  INDONESIAN_MONTHS_SHORT,
  formatCompactRupiah,
  formatCountingDigits,
  formatRupiah,
  type MonthlyBudget,
  type Transaction,
} from '../lib/finance';

type ChartView = 'daily' | 'monthly';

interface MonthlyExpenseChartProps {
  transactions: Transaction[];
  selectedMonth: string; // YYYY-MM
  monthLabel: string;
  budgets: MonthlyBudget;
  onUpdateBudgetLimit: (limit: number) => Promise<void>;
}

export function MonthlyExpenseChart({
  transactions,
  selectedMonth,
  monthLabel,
  budgets,
  onUpdateBudgetLimit,
}: MonthlyExpenseChartProps) {
  const [view, setView] = useState<ChartView>('daily');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(budgets.monthlyLimit));

  const dailyData = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const buckets = Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      date: `${selectedMonth}-${String(i + 1).padStart(2, '0')}`,
      expense: 0,
      income: 0,
      topDesc: '',
      topAmount: 0,
    }));

    for (const tx of transactions) {
      if (!tx.date.startsWith(selectedMonth)) continue;
      const dayNum = Number(tx.date.slice(8, 10));
      const bucket = buckets[dayNum - 1];
      if (!bucket) continue;
      if (tx.type === 'expense') {
        bucket.expense += tx.amount;
        if (tx.amount > bucket.topAmount) {
          bucket.topAmount = tx.amount;
          bucket.topDesc = tx.description;
        }
      } else {
        bucket.income += tx.amount;
      }
    }

    const totalExpense = buckets.reduce((acc, b) => acc + b.expense, 0);
    const activeDays = buckets.filter((b) => b.expense > 0).length;
    const avgDaily = activeDays > 0 ? totalExpense / activeDays : 0;
    const dailyPaceLimit = budgets.monthlyLimit > 0 ? budgets.monthlyLimit / daysInMonth : 0;
    const maxVal = Math.max(
      ...buckets.map((b) => b.expense),
      dailyPaceLimit,
      100000
    );

    const peakDay = buckets.reduce(
      (best, curr) => (curr.expense > best.expense ? curr : best),
      buckets[0]
    );

    return {
      buckets,
      totalExpense,
      avgDaily,
      dailyPaceLimit,
      maxVal,
      peakDay,
    };
  }, [transactions, selectedMonth, budgets.monthlyLimit]);

  const monthlyTrendData = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split('-');
    const baseYear = Number(yStr);
    const baseMonth = Number(mStr) - 1;

    const months: Array<{
      key: string;
      label: string;
      income: number;
      expense: number;
    }> = [];

    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(baseYear, baseMonth - i, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: `${INDONESIAN_MONTHS_SHORT[m]} ${String(y).slice(2)}`,
        income: 0,
        expense: 0,
      });
    }

    const map = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const mKey = tx.date.slice(0, 7);
      const target = map.get(mKey);
      if (!target) continue;
      if (tx.type === 'income') {
        target.income += tx.amount;
      } else {
        target.expense += tx.amount;
      }
    }

    const maxVal = Math.max(
      ...months.flatMap((m) => [m.income, m.expense]),
      1_000_000
    );

    return { months, maxVal };
  }, [transactions, selectedMonth]);

  const budgetUsagePct =
    budgets.monthlyLimit > 0
      ? Math.min(100, Math.round((dailyData.totalExpense / budgets.monthlyLimit) * 100))
      : 0;

  async function saveBudgetLimit() {
    const numeric = Number(budgetDraft.replace(/[^\d]/g, ''));
    if (Number.isFinite(numeric) && numeric >= 0) {
      await onUpdateBudgetLimit(numeric);
    }
    setEditingBudget(false);
  }

  // SVG dimensions
  const chartW = 640;
  const chartH = 220;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 30;
  const innerW = chartW - padLeft - padRight;
  const innerH = chartH - padTop - padBottom;

  return (
    <section
      aria-label="Visualisasi Grafik Pengeluaran Bulanan"
      className="bg-white border border-[#D8E5DB] rounded-xl p-5 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Grafik Pengeluaran Bulanan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {view === 'daily'
              ? `Pola pengeluaran harian · ${monthLabel}`
              : 'Perbandingan pemasukan & pengeluaran 6 bulan terakhir'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAF2EC] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setView('daily');
              setHoveredIndex(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'daily'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Harian Bulan Ini
          </button>
          <button
            type="button"
            onClick={() => {
              setView('monthly');
              setHoveredIndex(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tren 6 Bulan
          </button>
        </div>
      </div>

      {/* Interactive Chart Viewport */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="w-full h-56 overflow-visible"
          role="img"
          aria-label={
            view === 'daily'
              ? `Grafik pengeluaran harian ${monthLabel}`
              : 'Grafik tren pemasukan dan pengeluaran 6 bulan'
          }
        >
          {/* Horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + innerH * (1 - ratio);
            const activeMax = view === 'daily' ? dailyData.maxVal : monthlyTrendData.maxVal;
            const tickVal = Math.round(activeMax * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartW - padRight}
                  y2={y}
                  stroke="#EAF2EC"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {ratio === 0 ? '0' : formatCompactRupiah(tickVal).replace('Rp ', '')}
                </text>
              </g>
            );
          })}

          {view === 'daily' ? (
            <>
              {/* Average daily dashed reference line */}
              {dailyData.avgDaily > 0 && (
                <g>
                  <line
                    x1={padLeft}
                    y1={padTop + innerH * (1 - dailyData.avgDaily / dailyData.maxVal)}
                    x2={chartW - padRight}
                    y2={padTop + innerH * (1 - dailyData.avgDaily / dailyData.maxVal)}
                    stroke="#15803D"
                    strokeWidth={1.25}
                    strokeDasharray="4 4"
                    opacity={0.65}
                  />
                </g>
              )}

              {/* Daily bars */}
              {dailyData.buckets.map((bucket, idx) => {
                const count = dailyData.buckets.length;
                const slotW = innerW / count;
                const barW = Math.max(5, slotW * 0.62);
                const x = padLeft + idx * slotW + (slotW - barW) / 2;
                const h =
                  bucket.expense > 0
                    ? Math.max(3, (bucket.expense / dailyData.maxVal) * innerH)
                    : 0;
                const y = padTop + innerH - h;
                const isOverPace =
                  dailyData.dailyPaceLimit > 0 && bucket.expense > dailyData.dailyPaceLimit * 1.5;
                const isHovered = hoveredIndex === idx;

                return (
                  <g
                    key={bucket.date}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    {/* Invisible hover hit area */}
                    <rect
                      x={padLeft + idx * slotW}
                      y={padTop}
                      width={slotW}
                      height={innerH}
                      fill={isHovered ? '#F2F7F3' : 'transparent'}
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx={2}
                      fill={
                        bucket.expense === 0
                          ? '#DCE7DF'
                          : isOverPace
                            ? '#DC2626'
                            : '#4D7C0F'
                      }
                      opacity={hoveredIndex !== null && !isHovered ? 0.45 : 1}
                      className="transition-opacity duration-150"
                    />
                    {/* Small green dot indicator when day has income */}
                    {bucket.income > 0 && (
                      <circle
                        cx={x + barW / 2}
                        cy={padTop + 6}
                        r={3}
                        fill="#16A34A"
                      />
                    )}
                    {/* X-axis tick labels every 5 days */}
                    {(bucket.day === 1 ||
                      bucket.day === count ||
                      (bucket.day % 5 === 0 && bucket.day < count - 1)) && (
                      <text
                        x={x + barW / 2}
                        y={chartH - 10}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-mono tabular-nums"
                      >
                        {bucket.day}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          ) : (
            /* 6-Month Grouped Comparison Bars */
            monthlyTrendData.months.map((m, idx) => {
              const slotW = innerW / monthlyTrendData.months.length;
              const barW = Math.min(22, slotW * 0.28);
              const centerX = padLeft + idx * slotW + slotW / 2;

              const incomeH =
                m.income > 0
                  ? Math.max(3, (m.income / monthlyTrendData.maxVal) * innerH)
                  : 0;
              const expenseH =
                m.expense > 0
                  ? Math.max(3, (m.expense / monthlyTrendData.maxVal) * innerH)
                  : 0;
              const isHovered = hoveredIndex === idx;

              return (
                <g
                  key={m.key}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={padLeft + idx * slotW + 4}
                    y={padTop}
                    width={slotW - 8}
                    height={innerH}
                    rx={4}
                    fill={isHovered ? '#F2F7F3' : 'transparent'}
                  />
                  {/* Income bar */}
                  <rect
                    x={centerX - barW - 2}
                    y={padTop + innerH - incomeH}
                    width={barW}
                    height={incomeH}
                    rx={2.5}
                    fill="#16A34A"
                    opacity={hoveredIndex !== null && !isHovered ? 0.45 : 1}
                    className="transition-opacity duration-150"
                  />
                  {/* Expense bar */}
                  <rect
                    x={centerX + 2}
                    y={padTop + innerH - expenseH}
                    width={barW}
                    height={expenseH}
                    rx={2.5}
                    fill="#DC2626"
                    opacity={hoveredIndex !== null && !isHovered ? 0.45 : 1}
                    className="transition-opacity duration-150"
                  />
                  <text
                    x={centerX}
                    y={chartH - 10}
                    textAnchor="middle"
                    className="fill-slate-600 text-[11px] font-medium"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })
          )}
        </svg>

        {/* Live hover details strip */}
        <div className="mt-2 min-h-[24px] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
          {view === 'daily' && hoveredIndex !== null && dailyData.buckets[hoveredIndex] ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">
                Tanggal {dailyData.buckets[hoveredIndex].day} {monthLabel}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-red-600">
                Keluar: {formatRupiah(dailyData.buckets[hoveredIndex].expense)}
              </span>
              {dailyData.buckets[hoveredIndex].income > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-mono tabular-nums text-green-700">
                    Masuk: {formatRupiah(dailyData.buckets[hoveredIndex].income)}
                  </span>
                </>
              )}
              {dailyData.buckets[hoveredIndex].topDesc && (
                <>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-500 truncate max-w-[240px]">
                    Terbesar: {dailyData.buckets[hoveredIndex].topDesc}
                  </span>
                </>
              )}
            </div>
          ) : view === 'monthly' &&
            hoveredIndex !== null &&
            monthlyTrendData.months[hoveredIndex] ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">
                {monthlyTrendData.months[hoveredIndex].label}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-green-700">
                Pemasukan: {formatRupiah(monthlyTrendData.months[hoveredIndex].income)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-red-600">
                Pengeluaran: {formatRupiah(monthlyTrendData.months[hoveredIndex].expense)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-slate-800 font-medium">
                Selisih:{' '}
                {formatRupiah(
                  monthlyTrendData.months[hoveredIndex].income -
                    monthlyTrendData.months[hoveredIndex].expense,
                  true
                )}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              {view === 'daily' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-lime-700 inline-block" />
                    Pengeluaran harian
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
                    Di atas batas harian
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-green-600 inline-block" />
                    Ada pemasukan
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-green-600 inline-block" />
                    Pemasukan
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
                    Pengeluaran
                  </span>
                </>
              )}
            </div>
          )}

          <span className="text-xs font-mono tabular-nums text-slate-500">
            Rata-rata aktif: {formatRupiah(dailyData.avgDaily)}/hari
          </span>
        </div>
      </div>

      {/* Monthly Budget Progress Bar */}
      <div className="mt-4 pt-4 border-t border-[#E6EFE8]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-700">Anggaran Pengeluaran {monthLabel}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums text-slate-500">
              {formatRupiah(dailyData.totalExpense)} dari{' '}
              {editingBudget ? (
                <span className="inline-flex items-center gap-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(formatCountingDigits(e.target.value))}
                    className="w-28 px-2 py-0.5 text-xs font-mono tabular-nums border border-green-700 rounded bg-white text-slate-900 focus:outline-none"
                    aria-label="Batas anggaran bulanan"
                  />
                  <button
                    type="button"
                    onClick={saveBudgetLimit}
                    className="p-1 text-green-700 hover:text-green-900 cursor-pointer"
                    title="Simpan batas anggaran"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetDraft(formatCountingDigits(String(budgets.monthlyLimit)));
                    setEditingBudget(true);
                  }}
                  className="inline-flex items-center gap-1 text-slate-800 font-medium hover:text-green-700 cursor-pointer"
                >
                  <span>{formatRupiah(budgets.monthlyLimit)}</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </button>
              )}
            </span>
          </div>
          <span
            className={`text-xs font-mono tabular-nums font-semibold ${
              budgetUsagePct >= 95
                ? 'text-red-600'
                : budgetUsagePct >= 75
                  ? 'text-amber-600'
                  : 'text-green-700'
            }`}
          >
            {budgetUsagePct}% terpakai
          </span>
        </div>

        <div className="w-full h-2 bg-[#EAF2EC] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              budgetUsagePct >= 95
                ? 'bg-red-600'
                : budgetUsagePct >= 75
                  ? 'bg-amber-500'
                  : 'bg-green-700'
            }`}
            style={{ width: `${budgetUsagePct}%` }}
          />
        </div>
      </div>
    </section>
  );
}
