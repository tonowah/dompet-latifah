import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatIndonesianDate,
  formatRupiah,
  getJakartaDateString,
  type FinancialAnalysisReport,
  type Transaction,
} from './finance';

export function downloadFinancialPdfReport(
  analysis: FinancialAnalysisReport,
  transactions: Transaction[]
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const printedDate = formatIndonesianDate(getJakartaDateString());

  // --- KOP SURAT BERWARNA MERAH YANG MENARIK ---
  // Main rich crimson header band
  doc.setFillColor(185, 28, 28); // #B91C1C
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Deep maroon bottom trim
  doc.setFillColor(127, 29, 29); // #7F1D1D
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  // Subtle decorative warm gold accent line
  doc.setFillColor(253, 224, 71); // #FDE047
  doc.rect(marginX, 9.5, 2.5, 16, 'F');

  // Left brand title inside Kop
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('DOMPET LATIFAH', marginX + 6, 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(254, 226, 226);
  doc.text(
    'Laporan Keuangan Lengkap, Pengelompokan Transaksi & Analisa Arus Kas',
    marginX + 6,
    21.5
  );
  doc.setFontSize(8);
  doc.text('Pencatatan Harian Otomatis · Sumber Dana Cash & Bank', marginX + 6, 26.5);

  // Right metadata inside Kop
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Periode: ${analysis.monthLabel}`, pageWidth - marginX, 14, {
    align: 'right',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(254, 226, 226);
  doc.text(`Pemilik: Latifah`, pageWidth - marginX, 19.5, { align: 'right' });
  doc.text(`Tanggal Cetak: ${printedDate}`, pageWidth - marginX, 24.5, {
    align: 'right',
  });

  let y = 44;

  // --- SECTION 1: RINGKASAN SALDO & ARUS KAS ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Keuangan & Sumber Dana', marginX, y);
  y += 3.5;

  const summaryBody = [
    [
      'Saldo Cash (Tunai)',
      formatRupiah(analysis.cashBalance),
      'Total Pemasukan',
      formatRupiah(analysis.totalIncome),
    ],
    [
      'Saldo Rekening Bank',
      formatRupiah(analysis.bankBalance),
      'Total Pengeluaran',
      formatRupiah(analysis.totalExpense),
    ],
    [
      'Total Kekayaan Terpantau',
      formatRupiah(analysis.totalBalance),
      'Sisa Arus Kas (Net)',
      formatRupiah(analysis.netCashflow, true),
    ],
    [
      'Rata-rata Keluar/Hari',
      formatRupiah(analysis.avgDailyExpense),
      'Status & Rasio Hemat',
      `${analysis.healthStatus} (${analysis.savingsRate}%)`,
    ],
  ];

  autoTable(doc, {
    startY: y,
    body: summaryBody,
    theme: 'grid',
    margin: { left: marginX, right: marginX },
    styles: {
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 42 },
      1: { halign: 'right', cellWidth: 49 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 42 },
      3: { halign: 'right', cellWidth: 49 },
    },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30) + 8;

  // --- SECTION 2: ANALISA KEUANGAN OTOMATIS ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Analisa Keuangan Otomatis', marginX, y);
  y += 4;

  // Subtle red-tinted border box for analysis
  doc.setDrawColor(254, 202, 202);
  doc.setFillColor(254, 242, 242);
  const analysisLines: string[] = [
    ...analysis.insights.map((line) => `• ${line}`),
    ...analysis.recommendations.map((rec) => `• Rekomendasi: ${rec}`),
  ];

  const wrappedBlocks = analysisLines.map((line) =>
    doc.splitTextToSize(line, contentWidth - 8) as string[]
  );
  const totalLinesCount = wrappedBlocks.reduce((acc, arr) => acc + arr.length, 0);
  const boxHeight = Math.max(18, totalLinesCount * 4.4 + 7);

  if (y + boxHeight > 275) {
    doc.addPage();
    y = 18;
  }

  doc.roundedRect(marginX, y, contentWidth, boxHeight, 2, 2, 'FD');
  let textY = y + 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  for (const lines of wrappedBlocks) {
    doc.text(lines, marginX + 4, textY);
    textY += lines.length * 4.4;
  }

  y += boxHeight + 8;

  // --- SECTION 3: PENGELOMPOKAN TRANSAKSI OTOMATIS ---
  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Pengelompokan Transaksi Otomatis (Kategori & Sumber Dana)', marginX, y);
  y += 3.5;

  const groupRows = [
    ...analysis.expenseGroups.map((g) => [
      g.label,
      'Pengeluaran',
      `${g.count}x`,
      `${g.percentage.toFixed(1)}%`,
      formatRupiah(g.totalAmount),
    ]),
    ...analysis.incomeGroups.map((g) => [
      g.label,
      'Pemasukan',
      `${g.count}x`,
      `${g.percentage.toFixed(1)}%`,
      formatRupiah(g.totalAmount),
    ]),
    ...analysis.fundingGroups.map((g) => [
      g.label,
      'Sumber Dana',
      `${g.count}x`,
      '-',
      `Masuk ${formatRupiah(g.incomeAmount)} / Keluar ${formatRupiah(g.expenseAmount)}`,
    ]),
  ];

  autoTable(doc, {
    startY: y,
    head: [['Kelompok / Pos', 'Jenis', 'Frekuensi', 'Porsi', 'Total Nominal']],
    body:
      groupRows.length > 0
        ? groupRows
        : [['Belum ada transaksi pada periode ini', '-', '0x', '0%', 'Rp 0']],
    theme: 'striped',
    margin: { left: marginX, right: marginX },
    headStyles: {
      fillColor: [185, 28, 28],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.4,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 18 },
      4: { halign: 'right' },
    },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30) + 8;

  // --- SECTION 4: RINCIAN TRANSAKSI LENGKAP ---
  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`4. Rincian Lengkap Transaksi (${transactions.length} Transaksi)`, marginX, y);
  y += 3.5;

  const detailRows = transactions.map((tx, idx) => {
    const isCash = (tx.fundingType ?? (tx.bankId === 'cash' ? 'cash' : 'bank')) === 'cash';
    return [
      String(idx + 1),
      formatIndonesianDate(tx.date),
      tx.description,
      tx.category,
      isCash ? 'Cash (Tunai)' : `Bank · ${tx.bankName}`,
      tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      formatRupiah(tx.type === 'income' ? tx.amount : -tx.amount, true),
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [['No', 'Tanggal', 'Uraian', 'Kategori', 'Sumber Dana', 'Jenis', 'Nominal']],
    body:
      detailRows.length > 0
        ? detailRows
        : [['-', '-', 'Belum ada transaksi tercatat', '-', '-', '-', 'Rp 0']],
    theme: 'striped',
    margin: { left: marginX, right: marginX },
    headStyles: {
      fillColor: [185, 28, 28],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { cellWidth: 23 },
      4: { cellWidth: 32 },
      5: { cellWidth: 21 },
      6: { halign: 'right', cellWidth: 28 },
    },
  });

  // Page footer numbering
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `dompet Latifah · Laporan Keuangan ${analysis.monthLabel}`,
      marginX,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Halaman ${p} dari ${pageCount}`,
      pageWidth - marginX,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' }
    );
  }

  const safePeriod = analysis.monthLabel.toLowerCase().replace(/\s+/g, '-');
  doc.save(`laporan-dompet-latifah-${safePeriod}.pdf`);
}
