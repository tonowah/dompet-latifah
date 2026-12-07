import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatIndonesianDate,
  formatRupiah,
  getCategoryColor,
  getSourceLabel,
  groupTransactionsAutomatically,
  type BankAccount,
  type GroupingMode,
  type Transaction,
} from '../lib/finance';

type ViewMode = 'list' | GroupingMode;

interface TransactionsTableProps {
  transactions: Transaction[];
  banks: BankAccount[];
  selectedCategory: string | null;
  onClearCategory?: () => void;
  onDelete: (id: string) => Promise<void>;
  compact?: boolean;
  onViewAll?: () => void;
  onOpenPdfModal?: () => void;
}

export function TransactionsTable({
  transactions,
  banks,
  selectedCategory,
  onClearCategory,
  onDelete,
  compact = false,
  onViewAll,
  onOpenPdfModal,
}: TransactionsTableProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [fundingFilter, setFundingFilter] = useState<'all' | 'cash' | 'bank'>('all');
  const [bankFilter, setBankFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const effectiveCategory = selectedCategory ?? (categoryFilter === 'all' ? null : categoryFilter);

  const allCategories = useMemo(() => {
    const names = new Set<string>([
      ...EXPENSE_CATEGORIES.map((c) => c.name),
      ...INCOME_CATEGORIES.map((c) => c.name),
    ]);
    return Array.from(names);
  }, []);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      const txFunding = tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank');
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (fundingFilter !== 'all' && txFunding !== fundingFilter) return false;
      if (bankFilter !== 'all' && tx.bankId !== bankFilter) return false;
      if (effectiveCategory && tx.category !== effectiveCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          tx.description.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.bankName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, fundingFilter, bankFilter, effectiveCategory, searchQuery]);

  const groupedData = useMemo(() => {
    if (viewMode === 'list') return [];
    return groupTransactionsAutomatically(filtered, viewMode);
  }, [filtered, viewMode]);

  const displayedRows = compact ? filtered.slice(0, 8) : filtered;

  function toggleGroup(key: string) {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? true),
    }));
  }

  function handleExportCsv() {
    const header = [
      'Tanggal',
      'Jam',
      'Uraian',
      'Kategori',
      'Jenis',
      'Nominal',
      'Sumber Dana',
      'Rekening',
      'Metode',
    ];
    const rows = filtered.map((tx) => {
      const txFunding = tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank');
      return [
        tx.date,
        tx.time,
        `"${tx.description.replace(/"/g, '""')}"`,
        `"${tx.category}"`,
        tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        String(tx.amount),
        txFunding === 'cash' ? 'Cash' : 'Bank',
        `"${tx.bankName}"`,
        `"${getSourceLabel(tx.source)}"`,
      ];
    });
    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dompet-latifah-transaksi.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      aria-label="Daftar Transaksi"
      className="bg-white border border-[#D8E5DB] rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {compact ? 'Catatan Mutasi & Transaksi Terbaru' : 'Semua Catatan Transaksi'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} transaksi ditampilkan
            {viewMode !== 'list' ? ` · ${groupedData.length} kelompok otomatis` : ''}
            {effectiveCategory ? ` · Filter kategori: ${effectiveCategory}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCategory && onClearCategory && (
            <button
              type="button"
              onClick={onClearCategory}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-green-800 bg-green-50 hover:bg-green-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Reset filter: {selectedCategory}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {onOpenPdfModal && (
            <button
              type="button"
              onClick={onOpenPdfModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Cetak PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#EAF2EC] hover:bg-[#DCE7DF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </button>

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="px-3 py-1.5 text-xs font-medium text-green-700 hover:text-green-800 hover:bg-green-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat semua
            </button>
          )}
        </div>
      </div>

      {/* Automatic Grouping Switcher + Filters */}
      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <div className="flex items-center gap-1 p-1 bg-[#EAF2EC] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'list', label: 'Kronologis' },
              { id: 'category', label: 'Kelompok Kategori' },
              { id: 'funding', label: 'Kelompok Dana' },
              { id: 'daily', label: 'Kelompok Harian' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === mode.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[180px]">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari uraian, kategori, atau sumber dana..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-green-700"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAF2EC] rounded-lg">
          {(['all', 'expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t === 'all' ? 'Semua' : t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAF2EC] rounded-lg">
          {(['all', 'cash', 'bank'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFundingFilter(f)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                fundingFilter === f
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f === 'all' ? 'Semua Dana' : f === 'cash' ? 'Cash' : 'Bank'}
            </button>
          ))}
        </div>

        {!compact && (
          <>
            <select
              aria-label="Filter kategori"
              value={selectedCategory ?? categoryFilter}
              onChange={(e) => {
                if (onClearCategory && selectedCategory) onClearCategory();
                setCategoryFilter(e.target.value);
              }}
              className="h-9 px-2.5 text-xs bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-700 focus:outline-none focus:border-green-700"
            >
              <option value="all">Semua Kategori</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter rekening"
              value={bankFilter}
              onChange={(e) => setBankFilter(e.target.value)}
              className="h-9 px-2.5 text-xs bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-700 focus:outline-none focus:border-green-700"
            >
              <option value="all">Semua Rekening</option>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {/* View Rendering: Flat List OR Automatic Groups */}
      {filtered.length === 0 ? (
        <div className="py-10 text-center border-t border-slate-100">
          <p className="text-sm font-medium text-slate-700">Tidak ada transaksi ditemukan</p>
          <p className="text-xs text-slate-500 mt-1">
            Ubah kata kunci pencarian atau catat transaksi baru di kolom Catat Transaksi.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pr-4">Uraian & Keterangan</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Kategori</th>
                <th className="py-2.5 px-3 hidden md:table-cell">Sumber Dana</th>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 pl-3 text-right">Nominal</th>
                <th className="py-2.5 pl-2 w-9 text-right">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {displayedRows.map((tx) => {
                const catColor = getCategoryColor(tx.category, tx.type);
                const isCash =
                  (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) === 'cash';
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-2.5 pr-4">
                      <div className="font-medium text-slate-900">{tx.description}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{getSourceLabel(tx.source)}</span>
                        <span className="sm:hidden" aria-hidden="true">
                          ·
                        </span>
                        <span className="sm:hidden">{tx.category}</span>
                        <span className="md:hidden" aria-hidden="true">
                          ·
                        </span>
                        <span className="md:hidden">
                          {isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 hidden sm:table-cell whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: catColor }}
                          aria-hidden="true"
                        />
                        <span>{tx.category}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 hidden md:table-cell text-slate-600 whitespace-nowrap">
                      {isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatIndonesianDate(tx.date)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        tx.type === 'income' ? 'text-green-700' : 'text-red-600'
                      }`}
                    >
                      {formatRupiah(tx.type === 'income' ? tx.amount : -tx.amount, true)}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
                        disabled={deletingId === tx.id}
                        title="Hapus transaksi"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Automatic Grouped View */
        <div className="divide-y divide-slate-200 border-t border-slate-200">
          {groupedData.map((group) => {
            const isOpen = expandedGroups[group.key] ?? true;
            return (
              <div key={group.key} className="py-2">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="w-full py-2 px-2 -mx-2 rounded-lg hover:bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: group.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {group.label}
                    </span>
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      {group.sublabel} · {group.count} transaksi
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-xs font-mono tabular-nums">
                    {group.type === 'mixed' ? (
                      <div className="flex items-center gap-3">
                        {group.incomeAmount > 0 && (
                          <span className="text-green-700 font-semibold">
                            +{formatRupiah(group.incomeAmount)}
                          </span>
                        )}
                        {group.expenseAmount > 0 && (
                          <span className="text-red-600 font-semibold">
                            -{formatRupiah(group.expenseAmount)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <>
                        <span className="text-slate-500">
                          {group.percentage.toFixed(1)}%
                        </span>
                        <span
                          className={`font-semibold ${
                            group.type === 'income' ? 'text-green-700' : 'text-red-600'
                          }`}
                        >
                          {formatRupiah(
                            group.type === 'income'
                              ? group.totalAmount
                              : -group.totalAmount,
                            true
                          )}
                        </span>
                      </>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-1 pl-7 pr-2 divide-y divide-slate-100">
                    {group.items.map((tx) => {
                      const isCash =
                        (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) ===
                        'cash';
                      return (
                        <div
                          key={tx.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">
                              {tx.description}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {formatIndonesianDate(tx.date)} ·{' '}
                              {isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`} ·{' '}
                              {tx.category}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-mono tabular-nums font-semibold ${
                                tx.type === 'income' ? 'text-green-700' : 'text-red-600'
                              }`}
                            >
                              {formatRupiah(
                                tx.type === 'income' ? tx.amount : -tx.amount,
                                true
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDelete(tx.id)}
                              disabled={deletingId === tx.id}
                              title="Hapus transaksi"
                              className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
