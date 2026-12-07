import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  Check,
  Plus,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  classifyDescription,
  extractInlineDescriptionAndNominal,
  formatCountingDigits,
  formatRupiah,
  getJakartaDateString,
  type BankAccount,
  type FundingType,
  type TransactionType,
} from '../lib/finance';

interface QuickEntryBarProps {
  banks: BankAccount[];
  onSubmit: (payload: {
    description: string;
    amount: number;
    type: TransactionType;
    category: string;
    date: string;
    fundingType: FundingType;
    bankId: string;
  }) => Promise<void>;
}

export function QuickEntryBar({ banks, onSubmit }: QuickEntryBarProps) {
  const [description, setDescription] = useState('');
  const [nominalRaw, setNominalRaw] = useState('');
  const [fundingType, setFundingType] = useState<FundingType>('cash');
  const [bankId, setBankId] = useState<string>(() => banks[0]?.id ?? '');
  const [manualType, setManualType] = useState<TransactionType | null>(null);
  const [manualCategory, setManualCategory] = useState<string | null>(null);
  const [date, setDate] = useState(() => getJakartaDateString());
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSavedText, setJustSavedText] = useState<string | null>(null);

  const descInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(
    () => extractInlineDescriptionAndNominal(description, nominalRaw),
    [description, nominalRaw]
  );

  const autoDetected = useMemo(
    () => classifyDescription(parsed.description || description),
    [parsed.description, description]
  );

  const effectiveType = manualType ?? autoDetected.type;
  const effectiveCategory =
    manualCategory ??
    (effectiveType === autoDetected.type
      ? autoDetected.category
      : effectiveType === 'income'
        ? 'Transfer & Hadiah'
        : 'Lainnya');

  const activeBankId = bankId || banks[0]?.id || '';
  const activeBank = banks.find((b) => b.id === activeBankId) ?? banks[0];
  const categoryOptions =
    effectiveType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!parsed.description || parsed.amount <= 0) {
      setErrorMsg(
        'Tuliskan uraian dan nominal transaksi yang valid (misal: Beli makan siang, 25.000).'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        description: parsed.description,
        amount: parsed.amount,
        type: effectiveType,
        category: effectiveCategory,
        date,
        fundingType,
        bankId: fundingType === 'cash' ? 'cash' : activeBankId,
      });

      const sourceLabel =
        fundingType === 'cash' ? 'Cash' : activeBank ? activeBank.bankCode : 'Bank';
      setJustSavedText(
        `${effectiveType === 'income' ? '+' : '-'}${formatRupiah(parsed.amount)} · ${parsed.description} (${sourceLabel})`
      );
      setDescription('');
      setNominalRaw('');
      setManualType(null);
      setManualCategory(null);
      setDate(getJakartaDateString());
      descInputRef.current?.focus();
      setTimeout(() => setJustSavedText(null), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Pencatatan Harian"
      className="bg-white border border-[#D8E5DB] rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Catat Transaksi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tulis uraian di atas, lalu sesuaikan pemasukan/pengeluaran, nominal, dan sumber dana di bawahnya.
          </p>
        </div>

        {justSavedText && (
          <div className="inline-flex items-center gap-1.5 text-xs text-green-700 font-medium">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">Tercatat: {justSavedText}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-3.5">
        {/* Baris 1: Uraian (Otomatis mendeteksi jenis & kategori) */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="quick-uraian"
              className="text-xs font-medium text-slate-700"
            >
              Uraian Transaksi
            </label>
            <span className="text-[11px] text-slate-500">
              {manualType || manualCategory ? 'Mode manual' : 'Deteksi otomatis'}:{' '}
              <span
                className={`font-semibold ${
                  effectiveType === 'income' ? 'text-green-700' : 'text-red-600'
                }`}
              >
                {effectiveType === 'income' ? 'Pemasukan' : 'Pengeluaran'}
              </span>{' '}
              · {effectiveCategory}
            </span>
          </div>

          <input
            ref={descInputRef}
            id="quick-uraian"
            type="text"
            value={description}
            onChange={(e) => {
              const nextVal = e.target.value;
              setDescription(nextVal);
              if (!nextVal.trim()) {
                setManualType(null);
                setManualCategory(null);
              }
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Contoh: Beli makan siang, Bayar listrik, Terima gaji, Penjualan..."
            className="w-full h-11 px-3.5 text-sm bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700 transition-colors"
          />
        </div>

        {/* Baris 2 (Di bawah Uraian): Bar Manual Pemasukan/Pengeluaran, Kategori, Nominal, Sumber Dana & Tanggal */}
        <div className="pt-3 border-t border-[#E6EFE8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* Jenis: Pengeluaran / Pemasukan */}
          <div className="lg:col-span-3">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Jenis Transaksi
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAF2EC] rounded-lg h-10">
              <button
                type="button"
                onClick={() => {
                  setManualType('expense');
                  setManualCategory(null);
                }}
                className={`inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveType === 'expense'
                    ? 'bg-white text-red-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                <span>Pengeluaran</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManualType('income');
                  setManualCategory(null);
                }}
                className={`inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  effectiveType === 'income'
                    ? 'bg-white text-green-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Pemasukan</span>
              </button>
            </div>
          </div>

          {/* Nominal (dengan titik counting otomatis) */}
          <div className="lg:col-span-3">
            <label
              htmlFor="quick-nominal"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Nominal
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 select-none"
              >
                Rp
              </span>
              <input
                id="quick-nominal"
                type="text"
                inputMode="numeric"
                value={nominalRaw}
                onKeyDown={(e) => {
                  if (e.key !== 'Backspace') return;
                  const input = e.currentTarget;
                  const start = input.selectionStart ?? 0;
                  const end = input.selectionEnd ?? 0;
                  if (start === end && start > 1 && nominalRaw[start - 1] === '.') {
                    e.preventDefault();
                    const before = nominalRaw.slice(0, start - 2);
                    const after = nominalRaw.slice(start);
                    const digitsBefore = before.replace(/[^\d]/g, '').length;
                    const formatted = formatCountingDigits(before + after);
                    setNominalRaw(formatted);
                    requestAnimationFrame(() => {
                      let pos = 0;
                      let seenDigits = 0;
                      while (pos < formatted.length && seenDigits < digitsBefore) {
                        if (/\d/.test(formatted[pos])) seenDigits += 1;
                        pos += 1;
                      }
                      input.setSelectionRange(pos, pos);
                    });
                  }
                }}
                onChange={(e) => {
                  const input = e.target;
                  const rawValue = input.value;
                  const selStart = input.selectionStart ?? rawValue.length;
                  const digitsBefore = rawValue
                    .slice(0, selStart)
                    .replace(/[^\d]/g, '').length;

                  const formatted = formatCountingDigits(rawValue);
                  setNominalRaw(formatted);
                  if (errorMsg) setErrorMsg(null);

                  requestAnimationFrame(() => {
                    let pos = 0;
                    let seenDigits = 0;
                    while (pos < formatted.length && seenDigits < digitsBefore) {
                      if (/\d/.test(formatted[pos])) seenDigits += 1;
                      pos += 1;
                    }
                    input.setSelectionRange(pos, pos);
                  });
                }}
                placeholder="25.000"
                className="w-full h-10 pl-9 pr-3 text-sm font-mono tabular-nums bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-700/20 focus:border-green-700 transition-colors"
              />
            </div>
          </div>

          {/* Sumber Dana: Cash atau Bank */}
          <div className="lg:col-span-2">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Sumber Dana
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EAF2EC] rounded-lg h-10">
              <button
                type="button"
                onClick={() => setFundingType('cash')}
                className={`inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fundingType === 'cash'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Banknote className="w-3.5 h-3.5 shrink-0" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setFundingType('bank')}
                className={`inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fundingType === 'bank'
                    ? 'bg-white text-green-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>Bank</span>
              </button>
            </div>
          </div>

          {/* Kategori */}
          <div className="lg:col-span-2">
            <label
              htmlFor="quick-category"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Kategori
            </label>
            <select
              id="quick-category"
              value={effectiveCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="w-full h-10 px-2.5 text-xs bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:border-green-700 cursor-pointer"
            >
              {categoryOptions.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tombol Catat */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Menyimpan...' : 'Catat'}</span>
            </button>
          </div>
        </div>

        {/* Sub-bar pilihan rekening bank & tanggal */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            {fundingType === 'bank' && (
              <label className="inline-flex items-center gap-2">
                <span className="text-slate-500">Rekening Bank:</span>
                <select
                  aria-label="Pilih rekening bank"
                  value={activeBankId}
                  onChange={(e) => setBankId(e.target.value)}
                  className="h-8 px-2.5 text-xs font-medium bg-[#F4F8F5] border border-[#D8E5DB] rounded-md text-green-800 focus:outline-none focus:border-green-700 cursor-pointer"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} ({b.accountMask})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="inline-flex items-center gap-2">
              <span className="text-slate-500">Tanggal:</span>
              <input
                aria-label="Tanggal transaksi"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-8 px-2 text-xs font-mono bg-[#F4F8F5] border border-[#D8E5DB] rounded-md text-slate-700 focus:outline-none focus:border-green-700 cursor-pointer"
              />
            </label>
          </div>

          {parsed.amount > 0 && (
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {effectiveType === 'income' ? '+' : '-'}
              {formatRupiah(parsed.amount)}
            </span>
          )}
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-red-600 font-medium">
            {errorMsg}
          </p>
        )}
      </form>
    </section>
  );
}
