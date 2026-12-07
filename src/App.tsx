import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Check,
  FileText,
  LayoutDashboard,
  ListOrdered,
  Menu,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import { BankingHubView } from './components/BankingHubView';
import { CategoryDonutChart } from './components/CategoryDonutChart';
import { DompetLatifahLogo } from './components/DompetLatifahLogo';
import { MonthlyExpenseChart } from './components/MonthlyExpenseChart';
import { PdfReportModal } from './components/PdfReportModal';
import { QuickEntryBar } from './components/QuickEntryBar';
import { TransactionsTable } from './components/TransactionsTable';
import {
  INDONESIAN_MONTHS,
  buildFinancialAnalysis,
  formatCountingDigits,
  formatRupiah,
  getJakartaDateString,
  parseNominalInput,
  type FundingType,
  type LedgerState,
  type TransactionType,
} from './lib/finance';
import {
  apiConnectBank,
  apiCreateRule,
  apiCreateTransaction,
  apiDeleteRule,
  apiDeleteTransaction,
  apiFetchLedger,
  apiImportStatement,
  apiRemoveBank,
  apiResetLedger,
  apiSaveCashBalance,
  apiSyncBanks,
  apiToggleBankAutoSync,
  apiToggleRule,
  apiUpdateBudgetLimit,
  createEmptyLedgerState,
} from './lib/ledgerClient';

type NavTab = 'overview' | 'transactions' | 'banking' | 'reports';

const AVATAR_URL = '/src/assets/images/avatar_latifah_1796651362251.jpg';

function getMonthLabel(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const mIdx = Number(mStr) - 1;
  return `${INDONESIAN_MONTHS[mIdx] ?? mStr} ${yStr}`;
}

function getPreviousMonthKey(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function App() {
  const [ledger, setLedger] = useState<LedgerState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState(() => getJakartaDateString().slice(0, 7));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [autoNotice, setAutoNotice] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [editingCash, setEditingCash] = useState(false);
  const [cashDraft, setCashDraft] = useState('');

  const fetchLedger = useCallback(async () => {
    try {
      setError(null);
      const data = await apiFetchLedger();
      setLedger(data);
      if (data.autoPostedCount && data.autoPostedCount > 0) {
        setAutoNotice(
          `${data.autoPostedCount} transaksi harian otomatis & mutasi bank hari ini telah dicatat.`
        );
        setTimeout(() => setAutoNotice(null), 5000);
      }
    } catch {
      setLedger(createEmptyLedgerState());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLedger();
  }, [fetchLedger]);

  // Available months from transactions + current month
  const availableMonths = useMemo(() => {
    const currentYm = getJakartaDateString().slice(0, 7);
    const set = new Set<string>([currentYm]);
    if (ledger) {
      for (const tx of ledger.transactions) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [ledger]);

  const monthLabel = useMemo(() => getMonthLabel(selectedMonth), [selectedMonth]);

  const monthTransactions = useMemo(() => {
    if (!ledger) return [];
    return ledger.transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [ledger, selectedMonth]);

  const prevMonthKey = useMemo(() => getPreviousMonthKey(selectedMonth), [selectedMonth]);

  const kpis = useMemo(() => {
    const cashBalance = ledger?.cashBalance ?? 0;
    const bankBalance = ledger
      ? ledger.banks.reduce((acc, b) => acc + b.balance, 0)
      : 0;
    const monthIncome = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const monthExpense = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const netCashflow = monthIncome - monthExpense;
    const savingsRate =
      monthIncome > 0 ? Math.round((netCashflow / monthIncome) * 100) : 0;

    const prevMonthTxs = ledger
      ? ledger.transactions.filter((t) => t.date.startsWith(prevMonthKey))
      : [];
    const prevExpense = prevMonthTxs
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    const expenseDeltaPct =
      prevExpense > 0
        ? Math.round(((monthExpense - prevExpense) / prevExpense) * 100)
        : null;

    return {
      cashBalance,
      bankBalance,
      monthIncome,
      monthExpense,
      netCashflow,
      savingsRate,
      expenseDeltaPct,
      incomeCount: monthTransactions.filter((t) => t.type === 'income').length,
      expenseCount: monthTransactions.filter((t) => t.type === 'expense').length,
    };
  }, [ledger, monthTransactions, prevMonthKey]);

  const financialAnalysis = useMemo(() => {
    const prevMonthTxs = ledger
      ? ledger.transactions.filter((t) => t.date.startsWith(prevMonthKey))
      : [];
    return buildFinancialAnalysis({
      monthLabel,
      monthTransactions,
      prevMonthTransactions: prevMonthTxs,
      cashBalance: kpis.cashBalance,
      bankBalance: kpis.bankBalance,
      budgetLimit: ledger?.budgets.monthlyLimit ?? 0,
    });
  }, [ledger, monthLabel, monthTransactions, prevMonthKey, kpis.cashBalance, kpis.bankBalance]);

  const categoryComparison = useMemo(() => {
    if (!ledger) return [];
    const currMap = new Map<string, number>();
    const prevMap = new Map<string, number>();

    for (const tx of ledger.transactions) {
      if (tx.type !== 'expense') continue;
      if (tx.date.startsWith(selectedMonth)) {
        currMap.set(tx.category, (currMap.get(tx.category) ?? 0) + tx.amount);
      } else if (tx.date.startsWith(prevMonthKey)) {
        prevMap.set(tx.category, (prevMap.get(tx.category) ?? 0) + tx.amount);
      }
    }

    const cats = new Set<string>([...currMap.keys(), ...prevMap.keys()]);
    const totalCurr = Array.from(currMap.values()).reduce((a, b) => a + b, 0);

    return Array.from(cats)
      .map((cat) => {
        const curr = currMap.get(cat) ?? 0;
        const prev = prevMap.get(cat) ?? 0;
        const share = totalCurr > 0 ? (curr / totalCurr) * 100 : 0;
        const diff = curr - prev;
        return { category: cat, curr, prev, share, diff };
      })
      .sort((a, b) => b.curr - a.curr);
  }, [ledger, selectedMonth, prevMonthKey]);

  async function handleQuickAdd(payload: {
    description: string;
    amount: number;
    type: TransactionType;
    category: string;
    date: string;
    fundingType: FundingType;
    bankId: string;
  }) {
    const nextState = await apiCreateTransaction(payload);
    setLedger(nextState);
    setSelectedMonth(payload.date.slice(0, 7));
  }

  async function handleDeleteTransaction(id: string) {
    const nextState = await apiDeleteTransaction(id);
    setLedger(nextState);
  }

  async function handleSyncBank(bankId?: string): Promise<number> {
    const result = await apiSyncBanks(bankId);
    setLedger(result.state);
    return result.addedCount;
  }

  async function handleToggleBankAutoSync(bankId: string, autoSyncDaily: boolean) {
    const nextState = await apiToggleBankAutoSync(bankId, autoSyncDaily);
    setLedger(nextState);
  }

  async function handleConnectBank(payload: {
    bankCode: string;
    accountMask: string;
    balance: number;
    autoSyncDaily: boolean;
  }) {
    const nextState = await apiConnectBank(payload);
    setLedger(nextState);
  }

  async function handleRemoveBank(bankId: string) {
    const nextState = await apiRemoveBank(bankId);
    setLedger(nextState);
  }

  async function handleImportStatement(rawText: string, bankId: string) {
    const result = await apiImportStatement(rawText, bankId);
    setLedger(result.state);
    return {
      importedCount: result.importedCount,
      skippedCount: result.skippedCount,
    };
  }

  async function handleCreateRule(payload: {
    title: string;
    description: string;
    amount: number;
    type: TransactionType;
    frequency: 'daily' | 'monthly';
    dayOfMonth?: number;
    bankId: string;
  }) {
    const nextState = await apiCreateRule(payload);
    setLedger(nextState);
  }

  async function handleToggleRule(ruleId: string, active: boolean) {
    const nextState = await apiToggleRule(ruleId, active);
    setLedger(nextState);
  }

  async function handleDeleteRule(ruleId: string) {
    const nextState = await apiDeleteRule(ruleId);
    setLedger(nextState);
  }

  async function handleUpdateBudgetLimit(limit: number) {
    const nextState = await apiUpdateBudgetLimit(limit);
    setLedger(nextState);
  }

  async function handleSaveCashBalance() {
    const numeric = parseNominalInput(cashDraft);
    const nextState = await apiSaveCashBalance(Math.max(0, numeric));
    setLedger(nextState);
    setEditingCash(false);
  }

  async function handleResetLedger(mode: 'empty' | 'sample') {
    const nextState = await apiResetLedger(mode);
    setLedger(nextState);
    setSelectedCategory(null);
    setAutoNotice(
      mode === 'empty'
        ? 'Buku kas dikosongkan. Mulai catat transaksi pertama Anda.'
        : 'Data contoh berhasil dimuat ulang.'
    );
    setTimeout(() => setAutoNotice(null), 4000);
  }

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transaksi', icon: ListOrdered },
    { id: 'banking', label: 'Integrasi Bank', icon: Building2 },
    { id: 'reports', label: 'Laporan Bulanan', icon: BarChart3 },
  ];

  const currentTabTitle =
    navItems.find((n) => n.id === activeTab)?.label ?? 'Ringkasan';

  return (
    <div className="min-h-screen bg-[#F2F7F3] text-[#0F2419] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-[#D8E5DB] flex-col justify-between">
        <div>
          <div className="h-16 px-5 flex items-center border-b border-[#E6EFE8]">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('overview');
              }}
              className="flex items-center gap-2.5 min-w-0 group"
            >
              <DompetLatifahLogo size={36} />
              <div className="min-w-0">
                <div className="font-display text-base font-bold tracking-tight text-slate-900 leading-tight whitespace-nowrap">
                  dompet Latifah
                </div>
                <div className="text-[10px] font-medium text-green-700 tracking-wide whitespace-nowrap mt-0.5">
                  Transparan · Akuntabel · Amanah
                </div>
              </div>
            </a>
          </div>

          <nav aria-label="Menu Utama" className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-green-50 text-green-800'
                      : 'text-slate-600 hover:bg-[#F2F7F3] hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-green-700' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E6EFE8] space-y-3">
          <div className="flex items-center gap-3">
            {avatarFailed ? (
              <div className="w-9 h-9 rounded-full bg-green-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                LA
              </div>
            ) : (
              <img
                src={AVATAR_URL}
                alt="Foto profil Latifah"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-full object-cover border border-[#D8E5DB] shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">Latifah</div>
              <div className="text-xs text-slate-500 truncate">
                {ledger ? `${ledger.banks.length} rekening aktif` : 'Keuangan Pribadi'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6EFE8] text-[11px]">
            <button
              type="button"
              onClick={() => handleResetLedger('empty')}
              className="text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Mulai dari nol</span>
            </button>
            <button
              type="button"
              onClick={() => handleResetLedger('sample')}
              className="text-green-700 hover:text-green-800 cursor-pointer"
            >
              Isi data contoh
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 w-64 bg-white h-full border-r border-[#D8E5DB] flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E6EFE8] gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DompetLatifahLogo size={32} />
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold text-slate-900 leading-tight truncate">
                      dompet Latifah
                    </div>
                    <div className="text-[9.5px] font-medium text-green-700 truncate mt-0.5">
                      Transparan · Akuntabel · Amanah
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-3 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium ${
                        active ? 'bg-green-50 text-green-800' : 'text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-3 border-t border-[#E6EFE8] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  void handleResetLedger('empty');
                  setMobileMenuOpen(false);
                }}
                className="text-slate-500 hover:text-slate-900"
              >
                Mulai dari nol
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleResetLedger('sample');
                  setMobileMenuOpen(false);
                }}
                className="text-green-700 font-medium"
              >
                Data contoh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-[#D8E5DB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="lg:hidden inline-flex items-center gap-2 font-display font-bold text-slate-900 whitespace-nowrap shrink-0">
                <DompetLatifahLogo size={26} />
                <span>dompet Latifah</span>
              </span>
              <span className="lg:hidden text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display text-base font-semibold text-slate-900 truncate">
                {currentTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Pilih bulan laporan"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setSelectedCategory(null);
              }}
              className="h-9 px-3 text-xs font-medium bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-800 focus:outline-none focus:border-green-700 cursor-pointer"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {getMonthLabel(ym)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              disabled={loading}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>CETAK LAPORAN</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
          {autoNotice && (
            <div className="px-4 py-2.5 bg-green-50 border border-green-200 rounded-lg text-xs text-green-900 flex items-center justify-between gap-2">
              <span>{autoNotice}</span>
              <button
                type="button"
                onClick={() => setAutoNotice(null)}
                className="text-green-700 hover:text-green-900 cursor-pointer"
                aria-label="Tutup pemberitahuan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6" aria-busy="true">
              <div className="h-32 bg-white border border-[#D8E5DB] rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-[#D8E5DB] rounded-xl animate-pulse"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-80 bg-white border border-[#D8E5DB] rounded-xl animate-pulse" />
                <div className="h-80 bg-white border border-[#D8E5DB] rounded-xl animate-pulse" />
              </div>
            </div>
          ) : error || !ledger ? (
            <div className="bg-white border border-[#D8E5DB] rounded-xl p-8 text-center">
              <p className="text-sm font-medium text-red-600">
                {error ?? 'Gagal memuat data.'}
              </p>
              <button
                type="button"
                onClick={() => void fetchLedger()}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-green-700 rounded-lg cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <>
              {(activeTab === 'overview' || activeTab === 'transactions') && (
                <QuickEntryBar banks={ledger.banks} onSubmit={handleQuickAdd} />
              )}

              {activeTab === 'overview' && (
                <>
                  {/* 4-Column KPI Strip */}
                  <section
                    aria-label="Ringkasan Angka Keuangan"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                  >
                    <div className="bg-white border border-[#D8E5DB] rounded-xl p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-medium text-slate-500">
                          Sumber Dana · Cash (Tunai)
                        </div>
                        {!editingCash && (
                          <button
                            type="button"
                            onClick={() => {
                              setCashDraft(
                                kpis.cashBalance > 0
                                  ? formatCountingDigits(String(Math.round(kpis.cashBalance)))
                                  : ''
                              );
                              setEditingCash(true);
                            }}
                            title="Atur saldo Cash"
                            className="p-1 text-slate-400 hover:text-green-700 rounded cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {editingCash ? (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cashDraft}
                            onChange={(e) => setCashDraft(formatCountingDigits(e.target.value))}
                            placeholder="0"
                            aria-label="Atur saldo Cash"
                            className="w-full h-8 px-2.5 text-sm font-mono tabular-nums border border-green-700 rounded-md bg-white text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveCashBalance()}
                            title="Simpan saldo Cash"
                            className="h-8 px-2 text-white bg-green-700 hover:bg-green-800 rounded-md cursor-pointer shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                          {formatRupiah(kpis.cashBalance)}
                        </div>
                      )}
                      <div className="text-xs text-slate-500 mt-1">
                        Dompet tunai harian
                      </div>
                    </div>

                    <div className="bg-white border border-[#D8E5DB] rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Sumber Dana · Bank
                      </div>
                      <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                        {formatRupiah(kpis.bankBalance)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {ledger.banks.length} rekening terhubung
                      </div>
                    </div>

                    <div className="bg-white border border-[#D8E5DB] rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Pemasukan · {monthLabel}
                      </div>
                      <div className="text-xl font-bold font-mono tabular-nums text-green-700 mt-1.5">
                        {formatRupiah(kpis.monthIncome)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                        {kpis.incomeCount}x masuk · hemat {kpis.savingsRate}%
                      </div>
                    </div>

                    <div className="bg-white border border-[#D8E5DB] rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Pengeluaran · {monthLabel}
                      </div>
                      <div className="text-xl font-bold font-mono tabular-nums text-red-600 mt-1.5">
                        {formatRupiah(kpis.monthExpense)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {kpis.expenseCount}x keluar
                        {kpis.expenseDeltaPct !== null && (
                          <span>
                            {' · '}
                            {kpis.expenseDeltaPct > 0
                              ? `+${kpis.expenseDeltaPct}% vs bln lalu`
                              : `${kpis.expenseDeltaPct}% vs bln lalu`}
                          </span>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* 2-Column Interactive Visualizations */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    <div className="xl:col-span-5 flex flex-col">
                      <CategoryDonutChart
                        transactions={monthTransactions}
                        monthLabel={monthLabel}
                        selectedCategory={selectedCategory}
                        onSelectCategory={setSelectedCategory}
                      />
                    </div>
                    <div className="xl:col-span-7 flex flex-col">
                      <MonthlyExpenseChart
                        transactions={ledger.transactions}
                        selectedMonth={selectedMonth}
                        monthLabel={monthLabel}
                        budgets={ledger.budgets}
                        onUpdateBudgetLimit={handleUpdateBudgetLimit}
                      />
                    </div>
                  </div>

                  {/* Compact Ledger Preview */}
                  <TransactionsTable
                    transactions={monthTransactions}
                    banks={ledger.banks}
                    selectedCategory={selectedCategory}
                    onClearCategory={() => setSelectedCategory(null)}
                    onDelete={handleDeleteTransaction}
                    compact
                    onViewAll={() => setActiveTab('transactions')}
                    onOpenPdfModal={() => setPdfModalOpen(true)}
                  />
                </>
              )}

              {activeTab === 'transactions' && (
                <TransactionsTable
                  transactions={ledger.transactions}
                  banks={ledger.banks}
                  selectedCategory={selectedCategory}
                  onClearCategory={() => setSelectedCategory(null)}
                  onDelete={handleDeleteTransaction}
                  onOpenPdfModal={() => setPdfModalOpen(true)}
                />
              )}

              {activeTab === 'banking' && (
                <BankingHubView
                  banks={ledger.banks}
                  rules={ledger.rules}
                  onSyncBank={handleSyncBank}
                  onToggleBankAutoSync={handleToggleBankAutoSync}
                  onConnectBank={handleConnectBank}
                  onRemoveBank={handleRemoveBank}
                  onImportStatement={handleImportStatement}
                  onCreateRule={handleCreateRule}
                  onToggleRule={handleToggleRule}
                  onDeleteRule={handleDeleteRule}
                />
              )}

              {activeTab === 'reports' && (
                <div className="space-y-6">
                  {/* Automatic Financial Analysis + Print PDF CTA */}
                  <section className="bg-white border border-[#D8E5DB] rounded-xl p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">
                          Analisa Keuangan Otomatis · {monthLabel}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Status: {financialAnalysis.healthStatus} · Rasio hemat{' '}
                          {financialAnalysis.savingsRate}% · Rata-rata keluar{' '}
                          {formatRupiah(financialAnalysis.avgDailyExpense)}/hari
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPdfModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Cetak Laporan PDF (Kop Merah)</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-[#F4F8F5] border border-[#D8E5DB] space-y-2 text-xs text-slate-700">
                        <div className="font-semibold text-slate-900">Ringkasan Analisa</div>
                        {financialAnalysis.insights.map((line, i) => (
                          <p key={`i-${i}`} className="leading-relaxed">
                            • {line}
                          </p>
                        ))}
                      </div>
                      <div className="p-4 rounded-lg bg-red-50/60 border border-red-200 space-y-2 text-xs text-slate-800">
                        <div className="font-semibold text-red-900">Rekomendasi Tindakan</div>
                        {financialAnalysis.recommendations.map((rec, i) => (
                          <p key={`r-${i}`} className="leading-relaxed">
                            • {rec}
                          </p>
                        ))}
                      </div>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    <div className="xl:col-span-7 flex flex-col">
                      <MonthlyExpenseChart
                        transactions={ledger.transactions}
                        selectedMonth={selectedMonth}
                        monthLabel={monthLabel}
                        budgets={ledger.budgets}
                        onUpdateBudgetLimit={handleUpdateBudgetLimit}
                      />
                    </div>
                    <div className="xl:col-span-5 flex flex-col">
                      <CategoryDonutChart
                        transactions={monthTransactions}
                        monthLabel={monthLabel}
                        selectedCategory={selectedCategory}
                        onSelectCategory={setSelectedCategory}
                      />
                    </div>
                  </div>

                  <section className="bg-white border border-[#D8E5DB] rounded-xl p-5">
                    <div className="mb-4">
                      <h2 className="text-base font-semibold text-slate-900">
                        Perbandingan Pengeluaran per Kategori · {monthLabel}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Evaluasi porsi pengeluaran tiap pos dibanding bulan sebelumnya.
                      </p>
                    </div>

                    {categoryComparison.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-500">
                        Belum ada data pengeluaran untuk dibandingkan.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border-t border-slate-100">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-500">
                              <th className="py-2.5 pr-4">Kategori</th>
                              <th className="py-2.5 px-3 text-right">Bulan Ini</th>
                              <th className="py-2.5 px-3 text-right">Bulan Lalu</th>
                              <th className="py-2.5 px-3 text-right">Selisih</th>
                              <th className="py-2.5 pl-3 text-right">Porsi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {categoryComparison.map((row) => (
                              <tr key={row.category} className="hover:bg-slate-50/80">
                                <td className="py-2.5 pr-4 font-medium text-slate-900">
                                  {row.category}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-semibold">
                                  {formatRupiah(row.curr)}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                                  {formatRupiah(row.prev)}
                                </td>
                                <td
                                  className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                                    row.diff > 0
                                      ? 'text-red-600'
                                      : row.diff < 0
                                        ? 'text-green-700'
                                        : 'text-slate-500'
                                  }`}
                                >
                                  {row.diff === 0 ? 'Rp 0' : formatRupiah(row.diff, true)}
                                </td>
                                <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-600">
                                  {row.share.toFixed(1)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <PdfReportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        analysis={financialAnalysis}
        transactions={monthTransactions}
      />
    </div>
  );
}
