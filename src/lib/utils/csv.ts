/**
 * ساخت و دانلود فایل CSV با BOM برای نمایش صحیح حروف فارسی در Excel
 * و خنثی‌سازی Formula Injection (پیشوندگذاری ' برای سلول‌های شروع‌شده با = + - @ \t \r)
 */
export function sanitizeCsvCell(value: string | number | undefined | null): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  if (typeof value === "number") return raw;
  if (/^[=+\-@\t\r]/.test(raw)) {
    return `'${raw}`;
  }
  return raw;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
) {
  if (typeof window === "undefined") return;

  const escapeCell = (value: string | number | undefined | null) => {
    const safe = sanitizeCsvCell(value);
    const escaped = safe.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ];

  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
