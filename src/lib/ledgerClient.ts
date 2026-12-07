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
} from './finance';

const STORAGE_KEY = 'dompet_latifah_ledger_v1';

function createLocalId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyLedgerState(): LedgerState {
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

function readLocalState(): LedgerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createEmptyLedgerState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as LedgerState;
    if (!parsed || !Array.isArray(parsed.banks)) {
      const fresh = createEmptyLedgerState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    return createEmptyLedgerState();
  }
}

function writeLocalState(state: LedgerState): LedgerState {
  const sorted: LedgerState = {
    ...state,
    transactions: [...state.transactions].sort((a, b) => {
      const cmpDate = b.date.localeCompare(a.date);
      if (cmpDate !== 0) return cmpDate;
      const cmpTime = b.time.localeCompare(a.time);
      if (cmpTime !== 0) return cmpTime;
      return b.createdAt.localeCompare(a.createdAt);
    }),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota issues
  }
  return sorted;
}

async function tryApiJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function applyLocalDelta(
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
    state.cashBalance += sign * factor * amount;
    return;
  }
  const bank = state.banks.find((b) => b.id === bankId);
  if (bank) {
    bank.balance += sign * factor * amount;
  }
}

export async function apiFetchLedger(): Promise<LedgerState & { autoPostedCount?: number }> {
  const remote = await tryApiJson<LedgerState & { autoPostedCount?: number }>('/api/ledger');
  if (remote && Array.isArray(remote.banks)) {
    writeLocalState(remote);
    return remote;
  }
  return { ...readLocalState(), autoPostedCount: 0 };
}

export async function apiCreateTransaction(payload: {
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  fundingType: FundingType;
  bankId: string;
}): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, source: 'manual' }),
  });
  if (remote?.state) {
    return writeLocalState(remote.state);
  }

  const state = readLocalState();
  const isCash = payload.fundingType === 'cash' || payload.bankId === 'cash';
  const bank = isCash ? undefined : state.banks.find((b) => b.id === payload.bankId) ?? state.banks[0];
  const tx: Transaction = {
    id: createLocalId('tx'),
    date: payload.date || getJakartaDateString(),
    time: getJakartaTimeString(),
    description: payload.description.trim(),
    amount: Math.round(payload.amount),
    type: payload.type,
    category: payload.category,
    fundingType: isCash ? 'cash' : 'bank',
    bankId: isCash ? 'cash' : bank?.id ?? 'cash',
    bankName: isCash ? 'Cash (Tunai)' : bank?.bankName ?? 'Cash (Tunai)',
    source: 'manual',
    createdAt: new Date().toISOString(),
  };
  state.transactions.push(tx);
  applyLocalDelta(state, isCash ? 'cash' : 'bank', tx.bankId, tx.type, tx.amount);
  return writeLocalState(state);
}

export async function apiDeleteTransaction(id: string): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>(`/api/transactions/${id}`, {
    method: 'DELETE',
  });
  if (remote?.state) {
    return writeLocalState(remote.state);
  }

  const state = readLocalState();
  const idx = state.transactions.findIndex((t) => t.id === id);
  if (idx !== -1) {
    const [removed] = state.transactions.splice(idx, 1);
    const fType: FundingType = removed.fundingType ?? (removed.bankId === 'cash' ? 'cash' : 'bank');
    applyLocalDelta(state, fType, removed.bankId, removed.type, removed.amount, true);
  }
  return writeLocalState(state);
}

export async function apiSyncBanks(
  bankId?: string
): Promise<{ addedCount: number; state: LedgerState }> {
  const remote = await tryApiJson<{ addedCount?: number; state?: LedgerState }>('/api/banks/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bankId }),
  });
  if (remote?.state) {
    return {
      addedCount: remote.addedCount ?? 0,
      state: writeLocalState(remote.state),
    };
  }

  const state = readLocalState();
  const today = getJakartaDateString();
  const time = getJakartaTimeString();
  const targets = bankId ? state.banks.filter((b) => b.id === bankId) : state.banks;
  let added = 0;

  for (const bank of targets) {
    const sampleDesc = `QRIS Harian ${bank.bankCode}`;
    const exists = state.transactions.some(
      (t) => t.date === today && t.bankId === bank.id && t.description === sampleDesc
    );
    if (!exists) {
      const tx: Transaction = {
        id: createLocalId('tx'),
        date: today,
        time,
        description: sampleDesc,
        amount: 25000,
        type: 'expense',
        category: 'Makanan & Minuman',
        fundingType: 'bank',
        bankId: bank.id,
        bankName: bank.bankName,
        source: 'bank_sync',
        createdAt: new Date().toISOString(),
      };
      state.transactions.push(tx);
      applyLocalDelta(state, 'bank', bank.id, tx.type, tx.amount);
      added += 1;
    }
    bank.lastSyncAt = new Date().toISOString();
  }
  return { addedCount: added, state: writeLocalState(state) };
}

export async function apiToggleBankAutoSync(
  bankId: string,
  autoSyncDaily: boolean
): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>(`/api/banks/${bankId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ autoSyncDaily }),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  const bank = state.banks.find((b) => b.id === bankId);
  if (bank) bank.autoSyncDaily = autoSyncDaily;
  return writeLocalState(state);
}

export async function apiConnectBank(payload: {
  bankCode: string;
  accountMask: string;
  balance: number;
  autoSyncDaily: boolean;
}): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/banks/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  const item = BANK_CATALOG.find((b) => b.code === payload.bankCode);
  if (item) {
    const newBank: BankAccount = {
      id: createLocalId('bank'),
      bankCode: item.code,
      bankName: item.name,
      accountMask: payload.accountMask || '**** 0000',
      holderName: 'Latifah',
      balance: Math.max(0, Math.round(payload.balance)),
      autoSyncDaily: payload.autoSyncDaily,
      lastSyncAt: new Date().toISOString(),
      accentColor: item.accentColor,
    };
    state.banks.push(newBank);
  }
  return writeLocalState(state);
}

export async function apiRemoveBank(bankId: string): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>(`/api/banks/${bankId}`, {
    method: 'DELETE',
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  if (state.banks.length > 1) {
    state.banks = state.banks.filter((b) => b.id !== bankId);
  }
  return writeLocalState(state);
}

export async function apiImportStatement(
  rawText: string,
  bankId: string
): Promise<{ importedCount: number; skippedCount: number; state: LedgerState }> {
  const remote = await tryApiJson<{
    importedCount?: number;
    skippedCount?: number;
    state?: LedgerState;
  }>('/api/banks/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawText, bankId }),
  });
  if (remote?.state) {
    return {
      importedCount: remote.importedCount ?? 0,
      skippedCount: remote.skippedCount ?? 0,
      state: writeLocalState(remote.state),
    };
  }

  const state = readLocalState();
  const rows = parseBankStatementText(rawText);
  if (rows.length === 0) {
    throw new Error(
      'Tidak ada baris mutasi yang dapat dibaca. Gunakan format: Tanggal, Uraian, Nominal, DB/CR.'
    );
  }
  const bank = state.banks.find((b) => b.id === bankId) ?? state.banks[0];
  let importedCount = 0;
  let skippedCount = 0;
  const time = getJakartaTimeString();

  for (const row of rows) {
    const dup = state.transactions.some(
      (t) =>
        t.date === row.date &&
        t.amount === row.amount &&
        t.description.toLowerCase() === row.description.toLowerCase()
    );
    if (dup) {
      skippedCount += 1;
      continue;
    }
    const tx: Transaction = {
      id: createLocalId('tx'),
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
    if (bank) applyLocalDelta(state, 'bank', bank.id, tx.type, tx.amount);
    importedCount += 1;
  }

  return { importedCount, skippedCount, state: writeLocalState(state) };
}

export async function apiCreateRule(payload: {
  title: string;
  description: string;
  amount: number;
  type: TransactionType;
  frequency: 'daily' | 'monthly';
  dayOfMonth?: number;
  bankId: string;
}): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/rules', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  const auto = classifyDescription(payload.description);
  const rule: AutoRule = {
    id: createLocalId('rule'),
    title: payload.title,
    description: payload.description,
    amount: Math.round(payload.amount),
    type: payload.type ?? auto.type,
    category: auto.category,
    frequency: payload.frequency,
    dayOfMonth: payload.dayOfMonth,
    bankId: payload.bankId || state.banks[0]?.id || 'bank_bca_main',
    active: true,
  };
  state.rules.push(rule);
  return writeLocalState(state);
}

export async function apiToggleRule(ruleId: string, active: boolean): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>(`/api/rules/${ruleId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ active }),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  const rule = state.rules.find((r) => r.id === ruleId);
  if (rule) rule.active = active;
  return writeLocalState(state);
}

export async function apiDeleteRule(ruleId: string): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>(`/api/rules/${ruleId}`, {
    method: 'DELETE',
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  state.rules = state.rules.filter((r) => r.id !== ruleId);
  return writeLocalState(state);
}

export async function apiUpdateBudgetLimit(limit: number): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/budgets', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ monthlyLimit: limit }),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  state.budgets.monthlyLimit = Math.round(limit);
  return writeLocalState(state);
}

export async function apiSaveCashBalance(balance: number): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/cash', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ balance: Math.max(0, balance) }),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const state = readLocalState();
  state.cashBalance = Math.max(0, Math.round(balance));
  return writeLocalState(state);
}

export async function apiResetLedger(mode: 'empty' | 'sample'): Promise<LedgerState> {
  const remote = await tryApiJson<{ state?: LedgerState }>('/api/reset-ledger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode }),
  });
  if (remote?.state) return writeLocalState(remote.state);

  const fresh = createEmptyLedgerState();
  return writeLocalState(fresh);
}
