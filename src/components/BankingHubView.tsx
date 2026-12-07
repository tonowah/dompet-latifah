import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Check,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  BANK_CATALOG,
  formatCountingDigits,
  formatIndonesianDate,
  formatRupiah,
  parseBankStatementText,
  parseNominalInput,
  type AutoRule,
  type BankAccount,
  type TransactionType,
} from '../lib/finance';

interface BankingHubViewProps {
  banks: BankAccount[];
  rules: AutoRule[];
  onSyncBank: (bankId?: string) => Promise<number>;
  onToggleBankAutoSync: (bankId: string, autoSyncDaily: boolean) => Promise<void>;
  onConnectBank: (payload: {
    bankCode: string;
    accountMask: string;
    balance: number;
    autoSyncDaily: boolean;
  }) => Promise<void>;
  onRemoveBank: (bankId: string) => Promise<void>;
  onImportStatement: (rawText: string, bankId: string) => Promise<{
    importedCount: number;
    skippedCount: number;
  }>;
  onCreateRule: (payload: {
    title: string;
    description: string;
    amount: number;
    type: TransactionType;
    frequency: 'daily' | 'monthly';
    dayOfMonth?: number;
    bankId: string;
  }) => Promise<void>;
  onToggleRule: (ruleId: string, active: boolean) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}

const SAMPLE_MUTASI = `07/12/2026,QRIS KANTIN SEHAT,24000,DB
07/12/2026,TRANSFER MASUK PEMBAYARAN KLIEN,450000,CR
06/12/2026,ALFAMART BELANJA HARIAN,78500,DB
06/12/2026,TOPUP E-TOLL MANDIRI,100000,DB`;

export function BankingHubView({
  banks,
  rules,
  onSyncBank,
  onToggleBankAutoSync,
  onConnectBank,
  onRemoveBank,
  onImportStatement,
  onCreateRule,
  onToggleRule,
  onDeleteRule,
}: BankingHubViewProps) {
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Connect bank modal/panel
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [bankCode, setBankCode] = useState('MANDIRI');
  const [accountMask, setAccountMask] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [connecting, setConnecting] = useState(false);

  // CSV / Statement importer
  const [rawMutationText, setRawMutationText] = useState('');
  const [importBankId, setImportBankId] = useState(banks[0]?.id ?? '');
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Auto daily/monthly rules
  const [ruleDesc, setRuleDesc] = useState('');
  const [ruleNominal, setRuleNominal] = useState('');
  const [ruleType, setRuleType] = useState<TransactionType>('expense');
  const [ruleFreq, setRuleFreq] = useState<'daily' | 'monthly'>('daily');
  const [ruleDay, setRuleDay] = useState('1');
  const [ruleBankId, setRuleBankId] = useState(banks[0]?.id ?? '');
  const [creatingRule, setCreatingRule] = useState(false);

  const parsedPreview = useMemo(
    () => parseBankStatementText(rawMutationText),
    [rawMutationText]
  );

  async function handleSync(id?: string) {
    setSyncingId(id ?? 'all');
    setSyncNotice(null);
    try {
      const added = await onSyncBank(id);
      setSyncNotice(
        added > 0
          ? `Sinkronisasi selesai: ${added} mutasi baru tercatat otomatis.`
          : 'Rekening sudah mutakhir. Tidak ada mutasi baru yang tertunda.'
      );
      setTimeout(() => setSyncNotice(null), 4000);
    } finally {
      setSyncingId(null);
    }
  }

  async function handleConnectSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConnecting(true);
    try {
      await onConnectBank({
        bankCode,
        accountMask: accountMask.trim() || `**** ${Math.floor(1000 + Math.random() * 9000)}`,
        balance: parseNominalInput(initialBalance),
        autoSyncDaily: true,
      });
      setShowConnectForm(false);
      setAccountMask('');
      setInitialBalance('');
    } finally {
      setConnecting(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawMutationText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  async function handleImportSubmit() {
    if (!rawMutationText.trim()) return;
    setImporting(true);
    setImportFeedback(null);
    try {
      const targetBank = importBankId || banks[0]?.id || '';
      const res = await onImportStatement(rawMutationText, targetBank);
      setImportFeedback(
        `Berhasil mengimpor ${res.importedCount} transaksi${
          res.skippedCount > 0 ? ` (${res.skippedCount} duplikat dilewati)` : ''
        }.`
      );
      setRawMutationText('');
    } catch (err) {
      setImportFeedback(err instanceof Error ? err.message : 'Gagal mengimpor mutasi.');
    } finally {
      setImporting(false);
    }
  }

  async function handleCreateRule(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseNominalInput(ruleNominal);
    if (!ruleDesc.trim() || amount <= 0) return;
    setCreatingRule(true);
    try {
      await onCreateRule({
        title: ruleDesc.trim(),
        description: ruleDesc.trim(),
        amount,
        type: ruleType,
        frequency: ruleFreq,
        dayOfMonth: ruleFreq === 'monthly' ? Number(ruleDay) || 1 : undefined,
        bankId: ruleBankId || banks[0]?.id || '',
      });
      setRuleDesc('');
      setRuleNominal('');
    } finally {
      setCreatingRule(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Connected Bank Accounts */}
      <section className="bg-white border border-[#D8E5DB] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Rekening Bank & Dompet Digital Terhubung
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mutasi rekening disinkronkan secara otomatis setiap hari untuk mencatat pemasukan dan pengeluaran.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSync(undefined)}
              disabled={syncingId !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingId === 'all' ? 'animate-spin' : ''}`} />
              <span>{syncingId === 'all' ? 'Menyinkronkan...' : 'Sinkronkan Semua'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowConnectForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-[#EAF2EC] hover:bg-[#DCE7DF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Hubungkan Rekening</span>
            </button>
          </div>
        </div>

        {syncNotice && (
          <div className="mb-4 px-3.5 py-2.5 bg-green-50 border border-green-200 rounded-lg text-xs text-green-900 flex items-center gap-2">
            <Check className="w-4 h-4 text-green-700 shrink-0" />
            <span>{syncNotice}</span>
          </div>
        )}

        {showConnectForm && (
          <form
            onSubmit={handleConnectSubmit}
            className="mb-5 p-4 bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pilih Bank / E-Wallet
              </label>
              <select
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
              >
                {BANK_CATALOG.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Rekening (4 digit)
              </label>
              <input
                type="text"
                value={accountMask}
                onChange={(e) => setAccountMask(e.target.value)}
                placeholder="cth: **** 5192"
                className="w-full h-9 px-3 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Saldo Saat Ini (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={initialBalance}
                onChange={(e) => setInitialBalance(formatCountingDigits(e.target.value))}
                placeholder="cth: 3.500.000"
                className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={connecting}
                className="flex-1 h-9 px-3 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {connecting ? 'Menyambungkan...' : 'Simpan Koneksi'}
              </button>
              <button
                type="button"
                onClick={() => setShowConnectForm(false)}
                className="h-9 px-3 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {banks.map((bank) => (
            <div
              key={bank.id}
              className="py-3.5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                  style={{ backgroundColor: bank.accentColor }}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {bank.bankName}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="font-mono">{bank.accountMask}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Sinkronisasi terakhir:{' '}
                      {new Date(bank.lastSyncAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Saldo Terpantau</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                    {formatRupiah(bank.balance)}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bank.autoSyncDaily}
                    onChange={(e) => onToggleBankAutoSync(bank.id, e.target.checked)}
                    className="w-4 h-4 accent-green-700 rounded cursor-pointer"
                  />
                  <span>Auto-sync harian</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSync(bank.id)}
                    disabled={syncingId !== null}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#EAF2EC] hover:bg-[#DCE7DF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {syncingId === bank.id ? 'Sinkron...' : 'Tarik Mutasi'}
                  </button>
                  {banks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveBank(bank.id)}
                      title="Putuskan koneksi rekening"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CSV / Text Bank Statement Import */}
        <section className="bg-white border border-[#D8E5DB] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-green-700" />
                <h2 className="text-base font-semibold text-slate-900">
                  Impor Mutasi Bank (CSV / Teks)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRawMutationText(SAMPLE_MUTASI)}
                className="text-xs font-medium text-green-700 hover:text-green-800 cursor-pointer whitespace-nowrap"
              >
                Isi contoh mutasi
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Tempel teks mutasi e-banking (BCA, Mandiri, BRI, BSI) atau unggah file CSV. Kategori dan jenis debit/kredit dideteksi otomatis.
            </p>

            <div className="flex flex-wrap items-center gap-2 mb-3">
              <select
                aria-label="Rekening tujuan impor"
                value={importBankId || banks[0]?.id || ''}
                onChange={(e) => setImportBankId(e.target.value)}
                className="h-9 px-2.5 text-xs bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-800"
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bankName}
                  </option>
                ))}
              </select>

              <label className="h-9 px-3 inline-flex items-center text-xs font-medium text-slate-700 bg-[#EAF2EC] hover:bg-[#DCE7DF] rounded-lg cursor-pointer transition-colors">
                <span>Pilih File CSV</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={rawMutationText}
              onChange={(e) => setRawMutationText(e.target.value)}
              placeholder="Contoh format:&#10;07/12/2026,QRIS KOPI KENANGAN,28000,DB&#10;07/12/2026,TRANSFER MASUK KLIEN,500000,CR"
              className="w-full p-3 text-xs font-mono bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-green-700"
            />

            {parsedPreview.length > 0 && (
              <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-700">
                  Pratinjau: {parsedPreview.length} baris mutasi siap dicatat
                </div>
                <div className="max-h-36 overflow-y-auto divide-y divide-slate-100">
                  {parsedPreview.map((row, i) => (
                    <div
                      key={`${row.date}-${i}`}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 truncate">
                          {row.description}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatIndonesianDate(row.date)} · {row.category}
                        </div>
                      </div>
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          row.type === 'income' ? 'text-green-700' : 'text-red-600'
                        }`}
                      >
                        {formatRupiah(row.type === 'income' ? row.amount : -row.amount, true)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">{importFeedback ?? ''}</div>
            <button
              type="button"
              onClick={handleImportSubmit}
              disabled={importing || parsedPreview.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {importing ? 'Mengimpor...' : `Impor ${parsedPreview.length || ''} Mutasi`}
            </button>
          </div>
        </section>

        {/* Automatic Daily & Monthly Rules */}
        <section className="bg-white border border-[#D8E5DB] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <CalendarClock className="w-4 h-4 text-green-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Pencatatan Otomatis Harian & Bulanan
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Atur transaksi rutin seperti tabungan harian, uang makan, gaji bulanan, atau tagihan listrik agar tercatat otomatis tanpa input ulang.
            </p>

            <form
              onSubmit={handleCreateRule}
              className="p-3.5 bg-[#F4F8F5] border border-[#D8E5DB] rounded-lg space-y-2.5 mb-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={ruleDesc}
                  onChange={(e) => setRuleDesc(e.target.value)}
                  placeholder="Uraian rutin (cth: Tabungan Harian)"
                  className="h-9 px-3 text-xs bg-white border border-[#D8E5DB] rounded-lg text-slate-900 focus:outline-none focus:border-green-700"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={ruleNominal}
                  onChange={(e) => setRuleNominal(formatCountingDigits(e.target.value))}
                  placeholder="Nominal Rp (cth: 50.000)"
                  className="h-9 px-3 text-xs font-mono tabular-nums bg-white border border-[#D8E5DB] rounded-lg text-slate-900 focus:outline-none focus:border-green-700"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Jenis aturan otomatis"
                  value={ruleType}
                  onChange={(e) => setRuleType(e.target.value as TransactionType)}
                  className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </select>

                <select
                  aria-label="Frekuensi"
                  value={ruleFreq}
                  onChange={(e) => setRuleFreq(e.target.value as 'daily' | 'monthly')}
                  className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="daily">Setiap Hari</option>
                  <option value="monthly">Setiap Bulan</option>
                </select>

                {ruleFreq === 'monthly' && (
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={ruleDay}
                    onChange={(e) => setRuleDay(e.target.value)}
                    aria-label="Tanggal setiap bulan"
                    className="w-16 h-9 px-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                )}

                <select
                  aria-label="Rekening aturan"
                  value={ruleBankId || banks[0]?.id || ''}
                  onChange={(e) => setRuleBankId(e.target.value)}
                  className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 flex-1 min-w-[120px]"
                >
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={creatingRule}
                  className="h-9 px-3.5 text-xs font-semibold text-white bg-green-700 hover:bg-green-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tambah Jadwal
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {rules.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada jadwal pencatatan otomatis.
                </p>
              ) : (
                rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">
                        {rule.description}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {rule.frequency === 'daily'
                          ? 'Otomatis setiap hari'
                          : `Otomatis setiap tanggal ${rule.dayOfMonth ?? 1}`}
                        {' · '}
                        {rule.category}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          rule.type === 'income' ? 'text-green-700' : 'text-red-600'
                        }`}
                      >
                        {formatRupiah(
                          rule.type === 'income' ? rule.amount : -rule.amount,
                          true
                        )}
                      </span>
                      <input
                        type="checkbox"
                        checked={rule.active}
                        onChange={(e) => onToggleRule(rule.id, e.target.checked)}
                        aria-label={`Aktifkan aturan ${rule.description}`}
                        className="w-4 h-4 accent-green-700 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => onDeleteRule(rule.id)}
                        title="Hapus jadwal"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
