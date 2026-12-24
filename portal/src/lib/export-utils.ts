/**
 * Utility to export JSON data as a modern Excel (.xlsx) workbook and trigger a download.
 * Uses dynamic import so SheetJS stays out of the initial page bundle.
 */
export const exportToXLSX = async (
  data: any[],
  fileName: string,
  columns: { key: string; label: string }[]
) => {
  if (!data || !data.length) return;

  const XLSX = await import('xlsx');

  const rows = data.map((item) => {
    const row: Record<string, string | number> = {};
    for (const col of columns) {
      const value = col.key.split('.').reduce((obj, key) => obj?.[key], item);
      if (value === null || value === undefined) {
        row[col.label] = '';
      } else if (typeof value === 'number') {
        row[col.label] = value;
      } else {
        row[col.label] = String(value);
      }
    }
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: columns.map((col) => col.label),
  });

  // Auto-fit column widths for readable Excel output
  worksheet['!cols'] = columns.map((col) => {
    const maxDataLen = rows.reduce((max, r) => {
      const len = String(r[col.label] ?? '').length;
      return len > max ? len : max;
    }, col.label.length);
    return { wch: Math.min(Math.max(maxDataLen + 3, 12), 50) };
  });

  const workbook = XLSX.utils.book_new();
  const safeSheetName = (fileName || 'Export').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Export';
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);

  const xlsxBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([xlsxBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const link = document.createElement('a');

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    const cleanFileName = fileName.replace(/\.(csv|xlsx|xls)$/i, '');
    link.setAttribute('href', url);
    link.setAttribute('download', `${cleanFileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};

/**
 * Portal-wide export helper — delegates to exportToXLSX so every download produces an .xlsx file.
 */
export const exportToCSV = (
  data: any[],
  fileName: string,
  columns: { key: string; label: string }[]
) => {
  void exportToXLSX(data, fileName, columns);
};
