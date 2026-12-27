export interface PdfSection {
  title: string;
  lines: string[];
}

export interface PdfExportOptions {
  headerText: string;
  headerFontSize?: number;
  subtitleText?: string;
  footerText?: string;
  filename: string;
  sectionGap?: number;
}

/**
 * Dynamically load PapaParse and download a UTF-8 CSV file.
 * Keeps `papaparse` out of the initial application bundle until an export is triggered.
 */
export async function exportRecordsToCsv(filename: string, data: unknown[]): Promise<void> {
  const { default: Papa } = await import('papaparse');
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Dynamically load jsPDF and download a branded multi-section PDF report.
 * Keeps `jspdf` (and its optional rendering helpers) out of the initial bundle.
 */
export async function exportSectionsToPdf(
  title: string,
  sections: PdfSection[],
  options: PdfExportOptions,
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  doc.setFont('helvetica');

  // Header bar with brand emerald green (#159B65)
  doc.setFillColor(21, 155, 101);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(options.headerFontSize ?? 14);
  doc.text(options.headerText, 14, 16);

  // Document Title
  doc.setTextColor(38, 51, 45);
  doc.setFontSize(18);
  doc.text(title, 14, 38);

  doc.setFontSize(options.headerFontSize === 16 ? 10 : 9);
  doc.setTextColor(100, 116, 139);
  const subtitle =
    options.subtitleText ??
    `Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`;
  doc.text(subtitle, 14, 46);
  doc.line(14, 50, 196, 50);

  let y = 60;
  const lineStepAfterHeading = options.sectionGap ?? 7;

  for (const sec of sections) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(13);
    doc.setTextColor(21, 155, 101);
    doc.text(sec.title, 14, y);
    y += lineStepAfterHeading;

    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    for (const line of sec.lines) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(`• ${line}`, 18, y);
      y += 6;
    }
    y += 6;
  }

  if (options.footerText) {
    const pageCount = (doc.internal as unknown as { getNumberOfPages(): number }).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Page ${i} of ${pageCount} — ${options.footerText}`, 14, 290);
    }
  }

  doc.save(options.filename);
}
