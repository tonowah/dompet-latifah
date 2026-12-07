import { Download, Printer, X } from 'lucide-react';
import {
  formatIndonesianDate,
  formatRupiah,
  getJakartaDateString,
  type FinancialAnalysisReport,
  type Transaction,
} from '../lib/finance';
import { downloadFinancialPdfReport } from '../lib/pdfReport';

interface PdfReportModalProps {
  open: boolean;
  onClose: () => void;
  analysis: FinancialAnalysisReport;
  transactions: Transaction[];
}

export function PdfReportModal({
  open,
  onClose,
  analysis,
  transactions,
}: PdfReportModalProps) {
  if (!open) return null;

  const printedDate = formatIndonesianDate(getJakartaDateString());

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-start justify-center overflow-y-auto p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Laporan PDF dompet Latifah"
    >
      <div className="w-full max-w-4xl bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden my-4">
        {/* Top Modal Action Bar */}
        <div className="no-print px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Pratinjau Laporan PDF · {analysis.monthLabel}
            </h2>
            <p className="text-xs text-slate-500">
              Lengkap dengan kop merah, pengelompokan otomatis, analisa keuangan, dan rincian transaksi.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadFinancialPdfReport(analysis, transactions)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau laporan"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div id="printable-report-sheet" className="bg-white">
          {/* KOP SURAT BERWARNA MERAH YANG MENARIK */}
          <div className="bg-gradient-to-r from-red-800 via-red-700 to-rose-700 text-white px-6 sm:px-8 py-6 border-b-4 border-red-950">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-1.5 h-14 bg-amber-300 rounded-full shrink-0 mt-0.5"
                />
                <div>
                  <div className="text-2xl font-display font-bold tracking-tight">
                    DOMPET LATIFAH
                  </div>
                  <div className="text-xs sm:text-sm text-red-100 mt-0.5">
                    Laporan Keuangan Lengkap, Pengelompokan Transaksi & Analisa Arus Kas
                  </div>
                  <div className="text-[11px] text-red-200 mt-1">
                    Pencatatan Harian Otomatis · Sumber Dana Cash & Bank
                  </div>
                </div>
              </div>

              <div className="sm:text-right text-xs space-y-1 text-red-100 shrink-0">
                <div className="font-semibold text-white text-sm">
                  Periode: {analysis.monthLabel}
                </div>
                <div>Pemilik: Latifah</div>
                <div>Dicetak: {printedDate}</div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-7">
            {/* 1. Ringkasan Keuangan */}
            <section>
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                1. Ringkasan Keuangan & Sumber Dana
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">Saldo Cash (Tunai)</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {formatRupiah(analysis.cashBalance)}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">Saldo Rekening Bank</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {formatRupiah(analysis.bankBalance)}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">Total Pemasukan</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-green-700 mt-1">
                    {formatRupiah(analysis.totalIncome)}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">Total Pengeluaran</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-red-600 mt-1">
                    {formatRupiah(analysis.totalExpense)}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Analisa Keuangan Otomatis */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  2. Analisa Keuangan Otomatis
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    analysis.healthStatus === 'Surplus Sehat'
                      ? 'text-green-700'
                      : analysis.healthStatus === 'Waspada Anggaran'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  Status: {analysis.healthStatus} · Rasio Hemat {analysis.savingsRate}%
                </span>
              </div>

              <div className="p-4 rounded-lg border border-red-200 bg-red-50/50 space-y-2 text-xs text-slate-700">
                {analysis.insights.map((item, idx) => (
                  <p key={`ins-${idx}`} className="leading-relaxed">
                    • {item}
                  </p>
                ))}
                {analysis.recommendations.map((rec, idx) => (
                  <p key={`rec-${idx}`} className="leading-relaxed font-medium text-slate-900">
                    • Rekomendasi: {rec}
                  </p>
                ))}
              </div>
            </section>

            {/* 3. Pengelompokan Transaksi Otomatis */}
            <section>
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                3. Pengelompokan Transaksi Otomatis
              </h3>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-red-700 text-white text-[11px]">
                      <th className="py-2 px-3">Kelompok / Pos</th>
                      <th className="py-2 px-3">Jenis</th>
                      <th className="py-2 px-3 text-center">Frekuensi</th>
                      <th className="py-2 px-3 text-right">Porsi</th>
                      <th className="py-2 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analysis.expenseGroups.map((g) => (
                      <tr key={g.key} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-slate-900">{g.label}</td>
                        <td className="py-2 px-3 text-red-600">Pengeluaran</td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums">
                          {g.count}x
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                          {g.percentage.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(g.totalAmount)}
                        </td>
                      </tr>
                    ))}
                    {analysis.incomeGroups.map((g) => (
                      <tr key={g.key} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-medium text-slate-900">{g.label}</td>
                        <td className="py-2 px-3 text-green-700">Pemasukan</td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums">
                          {g.count}x
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                          {g.percentage.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-green-700">
                          {formatRupiah(g.totalAmount)}
                        </td>
                      </tr>
                    ))}
                    {analysis.fundingGroups.map((g) => (
                      <tr key={g.key} className="bg-slate-50/70">
                        <td className="py-2 px-3 font-medium text-slate-900">{g.label}</td>
                        <td className="py-2 px-3 text-slate-600">Sumber Dana</td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums">
                          {g.count}x
                        </td>
                        <td className="py-2 px-3 text-right text-slate-400">-</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                          Masuk {formatRupiah(g.incomeAmount)} / Keluar{' '}
                          {formatRupiah(g.expenseAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 4. Rincian Lengkap Transaksi */}
            <section>
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                4. Rincian Lengkap Transaksi ({transactions.length} Transaksi)
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-red-700 text-white text-[11px]">
                      <th className="py-2 px-2.5 text-center w-9">No</th>
                      <th className="py-2 px-2.5">Tanggal</th>
                      <th className="py-2 px-2.5">Uraian</th>
                      <th className="py-2 px-2.5">Kategori</th>
                      <th className="py-2 px-2.5">Sumber Dana</th>
                      <th className="py-2 px-2.5 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          Belum ada transaksi pada periode {analysis.monthLabel}.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx, idx) => {
                        const isCash =
                          (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) ===
                          'cash';
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="py-2 px-2.5 text-center font-mono text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {formatIndonesianDate(tx.date)}
                            </td>
                            <td className="py-2 px-2.5 font-medium text-slate-900">
                              {tx.description}
                            </td>
                            <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap">
                              {tx.category}
                            </td>
                            <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap">
                              {isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`}
                            </td>
                            <td
                              className={`py-2 px-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                                tx.type === 'income' ? 'text-green-700' : 'text-red-600'
                              }`}
                            >
                              {formatRupiah(
                                tx.type === 'income' ? tx.amount : -tx.amount,
                                true
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
