export type TransactionType = 'income' | 'expense';

export type TransactionSource = 'manual' | 'bank_sync' | 'auto_daily' | 'import_csv';

export type FundingType = 'cash' | 'bank';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  fundingType?: FundingType;
  bankId: string;
  bankName: string;
  source: TransactionSource;
  createdAt: string;
}

export interface BankAccount {
  id: string;
  bankCode: string;
  bankName: string;
  accountMask: string;
  holderName: string;
  balance: number;
  autoSyncDaily: boolean;
  lastSyncAt: string;
  accentColor: string;
}

export interface AutoRule {
  id: string;
  title: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: 'daily' | 'monthly';
  dayOfMonth?: number;
  bankId: string;
  active: boolean;
  lastExecutedDate?: string;
}

export interface MonthlyBudget {
  monthlyLimit: number;
  categoryLimits: Record<string, number>;
}

export interface LedgerState {
  transactions: Transaction[];
  banks: BankAccount[];
  cashBalance: number;
  rules: AutoRule[];
  budgets: MonthlyBudget;
  lastAutoSyncDate: string;
  lastGlobalSyncAt: string;
}

export interface BankCatalogItem {
  code: string;
  name: string;
  accentColor: string;
  kind: 'Bank' | 'Dompet Digital';
}

export const BANK_CATALOG: BankCatalogItem[] = [
  { code: 'BCA', name: 'Bank Central Asia (BCA)', accentColor: '#0060AF', kind: 'Bank' },
  { code: 'MANDIRI', name: 'Bank Mandiri', accentColor: '#003D79', kind: 'Bank' },
  { code: 'BRI', name: 'Bank Rakyat Indonesia (BRI)', accentColor: '#00529C', kind: 'Bank' },
  { code: 'BNI', name: 'Bank Negara Indonesia (BNI)', accentColor: '#F15A22', kind: 'Bank' },
  { code: 'BSI', name: 'Bank Syariah Indonesia (BSI)', accentColor: '#00A39D', kind: 'Bank' },
  { code: 'JAGO', name: 'Bank Jago', accentColor: '#D97706', kind: 'Bank' },
  { code: 'GOPAY', name: 'GoPay', accentColor: '#00AA13', kind: 'Dompet Digital' },
  { code: 'SHOPEEPAY', name: 'ShopeePay', accentColor: '#EE4D2D', kind: 'Dompet Digital' },
  { code: 'OVO', name: 'OVO', accentColor: '#4C3494', kind: 'Dompet Digital' },
  { code: 'DANA', name: 'DANA', accentColor: '#118EEA', kind: 'Dompet Digital' },
];

export const EXPENSE_CATEGORIES: Array<{ name: string; color: string }> = [
  { name: 'Makanan & Minuman', color: '#0D9488' },
  { name: 'Belanja Harian', color: '#D97706' },
  { name: 'Transportasi', color: '#2563EB' },
  { name: 'Tagihan & Utilitas', color: '#DC2626' },
  { name: 'Kesehatan', color: '#059669' },
  { name: 'Pendidikan', color: '#4F46E5' },
  { name: 'Gaya Hidup', color: '#DB2777' },
  { name: 'Tabungan & Investasi', color: '#0F766E' },
  { name: 'Lainnya', color: '#64748B' },
];

export const INCOME_CATEGORIES: Array<{ name: string; color: string }> = [
  { name: 'Gaji & Pendapatan', color: '#16A34A' },
  { name: 'Usaha & Sampingan', color: '#0D9488' },
  { name: 'Transfer & Hadiah', color: '#0284C7' },
  { name: 'Cashback & Bunga', color: '#65A30D' },
];

export function getCategoryColor(category: string, type: TransactionType): string {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const found = list.find((item) => item.name === category);
  if (found) return found.color;
  return type === 'income' ? '#16A34A' : '#64748B';
}

export function formatRupiah(amount: number, showSign = false): string {
  const absVal = Math.round(Math.abs(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(absVal);
  if (!showSign) {
    return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
  }
  return amount >= 0 ? `+Rp ${formatted}` : `-Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const prefix = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${prefix}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.0', '')} M`;
  }
  if (abs >= 1_000_000) {
    return `${prefix}Rp ${(abs / 1_000_000).toFixed(1).replace('.0', '')} jt`;
  }
  if (abs >= 1_000) {
    return `${prefix}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return `${prefix}Rp ${abs}`;
}

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const INDONESIAN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatIndonesianDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = INDONESIAN_MONTHS_SHORT[monthIdx] ?? parts[1];
  return `${day} ${monthName} ${year}`;
}

export function getJakartaDateString(offsetDays = 0): string {
  const now = new Date();
  const jakartaMs = now.getTime() + 7 * 60 * 60 * 1000 + offsetDays * 86_400_000;
  const d = new Date(jakartaMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getJakartaTimeString(): string {
  const now = new Date();
  const jakartaMs = now.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(jakartaMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseNominalInput(raw: string): number {
  const clean = raw.trim().toLowerCase();
  if (!clean) return 0;

  let multiplier = 1;
  let numericText = clean;
  if (/(rb|ribu|k)$/.test(clean)) {
    multiplier = 1000;
    numericText = clean.replace(/(rb|ribu|k)$/, '').trim();
  } else if (/(jt|juta|m)$/.test(clean)) {
    multiplier = 1_000_000;
    numericText = clean.replace(/(jt|juta|m)$/, '').trim();
  }

  // Strip currency prefix & Indonesian thousand separators
  numericText = numericText.replace(/rp/gi, '').replace(/\s+/g, '');
  if (multiplier > 1) {
    numericText = numericText.replace(',', '.');
    const parsed = Number(numericText);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * multiplier) : 0;
  }

  const digits = numericText.replace(/[^\d]/g, '');
  const val = Number(digits);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function formatCountingDigits(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function classifyDescription(description: string): {
  type: TransactionType;
  category: string;
} {
  const text = description.toLowerCase().trim();
  if (!text) {
    return { type: 'expense', category: 'Lainnya' };
  }

  const hasExplicitOutflowVerb =
    /\b(beli|bayar|belanja|pembelian|pembayaran|pengeluaran|keluar|kirim|transfer ke|cicil|angsuran|topup|top up|isi saldo|ongkir|sedekah|infaq|zakat|donasi)\b/i.test(
      text
    ) && !/\b(terima|masuk|dapat|dikasih|cair|pencairan|refund|cashback|kembalian)\b/i.test(text);

  const incomeRules: Array<{ keywords: string[]; category: string }> = [
    {
      keywords: [
        'gaji',
        'gajian',
        'salary',
        'honor',
        'tunjangan',
        'sertifikasi',
        'tamsil',
        'thr',
        'bonus',
        'upah',
        'insentif',
        'pendapatan',
        'penghasilan',
        'pencairan',
        'cair',
      ],
      category: 'Gaji & Pendapatan',
    },
    {
      keywords: [
        'omzet',
        'omset',
        'penjualan',
        'jualan',
        'jual ',
        'terjual',
        'usaha',
        'klien',
        'invoice',
        'bayaran proyek',
        'bayaran ',
        'fee ',
        'komisi',
        'freelance',
        'laba',
        'untung',
        'profit',
        'pelunasan',
        'hasil ',
      ],
      category: 'Usaha & Sampingan',
    },
    {
      keywords: [
        'transfer masuk',
        'transfer dari',
        'terima transfer',
        'terima uang',
        'terima ',
        'uang masuk',
        'saldo masuk',
        'pemasukan',
        'masuk dari',
        'dapat uang',
        'dapat hadiah',
        'terima hadiah',
        'hadiah masuk',
        'dikasih',
        'uang saku',
        'kiriman',
        'hibah',
        'setoran',
        'refund',
        'kembalian',
      ],
      category: 'Transfer & Hadiah',
    },
    {
      keywords: ['cashback', 'bunga bank', 'bagi hasil', 'dividen', 'kupon'],
      category: 'Cashback & Bunga',
    },
  ];

  if (!hasExplicitOutflowVerb) {
    for (const rule of incomeRules) {
      if (rule.keywords.some((kw) => text.includes(kw))) {
        return { type: 'income', category: rule.category };
      }
    }
  }

  const expenseRules: Array<{ keywords: string[]; category: string }> = [
    {
      keywords: [
        'makan',
        'sarapan',
        'makan siang',
        'makan malam',
        'nasi',
        'kopi',
        'teh',
        'minum',
        'bakso',
        'soto',
        'mie',
        'ayam',
        'warteg',
        'kafe',
        'cafe',
        'resto',
        'gofood',
        'grabfood',
        'shopeefood',
        'jajan',
        'snack',
        'roti',
        'kue',
        'warung',
        'catering',
      ],
      category: 'Makanan & Minuman',
    },
    {
      keywords: [
        'alfamart',
        'indomaret',
        'superindo',
        'hypermart',
        'pasar',
        'sayur',
        'buah',
        'beras',
        'minyak',
        'telur',
        'galon',
        'gas lpg',
        'sabun',
        'deterjen',
        'sembako',
        'belanja harian',
        'kebutuhan rumah',
      ],
      category: 'Belanja Harian',
    },
    {
      keywords: [
        'bensin',
        'pertalite',
        'pertamax',
        'bbm',
        'spbu',
        'shell',
        'gojek',
        'goride',
        'gocar',
        'grab',
        'maxim',
        'ojol',
        'parkir',
        'tol',
        'etoll',
        'kereta',
        'krl',
        'mrt',
        'transjakarta',
        'tiket',
        'servis motor',
        'servis mobil',
        'cuci motor',
      ],
      category: 'Transportasi',
    },
    {
      keywords: [
        'listrik',
        'pln',
        'token',
        'air',
        'pdam',
        'wifi',
        'internet',
        'indihome',
        'biznet',
        'pulsa',
        'paket data',
        'kuota',
        'telkomsel',
        'xl',
        'indosat',
        'sewa',
        'kos',
        'kontrakan',
        'iuran',
        'ipl',
        'pajak',
        'tagihan',
        'cicilan',
        'angsuran',
      ],
      category: 'Tagihan & Utilitas',
    },
    {
      keywords: [
        'obat',
        'apotek',
        'kimia farma',
        'k24',
        'halodoc',
        'dokter',
        'klinik',
        'rumah sakit',
        'rs ',
        'bpjs',
        'vitamin',
        'gigi',
        'lab',
      ],
      category: 'Kesehatan',
    },
    {
      keywords: [
        'buku',
        'kursus',
        'kelas',
        'pelatihan',
        'seminar',
        'spp',
        'sekolah',
        'kuliah',
        'les',
        'alat tulis',
      ],
      category: 'Pendidikan',
    },
    {
      keywords: [
        'tabung',
        'tabungan',
        'investasi',
        'reksadana',
        'saham',
        'emas',
        'bibit',
        'deposito',
        'sedekah',
        'infaq',
        'zakat',
      ],
      category: 'Tabungan & Investasi',
    },
    {
      keywords: [
        'bioskop',
        'xxi',
        'netflix',
        'spotify',
        'skincare',
        'kosmetik',
        'baju',
        'sepatu',
        'tas',
        'salon',
        'potong rambut',
        'shopee',
        'tokopedia',
        'lazada',
        'liburan',
        'hotel',
        'kado',
      ],
      category: 'Gaya Hidup',
    },
  ];

  for (const rule of expenseRules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return { type: 'expense', category: rule.category };
    }
  }

  return { type: 'expense', category: 'Lainnya' };
}

export function extractInlineDescriptionAndNominal(
  descriptionInput: string,
  nominalInput: string
): { description: string; amount: number } {
  const directNominal = parseNominalInput(nominalInput);
  if (directNominal > 0) {
    return { description: descriptionInput.trim(), amount: directNominal };
  }

  // Fallback: if user wrote nominal at the end of description like "Beli kopi 25000" or "Nasi uduk 18rb"
  const match = descriptionInput.trim().match(/^(.*?)\s+(?:rp\.?\s*)?([\d.,]+\s*(?:rb|ribu|k|jt|juta)?)$/i);
  if (match) {
    const candidateDesc = match[1].trim();
    const candidateAmt = parseNominalInput(match[2]);
    if (candidateDesc.length >= 2 && candidateAmt >= 100) {
      return { description: candidateDesc, amount: candidateAmt };
    }
  }

  return { description: descriptionInput.trim(), amount: 0 };
}

export interface ParsedMutationRow {
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
}

export function parseBankStatementText(rawText: string): ParsedMutationRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const today = getJakartaDateString();
  const currentYear = Number(today.slice(0, 4));
  const results: ParsedMutationRow[] = [];

  for (const line of lines) {
    // Skip obvious CSV headers
    if (/^(tanggal|date|tgl|uraian|keterangan|deskripsi)/i.test(line)) {
      continue;
    }

    let dateStr = today;
    let workingLine = line;

    // Match YYYY-MM-DD
    const isoMatch = workingLine.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
    if (isoMatch) {
      dateStr = `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
      workingLine = workingLine.replace(isoMatch[0], ' ');
    } else {
      // Match DD/MM/YYYY or DD/MM
      const dmyMatch = workingLine.match(/\b(\d{1,2})[-/](\d{1,2})(?:[-/](20\d{2}|\d{2}))?\b/);
      if (dmyMatch) {
        const d = dmyMatch[1].padStart(2, '0');
        const m = dmyMatch[2].padStart(2, '0');
        const yRaw = dmyMatch[3];
        const y = yRaw ? (yRaw.length === 2 ? `20${yRaw}` : yRaw) : String(currentYear);
        dateStr = `${y}-${m}-${d}`;
        workingLine = workingLine.replace(dmyMatch[0], ' ');
      }
    }

    // Check explicit DB/CR or +/- indicator
    let explicitType: TransactionType | null = null;
    if (/\b(CR|KREDIT|CREDIT|MASUK|IN)\b/i.test(workingLine)) {
      explicitType = 'income';
      workingLine = workingLine.replace(/\b(CR|KREDIT|CREDIT|MASUK|IN)\b/gi, ' ');
    } else if (/\b(DB|DEBIT|KELUAR|OUT)\b/i.test(workingLine)) {
      explicitType = 'expense';
      workingLine = workingLine.replace(/\b(DB|DEBIT|KELUAR|OUT)\b/gi, ' ');
    }

    // Split by CSV delimiters if present
    const cells = workingLine
      .split(/[,;\t|]+/)
      .map((c) => c.trim())
      .filter(Boolean);

    let amount = 0;
    let description = '';

    if (cells.length >= 2) {
      const descParts: string[] = [];
      for (const cell of cells) {
        const maybeAmt = parseNominalInput(cell);
        if (maybeAmt >= 100 && /^[-+]?\s*(?:rp\.?\s*)?[\d.,]+(?:\s*(?:rb|ribu|k|jt|juta))?$/i.test(cell)) {
          if (cell.trim().startsWith('+')) explicitType = 'income';
          if (cell.trim().startsWith('-')) explicitType = 'expense';
          amount = maybeAmt;
        } else {
          descParts.push(cell);
        }
      }
      description = descParts.join(' ').trim();
    } else {
      const amtMatch = workingLine.match(/([-+]?\s*(?:rp\.?\s*)?[\d.,]{3,}(?:[.,]\d{2})?)\s*$/i);
      if (amtMatch) {
        const rawAmt = amtMatch[1];
        if (rawAmt.trim().startsWith('+')) explicitType = 'income';
        if (rawAmt.trim().startsWith('-')) explicitType = 'expense';
        // Handle trailing .00
        const cleanedAmt = rawAmt.replace(/[.,]00$/, '');
        amount = parseNominalInput(cleanedAmt);
        description = workingLine.slice(0, amtMatch.index).trim();
      }
    }

    description = description.replace(/^[,;\-\s]+|[,;\-\s]+$/g, '').replace(/\s+/g, ' ');
    if (description && amount >= 100) {
      const auto = classifyDescription(description);
      const finalType = explicitType ?? auto.type;
      const finalCategory =
        finalType === auto.type
          ? auto.category
          : finalType === 'income'
            ? 'Transfer & Hadiah'
            : 'Lainnya';

      results.push({
        date: dateStr,
        description,
        amount,
        type: finalType,
        category: finalCategory,
      });
    }
  }

  return results;
}

export function getSourceLabel(source: TransactionSource): string {
  switch (source) {
    case 'bank_sync':
      return 'Sinkronisasi Bank';
    case 'auto_daily':
      return 'Otomatis Harian';
    case 'import_csv':
      return 'Impor Mutasi';
    default:
      return 'Catat Cepat';
  }
}

export type GroupingMode = 'category' | 'funding' | 'daily';

export interface TransactionGroup {
  key: string;
  label: string;
  sublabel: string;
  type: TransactionType | 'mixed';
  color: string;
  count: number;
  totalAmount: number;
  incomeAmount: number;
  expenseAmount: number;
  percentage: number;
  items: Transaction[];
}

export function groupTransactionsAutomatically(
  transactions: Transaction[],
  mode: GroupingMode
): TransactionGroup[] {
  const map = new Map<
    string,
    {
      label: string;
      sublabel: string;
      type: TransactionType | 'mixed';
      color: string;
      incomeAmount: number;
      expenseAmount: number;
      items: Transaction[];
    }
  >();

  for (const tx of transactions) {
    const isCash = (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) === 'cash';
    let key = '';
    let label = '';
    let sublabel = '';
    let type: TransactionType | 'mixed' = tx.type;
    let color = getCategoryColor(tx.category, tx.type);

    if (mode === 'category') {
      key = `${tx.type}:${tx.category}`;
      label = tx.category;
      sublabel = tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      type = tx.type;
    } else if (mode === 'funding') {
      key = isCash ? 'cash' : `bank:${tx.bankId}`;
      label = isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`;
      sublabel = isCash ? 'Dompet Tunai' : 'Rekening Terhubung';
      type = 'mixed';
      color = isCash ? '#D97706' : '#0F766E';
    } else {
      key = tx.date;
      label = formatIndonesianDate(tx.date);
      sublabel = 'Ringkasan Harian';
      type = 'mixed';
      color = '#0D9488';
    }

    const existing = map.get(key) ?? {
      label,
      sublabel,
      type,
      color,
      incomeAmount: 0,
      expenseAmount: 0,
      items: [],
    };

    if (tx.type === 'income') {
      existing.incomeAmount += tx.amount;
    } else {
      existing.expenseAmount += tx.amount;
    }
    existing.items.push(tx);
    map.set(key, existing);
  }

  const totalExpenseAll = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalIncomeAll = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const groups: TransactionGroup[] = Array.from(map.entries()).map(([key, val]) => {
    const totalAmount =
      val.type === 'income'
        ? val.incomeAmount
        : val.type === 'expense'
          ? val.expenseAmount
          : val.incomeAmount + val.expenseAmount;

    let percentage = 0;
    if (mode === 'category') {
      const denom = val.type === 'income' ? totalIncomeAll : totalExpenseAll;
      percentage = denom > 0 ? (totalAmount / denom) * 100 : 0;
    } else {
      const denom = totalExpenseAll + totalIncomeAll;
      percentage = denom > 0 ? (totalAmount / denom) * 100 : 0;
    }

    return {
      key,
      label: val.label,
      sublabel: val.sublabel,
      type: val.type,
      color: val.color,
      count: val.items.length,
      totalAmount,
      incomeAmount: val.incomeAmount,
      expenseAmount: val.expenseAmount,
      percentage,
      items: val.items,
    };
  });

  if (mode === 'daily') {
    return groups.sort((a, b) => b.key.localeCompare(a.key));
  }

  return groups.sort((a, b) => {
    if (mode === 'category' && a.type !== b.type) {
      return a.type === 'expense' ? -1 : 1;
    }
    return b.totalAmount - a.totalAmount;
  });
}

export interface FinancialAnalysisReport {
  monthLabel: string;
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  savingsRate: number;
  cashBalance: number;
  bankBalance: number;
  totalBalance: number;
  cashExpense: number;
  bankExpense: number;
  cashIncome: number;
  bankIncome: number;
  budgetLimit: number;
  budgetUsagePct: number;
  avgDailyExpense: number;
  prevMonthExpense: number;
  expenseDeltaPct: number | null;
  topExpenseCategory: string;
  topExpenseAmount: number;
  topExpenseShare: number;
  healthStatus: 'Surplus Sehat' | 'Waspada Anggaran' | 'Defisit';
  insights: string[];
  recommendations: string[];
  expenseGroups: TransactionGroup[];
  incomeGroups: TransactionGroup[];
  fundingGroups: TransactionGroup[];
}

export function buildFinancialAnalysis(params: {
  monthLabel: string;
  monthTransactions: Transaction[];
  prevMonthTransactions: Transaction[];
  cashBalance: number;
  bankBalance: number;
  budgetLimit: number;
}): FinancialAnalysisReport {
  const {
    monthLabel,
    monthTransactions,
    prevMonthTransactions,
    cashBalance,
    bankBalance,
    budgetLimit,
  } = params;

  const totalIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;

  let cashExpense = 0;
  let bankExpense = 0;
  let cashIncome = 0;
  let bankIncome = 0;
  const activeExpenseDays = new Set<string>();

  for (const tx of monthTransactions) {
    const isCash = (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) === 'cash';
    if (tx.type === 'expense') {
      activeExpenseDays.add(tx.date);
      if (isCash) cashExpense += tx.amount;
      else bankExpense += tx.amount;
    } else {
      if (isCash) cashIncome += tx.amount;
      else bankIncome += tx.amount;
    }
  }

  const avgDailyExpense =
    activeExpenseDays.size > 0 ? Math.round(totalExpense / activeExpenseDays.size) : 0;
  const budgetUsagePct =
    budgetLimit > 0 ? Math.round((totalExpense / budgetLimit) * 100) : 0;

  const prevMonthExpense = prevMonthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const expenseDeltaPct =
    prevMonthExpense > 0
      ? Math.round(((totalExpense - prevMonthExpense) / prevMonthExpense) * 100)
      : null;

  const categoryGroups = groupTransactionsAutomatically(monthTransactions, 'category');
  const expenseGroups = categoryGroups.filter((g) => g.type === 'expense');
  const incomeGroups = categoryGroups.filter((g) => g.type === 'income');
  const fundingGroups = groupTransactionsAutomatically(monthTransactions, 'funding');

  const topExpense = expenseGroups[0];
  const topExpenseCategory = topExpense?.label ?? '-';
  const topExpenseAmount = topExpense?.totalAmount ?? 0;
  const topExpenseShare = topExpense ? Math.round(topExpense.percentage) : 0;

  let healthStatus: FinancialAnalysisReport['healthStatus'] = 'Surplus Sehat';
  if (netCashflow < 0) {
    healthStatus = 'Defisit';
  } else if (budgetUsagePct >= 85 || savingsRate < 10) {
    healthStatus = 'Waspada Anggaran';
  }

  const insights: string[] = [];
  if (totalIncome > 0) {
    insights.push(
      `Arus kas ${monthLabel} mencatat ${netCashflow >= 0 ? 'surplus' : 'defisit'} sebesar ${formatRupiah(
        Math.abs(netCashflow)
      )} dengan rasio tabungan ${savingsRate}% dari total pemasukan.`
    );
  } else if (totalExpense > 0) {
    insights.push(
      `Total pengeluaran tercatat pada ${monthLabel} sebesar ${formatRupiah(totalExpense)} tanpa pemasukan baru pada periode ini.`
    );
  } else {
    insights.push(`Belum ada transaksi yang tercatat pada periode ${monthLabel}.`);
  }

  if (topExpense) {
    insights.push(
      `Pos pengeluaran terbesar berada pada kategori ${topExpenseCategory} sebesar ${formatRupiah(
        topExpenseAmount
      )} (${topExpenseShare}% dari total pengeluaran).`
    );
  }

  if (totalExpense > 0) {
    const bankShare = Math.round((bankExpense / totalExpense) * 100);
    const cashShare = 100 - bankShare;
    insights.push(
      `Komposisi sumber dana pengeluaran: ${bankShare}% melalui Bank (${formatRupiah(
        bankExpense
      )}) dan ${cashShare}% secara Cash (${formatRupiah(cashExpense)}).`
    );
  }

  if (expenseDeltaPct !== null) {
    insights.push(
      expenseDeltaPct > 0
        ? `Pengeluaran bulan ini meningkat ${expenseDeltaPct}% dibanding bulan sebelumnya (${formatRupiah(
            prevMonthExpense
          )}).`
        : `Pengeluaran bulan ini lebih hemat ${Math.abs(
            expenseDeltaPct
          )}% dibanding bulan sebelumnya (${formatRupiah(prevMonthExpense)}).`
    );
  }

  const recommendations: string[] = [];
  if (healthStatus === 'Defisit') {
    recommendations.push(
      `Tahan pengeluaran non-primer pada pos ${topExpenseCategory} dan tunda belanja gaya hidup agar arus kas kembali positif.`
    );
  } else if (savingsRate >= 20) {
    recommendations.push(
      `Pertahankan disiplin rasio hemat (${savingsRate}%) dan alokasikan sebagian surplus ke rekening tabungan atau investasi.`
    );
  } else {
    recommendations.push(
      `Targetkan rasio simpanan minimal 20% dari pemasukan bulanan dengan membatasi pengeluaran harian rata-rata di bawah ${formatRupiah(
        Math.round(budgetLimit / 30)
      )}.`
    );
  }

  if (budgetLimit > 0 && budgetUsagePct >= 80) {
    recommendations.push(
      `Pemakaian anggaran sudah mencapai ${budgetUsagePct}% (${formatRupiah(
        totalExpense
      )} dari batas ${formatRupiah(budgetLimit)}). Pantau pengeluaran hingga akhir bulan.`
    );
  } else if (budgetLimit > 0) {
    recommendations.push(
      `Ruang anggaran tersisa ${formatRupiah(
        Math.max(0, budgetLimit - totalExpense)
      )} (${Math.max(0, 100 - budgetUsagePct)}%) untuk sisa hari di bulan ${monthLabel}.`
    );
  }

  if (cashBalance < 200000 && bankBalance > 500000) {
    recommendations.push(
      `Saldo Cash (Tunai) tersisa ${formatRupiah(
        cashBalance
      )}; pertimbangkan penarikan tunai secukupnya untuk kebutuhan harian.`
    );
  }

  return {
    monthLabel,
    totalIncome,
    totalExpense,
    netCashflow,
    savingsRate,
    cashBalance,
    bankBalance,
    totalBalance: cashBalance + bankBalance,
    cashExpense,
    bankExpense,
    cashIncome,
    bankIncome,
    budgetLimit,
    budgetUsagePct,
    avgDailyExpense,
    prevMonthExpense,
    expenseDeltaPct,
    topExpenseCategory,
    topExpenseAmount,
    topExpenseShare,
    healthStatus,
    insights,
    recommendations,
    expenseGroups,
    incomeGroups,
    fundingGroups,
  };
}

