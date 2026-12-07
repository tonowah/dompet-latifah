import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import {
  BANK_CATALOG,
  classifyDescription,
  getJakartaDateString,
  getJakartaTimeString,
  parseBankStatementText,
  type AutoRule,
  type BankAccount,
  type FundingType,
  type LedgerState,
  type Transaction,
  type TransactionType,
} from './src/lib/finance.ts';

dotenv.config();

const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'dompet-latifah.json');

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function getMonthDate(monthsAgo: number, day: number): string {
  const today = getJakartaDateString();
  const [yStr, mStr] = today.split('-');
  const baseDate = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 - monthsAgo, 1));
  const year = baseDate.getUTCFullYear();
  const month = baseDate.getUTCMonth() + 1;
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

function buildInitialState(): LedgerState {
  const today = getJakartaDateString();
  const yesterday = getJakartaDateString(-1);
  const twoDaysAgo = getJakartaDateString(-2);
  const threeDaysAgo = getJakartaDateString(-3);
  const currentDay = Number(today.slice(8, 10));

  const banks: BankAccount[] = [
    {
      id: 'bank_bca_main',
      bankCode: 'BCA',
      bankName: 'Bank Central Asia (BCA)',
      accountMask: '**** 4821',
      holderName: 'Latifah',
      balance: 14850000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#0060AF',
    },
    {
      id: 'bank_gopay_daily',
      bankCode: 'GOPAY',
      bankName: 'GoPay',
      accountMask: '0812-****-9104',
      holderName: 'Latifah',
      balance: 1125000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#00AA13',
    },
    {
      id: 'bank_bsi_savings',
      bankCode: 'BSI',
      bankName: 'Bank Syariah Indonesia (BSI)',
      accountMask: '**** 7730',
      holderName: 'Latifah',
      balance: 8400000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#00A39D',
    },
    {
      id: 'bank_bni_main',
      bankCode: 'BNI',
      bankName: 'Bank Negara Indonesia (BNI)',
      accountMask: '**** 3318',
      holderName: 'Latifah',
      balance: 3250000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#F15A22',
    },
    {
      id: 'bank_bri_main',
      bankCode: 'BRI',
      bankName: 'Bank Rakyat Indonesia (BRI)',
      accountMask: '**** 6042',
      holderName: 'Latifah',
      balance: 2750000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#00529C',
    },
    {
      id: 'bank_shopeepay_daily',
      bankCode: 'SHOPEEPAY',
      bankName: 'ShopeePay',
      accountMask: '0812-****-9104',
      holderName: 'Latifah',
      balance: 680000,
      autoSyncDaily: true,
      lastSyncAt: new Date().toISOString(),
      accentColor: '#EE4D2D',
    },
  ];

  const seedTransactions: Transaction[] = [
    // Current month entries
    {
      id: createId('tx'),
      date: today,
      time: '08:15',
      description: 'QRIS Kopi Susu Gula Aren & Roti',
      amount: 34000,
      type: 'expense',
      category: 'Makanan & Minuman',
      bankId: 'bank_gopay_daily',
      bankName: 'GoPay',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: today,
      time: '07:00',
      description: 'Tabungan Harian Otomatis ke BSI',
      amount: 50000,
      type: 'expense',
      category: 'Tabungan & Investasi',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'auto_daily',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: yesterday,
      time: '19:20',
      description: 'Belanja Sayur, Beras & Lauk di Superindo',
      amount: 187500,
      type: 'expense',
      category: 'Belanja Harian',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: yesterday,
      time: '12:40',
      description: 'Makan Siang Soto Ayam & Es Teh',
      amount: 38000,
      type: 'expense',
      category: 'Makanan & Minuman',
      fundingType: 'cash',
      bankId: 'cash',
      bankName: 'Cash (Tunai)',
      source: 'manual',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: yesterday,
      time: '08:45',
      description: 'Isi Bensin Pertamax & Parkir',
      amount: 65000,
      type: 'expense',
      category: 'Transportasi',
      bankId: 'bank_gopay_daily',
      bankName: 'GoPay',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: twoDaysAgo,
      time: '16:10',
      description: 'Transfer Masuk Fee Desain Klien',
      amount: 1450000,
      type: 'income',
      category: 'Usaha & Sampingan',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: twoDaysAgo,
      time: '10:05',
      description: 'Token Listrik PLN Prabayar',
      amount: 252500,
      type: 'expense',
      category: 'Tagihan & Utilitas',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: threeDaysAgo,
      time: '14:30',
      description: 'Vitamin & Obat Apotek K24',
      amount: 94000,
      type: 'expense',
      category: 'Kesehatan',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'manual',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: getMonthDate(0, Math.min(currentDay, 2)),
      time: '09:00',
      description: 'Gaji Bulanan Utama',
      amount: 8500000,
      type: 'income',
      category: 'Gaji & Pendapatan',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: getMonthDate(0, Math.min(currentDay, 3)),
      time: '11:15',
      description: 'Tagihan Internet WiFi Biznet',
      amount: 375000,
      type: 'expense',
      category: 'Tagihan & Utilitas',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'auto_daily',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: getMonthDate(0, Math.min(currentDay, 4)),
      time: '17:45',
      description: 'Beli Buku Referensi & Alat Tulis',
      amount: 165000,
      type: 'expense',
      category: 'Pendidikan',
      bankId: 'bank_bca_main',
      bankName: 'Bank Central Asia (BCA)',
      source: 'manual',
      createdAt: new Date().toISOString(),
    },
    {
      id: createId('tx'),
      date: getMonthDate(0, Math.min(currentDay, 5)),
      time: '20:10',
      description: 'Belanja Skincare & Keperluan Pribadi',
      amount: 245000,
      type: 'expense',
      category: 'Gaya Hidup',
      bankId: 'bank_gopay_daily',
      bankName: 'GoPay',
      source: 'bank_sync',
      createdAt: new Date().toISOString(),
    },
  ];

  // Historical 5 months for informative monthly trend charts
  const historySpecs: Array<{
    monthsAgo: number;
    items: Array<{ day: number; desc: string; amount: number; type: TransactionType; cat: string }>;
  }> = [
    {
      monthsAgo: 1,
      items: [
        { day: 1, desc: 'Gaji Bulanan Utama', amount: 8500000, type: 'income', cat: 'Gaji & Pendapatan' },
        { day: 3, desc: 'Tagihan Internet WiFi Biznet', amount: 375000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 5, desc: 'Listrik PLN & Air PDAM', amount: 420000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 8, desc: 'Belanja Sembako Bulanan', amount: 980000, type: 'expense', cat: 'Belanja Harian' },
        { day: 12, desc: 'Makan & Kopi Mingguan', amount: 740000, type: 'expense', cat: 'Makanan & Minuman' },
        { day: 16, desc: 'Transfer Masuk Jasa Konsultasi', amount: 1200000, type: 'income', cat: 'Usaha & Sampingan' },
        { day: 19, desc: 'Transportasi & BBM', amount: 460000, type: 'expense', cat: 'Transportasi' },
        { day: 22, desc: 'Tabungan Reksadana Bulanan', amount: 1500000, type: 'expense', cat: 'Tabungan & Investasi' },
        { day: 25, desc: 'Periksa Gigi & Obat', amount: 310000, type: 'expense', cat: 'Kesehatan' },
        { day: 27, desc: 'Nonton Bioskop & Makan Malam', amount: 285000, type: 'expense', cat: 'Gaya Hidup' },
      ],
    },
    {
      monthsAgo: 2,
      items: [
        { day: 1, desc: 'Gaji Bulanan Utama', amount: 8200000, type: 'income', cat: 'Gaji & Pendapatan' },
        { day: 4, desc: 'Tagihan WiFi & Listrik PLN', amount: 760000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 9, desc: 'Belanja Kebutuhan Rumah', amount: 890000, type: 'expense', cat: 'Belanja Harian' },
        { day: 14, desc: 'Kuliner & Makan Siang', amount: 820000, type: 'expense', cat: 'Makanan & Minuman' },
        { day: 18, desc: 'Bensin, Tol & Ojol', amount: 520000, type: 'expense', cat: 'Transportasi' },
        { day: 20, desc: 'Tabungan Otomatis BSI', amount: 1250000, type: 'expense', cat: 'Tabungan & Investasi' },
        { day: 24, desc: 'Kursus Online Produktivitas', amount: 350000, type: 'expense', cat: 'Pendidikan' },
      ],
    },
    {
      monthsAgo: 3,
      items: [
        { day: 1, desc: 'Gaji Bulanan Utama', amount: 8200000, type: 'income', cat: 'Gaji & Pendapatan' },
        { day: 5, desc: 'Listrik, Air & Internet', amount: 790000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 10, desc: 'Belanja Bulanan Superindo', amount: 1120000, type: 'expense', cat: 'Belanja Harian' },
        { day: 13, desc: 'Bonus Proyek Sampingan', amount: 950000, type: 'income', cat: 'Usaha & Sampingan' },
        { day: 16, desc: 'Konsumsi Harian & Kafe', amount: 910000, type: 'expense', cat: 'Makanan & Minuman' },
        { day: 21, desc: 'Transportasi & Servis Motor', amount: 640000, type: 'expense', cat: 'Transportasi' },
        { day: 26, desc: 'Tabungan Emas Digital', amount: 1100000, type: 'expense', cat: 'Tabungan & Investasi' },
      ],
    },
    {
      monthsAgo: 4,
      items: [
        { day: 1, desc: 'Gaji Bulanan Utama', amount: 8000000, type: 'income', cat: 'Gaji & Pendapatan' },
        { day: 6, desc: 'Tagihan Utilitas Rumah', amount: 710000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 11, desc: 'Belanja Dapur & Sembako', amount: 840000, type: 'expense', cat: 'Belanja Harian' },
        { day: 15, desc: 'Makan & Minuman Harian', amount: 760000, type: 'expense', cat: 'Makanan & Minuman' },
        { day: 19, desc: 'Transportasi Harian', amount: 430000, type: 'expense', cat: 'Transportasi' },
        { day: 25, desc: 'Tabungan Bulanan BSI', amount: 1200000, type: 'expense', cat: 'Tabungan & Investasi' },
      ],
    },
    {
      monthsAgo: 5,
      items: [
        { day: 1, desc: 'Gaji Bulanan Utama', amount: 8000000, type: 'income', cat: 'Gaji & Pendapatan' },
        { day: 4, desc: 'Tagihan Listrik & WiFi', amount: 730000, type: 'expense', cat: 'Tagihan & Utilitas' },
        { day: 10, desc: 'Belanja Kebutuhan Rumah', amount: 920000, type: 'expense', cat: 'Belanja Harian' },
        { day: 14, desc: 'Penjualan Produk Preloved', amount: 650000, type: 'income', cat: 'Usaha & Sampingan' },
        { day: 18, desc: 'Makan Siang & Kopi', amount: 690000, type: 'expense', cat: 'Makanan & Minuman' },
        { day: 22, desc: 'Transportasi & BBM', amount: 480000, type: 'expense', cat: 'Transportasi' },
        { day: 26, desc: 'Tabungan Harian & Bulanan', amount: 1000000, type: 'expense', cat: 'Tabungan & Investasi' },
      ],
    },
  ];

  for (const spec of historySpecs) {
    for (const item of spec.items) {
      seedTransactions.push({
        id: createId('tx'),
        date: getMonthDate(spec.monthsAgo, item.day),
        time: '10:00',
        description: item.desc,
        amount: item.amount,
        type: item.type,
        category: item.cat,
        bankId: 'bank_bca_main',
        bankName: 'Bank Central Asia (BCA)',
        source: 'bank_sync',
        createdAt: new Date().toISOString(),
      });
    }
  }

  const rules: AutoRule[] = [
    {
      id: 'rule_daily_save',
      title: 'Tabungan Harian Otomatis',
      description: 'Tabungan Harian Otomatis ke BSI',
      amount: 50000,
      type: 'expense',
      category: 'Tabungan & Investasi',
      frequency: 'daily',
      bankId: 'bank_bca_main',
      active: true,
      lastExecutedDate: today,
    },
    {
      id: 'rule_monthly_wifi',
      title: 'Internet Rumah Biznet',
      description: 'Tagihan Internet WiFi Biznet',
      amount: 375000,
      type: 'expense',
      category: 'Tagihan & Utilitas',
      frequency: 'monthly',
      dayOfMonth: 3,
      bankId: 'bank_bca_main',
      active: true,
      lastExecutedDate: getMonthDate(0, 3),
    },
    {
      id: 'rule_monthly_salary',
      title: 'Gaji Bulanan Utama',
      description: 'Gaji Bulanan Utama',
      amount: 8500000,
      type: 'income',
      category: 'Gaji & Pendapatan',
      frequency: 'monthly',
      dayOfMonth: 1,
      bankId: 'bank_bca_main',
      active: true,
      lastExecutedDate: getMonthDate(0, 1),
    },
  ];

  return {
    transactions: sortTransactions(seedTransactions),
    banks,
    cashBalance: 650000,
    rules,
    budgets: {
      monthlyLimit: 5500000,
      categoryLimits: {
        'Makanan & Minuman': 1200000,
        'Belanja Harian': 1200000,
        Transportasi: 700000,
        'Tagihan & Utilitas': 1000000,
        'Gaya Hidup': 500000,
      },
    },
    lastAutoSyncDate: today,
    lastGlobalSyncAt: new Date().toISOString(),
  };
}

function buildEmptyState(): LedgerState {
  const today = getJakartaDateString();
  const nowIso = new Date().toISOString();
  return {
    transactions: [],
    banks: [
      {
        id: 'bank_bca_main',
        bankCode: 'BCA',
        bankName: 'Bank Central Asia (BCA)',
        accountMask: '**** 4821',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#0060AF',
      },
      {
        id: 'bank_bni_main',
        bankCode: 'BNI',
        bankName: 'Bank Negara Indonesia (BNI)',
        accountMask: '**** 3318',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#F15A22',
      },
      {
        id: 'bank_bri_main',
        bankCode: 'BRI',
        bankName: 'Bank Rakyat Indonesia (BRI)',
        accountMask: '**** 6042',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#00529C',
      },
      {
        id: 'bank_bsi_savings',
        bankCode: 'BSI',
        bankName: 'Bank Syariah Indonesia (BSI)',
        accountMask: '**** 7730',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#00A39D',
      },
      {
        id: 'bank_gopay_daily',
        bankCode: 'GOPAY',
        bankName: 'GoPay',
        accountMask: '0812-****-9104',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#00AA13',
      },
      {
        id: 'bank_shopeepay_daily',
        bankCode: 'SHOPEEPAY',
        bankName: 'ShopeePay',
        accountMask: '0812-****-9104',
        holderName: 'Latifah',
        balance: 0,
        autoSyncDaily: false,
        lastSyncAt: nowIso,
        accentColor: '#EE4D2D',
      },
    ],
    cashBalance: 0,
    rules: [],
    budgets: {
      monthlyLimit: 5000000,
      categoryLimits: {},
    },
    lastAutoSyncDate: today,
    lastGlobalSyncAt: nowIso,
  };
}

function sortTransactions(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    const cmpDate = b.date.localeCompare(a.date);
    if (cmpDate !== 0) return cmpDate;
    const cmpTime = b.time.localeCompare(a.time);
    if (cmpTime !== 0) return cmpTime;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

let memoryState: LedgerState | null = null;

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Ignore read-only filesystem errors; memoryState will remain active
  }
}

function loadState(): LedgerState {
  if (memoryState) {
    return memoryState;
  }

  ensureDataDir();
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const initial = buildEmptyState();
      try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
      } catch {
        // Ignore read-only write failure
      }
      memoryState = initial;
      return initial;
    }

    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LedgerState & { migratedBniBriShopee?: boolean };
    if (typeof parsed.cashBalance !== 'number') {
      parsed.cashBalance = 0;
    }
    if (!Array.isArray(parsed.banks) || parsed.banks.length === 0) {
      parsed.banks = buildEmptyState().banks;
    }
    if (!Array.isArray(parsed.rules)) {
      parsed.rules = [];
    }
    if (!parsed.budgets || typeof parsed.budgets.monthlyLimit !== 'number') {
      parsed.budgets = { monthlyLimit: 5000000, categoryLimits: {} };
    }
    parsed.transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions.map((tx) => ({
          ...tx,
          fundingType: tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank'),
        }))
      : [];

    if (!parsed.migratedBniBriShopee) {
      const nowIso = new Date().toISOString();
      const extraBanks: BankAccount[] = [
        {
          id: 'bank_bni_main',
          bankCode: 'BNI',
          bankName: 'Bank Negara Indonesia (BNI)',
          accountMask: '**** 3318',
          holderName: 'Latifah',
          balance: 0,
          autoSyncDaily: false,
          lastSyncAt: nowIso,
          accentColor: '#F15A22',
        },
        {
          id: 'bank_bri_main',
          bankCode: 'BRI',
          bankName: 'Bank Rakyat Indonesia (BRI)',
          accountMask: '**** 6042',
          holderName: 'Latifah',
          balance: 0,
          autoSyncDaily: false,
          lastSyncAt: nowIso,
          accentColor: '#00529C',
        },
        {
          id: 'bank_shopeepay_daily',
          bankCode: 'SHOPEEPAY',
          bankName: 'ShopeePay',
          accountMask: '0812-****-9104',
          holderName: 'Latifah',
          balance: 0,
          autoSyncDaily: false,
          lastSyncAt: nowIso,
          accentColor: '#EE4D2D',
        },
      ];
      for (const extra of extraBanks) {
        if (!parsed.banks.some((b) => b.bankCode === extra.bankCode)) {
          parsed.banks.push(extra);
        }
      }
      parsed.migratedBniBriShopee = true;
      try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2), 'utf8');
      } catch {
        // Ignore read-only write failure
      }
    }

    memoryState = parsed;
    return parsed;
  } catch {
    const fallback = buildEmptyState();
    memoryState = fallback;
    return fallback;
  }
}

function saveState(state: LedgerState): void {
  state.transactions = sortTransactions(state.transactions);
  memoryState = state;
  ensureDataDir();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors; memoryState stays updated
  }
}

function applyBalanceDelta(
  state: LedgerState,
  fundingType: FundingType,
  bankId: string,
  type: TransactionType,
  amount: number,
  reverse = false
): void {
  const sign = type === 'income' ? 1 : -1;
  const factor = reverse ? -1 : 1;
  if (fundingType === 'cash' || bankId === 'cash') {
    state.cashBalance = state.cashBalance + sign * factor * amount;
    return;
  }
  const bank = state.banks.find((b) => b.id === bankId);
  if (!bank) return;
  bank.balance = bank.balance + sign * factor * amount;
}

const DAILY_BANK_MUTATION_TEMPLATES: Array<{
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
}> = [
  {
    description: 'QRIS Warung Kopi & Sarapan',
    amount: 27000,
    type: 'expense',
    category: 'Makanan & Minuman',
  },
  {
    description: 'Debit Indomaret Kebutuhan Harian',
    amount: 64500,
    type: 'expense',
    category: 'Belanja Harian',
  },
  {
    description: 'GoRide Perjalanan Pagi',
    amount: 19000,
    type: 'expense',
    category: 'Transportasi',
  },
  {
    description: 'QRIS Makan Siang Padang',
    amount: 32000,
    type: 'expense',
    category: 'Makanan & Minuman',
  },
  {
    description: 'Cashback Transaksi QRIS Bank',
    amount: 15000,
    type: 'income',
    category: 'Cashback & Bunga',
  },
  {
    description: 'Transfer Masuk Pembayaran Jasa',
    amount: 350000,
    type: 'income',
    category: 'Usaha & Sampingan',
  },
  {
    description: 'Topup Pulsa & Paket Data',
    amount: 55000,
    type: 'expense',
    category: 'Tagihan & Utilitas',
  },
];

function syncBankMutations(
  state: LedgerState,
  targetBankId?: string,
  onlyAutoEnabled = false
): number {
  const today = getJakartaDateString();
  const time = getJakartaTimeString();
  let added = 0;

  const targetBanks = targetBankId
    ? state.banks.filter((b) => b.id === targetBankId)
    : onlyAutoEnabled
      ? state.banks.filter((b) => b.autoSyncDaily)
      : state.banks;

  for (const bank of targetBanks) {
    // Pick 1-2 deterministic non-duplicate templates for today
    const candidates = DAILY_BANK_MUTATION_TEMPLATES.filter((tpl) => {
      const exists = state.transactions.some(
        (tx) =>
          tx.date === today &&
          tx.bankId === bank.id &&
          tx.description.toLowerCase() === tpl.description.toLowerCase()
      );
      return !exists;
    });

    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * Math.min(candidates.length, 3))];
      const newTx: Transaction = {
        id: createId('tx'),
        date: today,
        time,
        description: pick.description,
        amount: pick.amount,
        type: pick.type,
        category: pick.category,
        fundingType: 'bank',
        bankId: bank.id,
        bankName: bank.bankName,
        source: 'bank_sync',
        createdAt: new Date().toISOString(),
      };
      state.transactions.push(newTx);
      applyBalanceDelta(state, 'bank', bank.id, newTx.type, newTx.amount);
      added += 1;
    }

    bank.lastSyncAt = new Date().toISOString();
  }

  state.lastGlobalSyncAt = new Date().toISOString();
  return added;
}

function runDailyAutoSync(state: LedgerState): number {
  const today = getJakartaDateString();
  const todayDay = Number(today.slice(8, 10));
  let postedCount = 0;

  // 1. Run due automatic rules
  for (const rule of state.rules) {
    if (!rule.active) continue;
    const isDueDaily = rule.frequency === 'daily' && rule.lastExecutedDate !== today;
    const isDueMonthly =
      rule.frequency === 'monthly' &&
      rule.dayOfMonth === todayDay &&
      rule.lastExecutedDate !== today;

    if (isDueDaily || isDueMonthly) {
      const bank = state.banks.find((b) => b.id === rule.bankId) ?? state.banks[0];
      if (!bank) continue;
      const tx: Transaction = {
        id: createId('tx'),
        date: today,
        time: '07:00',
        description: rule.description,
        amount: rule.amount,
        type: rule.type,
        category: rule.category,
        fundingType: 'bank',
        bankId: bank.id,
        bankName: bank.bankName,
        source: 'auto_daily',
        createdAt: new Date().toISOString(),
      };
      state.transactions.push(tx);
      applyBalanceDelta(state, 'bank', bank.id, tx.type, tx.amount);
      rule.lastExecutedDate = today;
      postedCount += 1;
    }
  }

  // 2. If date rolled over since last auto sync, sync auto-enabled banks once
  if (state.lastAutoSyncDate !== today) {
    postedCount += syncBankMutations(state, undefined, true);
    state.lastAutoSyncDate = today;
  }

  if (postedCount > 0) {
    saveState(state);
  }

  return postedCount;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/ledger', (_req, res) => {
    const state = loadState();
    const autoPostedCount = runDailyAutoSync(state);
    res.json({ ...state, autoPostedCount });
  });

  app.post('/api/transactions', (req, res) => {
    const body = req.body as {
      description?: string;
      amount?: number;
      type?: TransactionType;
      category?: string;
      date?: string;
      time?: string;
      fundingType?: FundingType;
      bankId?: string;
      source?: Transaction['source'];
    };

    const description = (body.description ?? '').trim();
    const amount = Number(body.amount ?? 0);
    if (!description || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Uraian dan nominal harus diisi dengan benar.' });
      return;
    }

    const state = loadState();
    const auto = classifyDescription(description);
    const type: TransactionType = body.type === 'income' || body.type === 'expense' ? body.type : auto.type;
    const category = body.category?.trim() || auto.category;
    const isCash = body.fundingType === 'cash' || body.bankId === 'cash';
    const bank = isCash ? undefined : state.banks.find((b) => b.id === body.bankId) ?? state.banks[0];
    const resolvedFundingType: FundingType = isCash ? 'cash' : 'bank';

    const newTx: Transaction = {
      id: createId('tx'),
      date: body.date?.trim() || getJakartaDateString(),
      time: body.time?.trim() || getJakartaTimeString(),
      description,
      amount: Math.round(amount),
      type,
      category,
      fundingType: resolvedFundingType,
      bankId: isCash ? 'cash' : bank ? bank.id : 'cash',
      bankName: isCash ? 'Cash (Tunai)' : bank ? bank.bankName : 'Cash (Tunai)',
      source: body.source ?? 'manual',
      createdAt: new Date().toISOString(),
    };

    state.transactions.push(newTx);
    applyBalanceDelta(state, resolvedFundingType, newTx.bankId, newTx.type, newTx.amount);
    saveState(state);
    res.status(201).json({ transaction: newTx, state });
  });

  app.patch('/api/transactions/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<Transaction>;
    const state = loadState();
    const idx = state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }

    const oldTx = state.transactions[idx];
    const oldFunding: FundingType = oldTx.fundingType ?? (oldTx.bankId === 'cash' ? 'cash' : 'bank');
    applyBalanceDelta(state, oldFunding, oldTx.bankId, oldTx.type, oldTx.amount, true);

    const nextFunding: FundingType =
      body.fundingType ?? (body.bankId === 'cash' ? 'cash' : oldFunding);
    const nextIsCash = nextFunding === 'cash';
    const nextBank = nextIsCash
      ? undefined
      : state.banks.find((b) => b.id === (body.bankId ?? oldTx.bankId)) ?? state.banks[0];

    const updated: Transaction = {
      ...oldTx,
      description: body.description?.trim() || oldTx.description,
      amount: body.amount && body.amount > 0 ? Math.round(body.amount) : oldTx.amount,
      type: body.type === 'income' || body.type === 'expense' ? body.type : oldTx.type,
      category: body.category?.trim() || oldTx.category,
      date: body.date?.trim() || oldTx.date,
      fundingType: nextFunding,
      bankId: nextIsCash ? 'cash' : nextBank ? nextBank.id : oldTx.bankId,
      bankName: nextIsCash ? 'Cash (Tunai)' : nextBank ? nextBank.bankName : oldTx.bankName,
    };

    state.transactions[idx] = updated;
    applyBalanceDelta(state, nextFunding, updated.bankId, updated.type, updated.amount, false);
    saveState(state);
    res.json({ transaction: updated, state });
  });

  app.delete('/api/transactions/:id', (req, res) => {
    const { id } = req.params;
    const state = loadState();
    const idx = state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }

    const [removed] = state.transactions.splice(idx, 1);
    const removedFunding: FundingType =
      removed.fundingType ?? (removed.bankId === 'cash' ? 'cash' : 'bank');
    applyBalanceDelta(state, removedFunding, removed.bankId, removed.type, removed.amount, true);
    saveState(state);
    res.json({ deletedId: id, state });
  });

  app.patch('/api/cash', (req, res) => {
    const body = req.body as { balance?: number };
    const state = loadState();
    if (typeof body.balance === 'number' && Number.isFinite(body.balance) && body.balance >= 0) {
      state.cashBalance = Math.round(body.balance);
      saveState(state);
    }
    res.json({ cashBalance: state.cashBalance, state });
  });

  app.post('/api/banks/connect', (req, res) => {
    const body = req.body as {
      bankCode?: string;
      accountMask?: string;
      balance?: number;
      autoSyncDaily?: boolean;
    };

    const catalogItem = BANK_CATALOG.find((b) => b.code === body.bankCode);
    if (!catalogItem) {
      res.status(400).json({ error: 'Bank atau dompet digital tidak valid.' });
      return;
    }

    const state = loadState();
    const newBank: BankAccount = {
      id: createId('bank'),
      bankCode: catalogItem.code,
      bankName: catalogItem.name,
      accountMask: body.accountMask?.trim() || `**** ${Math.floor(1000 + Math.random() * 9000)}`,
      holderName: 'Latifah',
      balance: Math.max(0, Math.round(Number(body.balance ?? 0))),
      autoSyncDaily: body.autoSyncDaily ?? true,
      lastSyncAt: new Date().toISOString(),
      accentColor: catalogItem.accentColor,
    };

    state.banks.push(newBank);
    saveState(state);
    res.status(201).json({ bank: newBank, state });
  });

  app.patch('/api/banks/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as { autoSyncDaily?: boolean; balance?: number };
    const state = loadState();
    const bank = state.banks.find((b) => b.id === id);
    if (!bank) {
      res.status(404).json({ error: 'Rekening tidak ditemukan.' });
      return;
    }

    if (typeof body.autoSyncDaily === 'boolean') {
      bank.autoSyncDaily = body.autoSyncDaily;
    }
    if (typeof body.balance === 'number' && Number.isFinite(body.balance) && body.balance >= 0) {
      bank.balance = Math.round(body.balance);
    }

    saveState(state);
    res.json({ bank, state });
  });

  app.delete('/api/banks/:id', (req, res) => {
    const { id } = req.params;
    const state = loadState();
    if (state.banks.length <= 1) {
      res.status(400).json({ error: 'Minimal satu rekening utama harus tetap terhubung.' });
      return;
    }
    state.banks = state.banks.filter((b) => b.id !== id);
    saveState(state);
    res.json({ state });
  });

  app.post('/api/banks/sync', (req, res) => {
    const body = req.body as { bankId?: string };
    const state = loadState();
    const addedCount = syncBankMutations(state, body.bankId);
    saveState(state);
    res.json({ addedCount, state });
  });

  app.post('/api/banks/import', (req, res) => {
    const body = req.body as { rawText?: string; bankId?: string };
    const rawText = (body.rawText ?? '').trim();
    if (!rawText) {
      res.status(400).json({ error: 'Tempel data mutasi atau unggah file CSV terlebih dahulu.' });
      return;
    }

    const state = loadState();
    const bank = state.banks.find((b) => b.id === body.bankId) ?? state.banks[0];
    const parsedRows = parseBankStatementText(rawText);

    if (parsedRows.length === 0) {
      res.status(400).json({
        error: 'Tidak ada baris mutasi yang dapat dibaca. Gunakan format: Tanggal, Uraian, Nominal, DB/CR.',
      });
      return;
    }

    let importedCount = 0;
    let skippedCount = 0;
    const time = getJakartaTimeString();

    for (const row of parsedRows) {
      const duplicate = state.transactions.some(
        (tx) =>
          tx.date === row.date &&
          tx.amount === row.amount &&
          tx.description.toLowerCase() === row.description.toLowerCase()
      );
      if (duplicate) {
        skippedCount += 1;
        continue;
      }

      const tx: Transaction = {
        id: createId('tx'),
        date: row.date,
        time,
        description: row.description,
        amount: row.amount,
        type: row.type,
        category: row.category,
        fundingType: 'bank',
        bankId: bank ? bank.id : 'cash',
        bankName: bank ? bank.bankName : 'Cash (Tunai)',
        source: 'import_csv',
        createdAt: new Date().toISOString(),
      };
      state.transactions.push(tx);
      if (bank) {
        applyBalanceDelta(state, 'bank', bank.id, tx.type, tx.amount);
      }
      importedCount += 1;
    }

    if (bank) {
      bank.lastSyncAt = new Date().toISOString();
    }
    saveState(state);
    res.json({ importedCount, skippedCount, state });
  });

  app.post('/api/rules', (req, res) => {
    const body = req.body as {
      title?: string;
      description?: string;
      amount?: number;
      type?: TransactionType;
      category?: string;
      frequency?: 'daily' | 'monthly';
      dayOfMonth?: number;
      bankId?: string;
    };

    const description = (body.description ?? body.title ?? '').trim();
    const amount = Number(body.amount ?? 0);
    if (!description || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Uraian dan nominal aturan otomatis wajib diisi.' });
      return;
    }

    const state = loadState();
    const auto = classifyDescription(description);
    const bank = state.banks.find((b) => b.id === body.bankId) ?? state.banks[0];

    const newRule: AutoRule = {
      id: createId('rule'),
      title: (body.title ?? description).trim(),
      description,
      amount: Math.round(amount),
      type: body.type ?? auto.type,
      category: body.category ?? auto.category,
      frequency: body.frequency === 'monthly' ? 'monthly' : 'daily',
      dayOfMonth: body.frequency === 'monthly' ? Math.min(28, Math.max(1, Number(body.dayOfMonth ?? 1))) : undefined,
      bankId: bank ? bank.id : 'bank_bca_main',
      active: true,
    };

    state.rules.push(newRule);
    saveState(state);
    res.status(201).json({ rule: newRule, state });
  });

  app.patch('/api/rules/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as { active?: boolean };
    const state = loadState();
    const rule = state.rules.find((r) => r.id === id);
    if (!rule) {
      res.status(404).json({ error: 'Aturan otomatis tidak ditemukan.' });
      return;
    }
    if (typeof body.active === 'boolean') {
      rule.active = body.active;
    }
    saveState(state);
    res.json({ rule, state });
  });

  app.delete('/api/rules/:id', (req, res) => {
    const { id } = req.params;
    const state = loadState();
    state.rules = state.rules.filter((r) => r.id !== id);
    saveState(state);
    res.json({ state });
  });

  app.put('/api/budgets', (req, res) => {
    const body = req.body as { monthlyLimit?: number; categoryLimits?: Record<string, number> };
    const state = loadState();
    if (typeof body.monthlyLimit === 'number' && body.monthlyLimit >= 0) {
      state.budgets.monthlyLimit = Math.round(body.monthlyLimit);
    }
    if (body.categoryLimits) {
      state.budgets.categoryLimits = body.categoryLimits;
    }
    saveState(state);
    res.json({ budgets: state.budgets, state });
  });

  app.post('/api/reset-ledger', (req, res) => {
    const body = req.body as { mode?: 'empty' | 'sample' };
    const next = body.mode === 'empty' ? buildEmptyState() : buildInitialState();
    saveState(next);
    res.json({ state: next });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`dompet Latifah server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
