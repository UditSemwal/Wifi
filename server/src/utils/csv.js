// Builds CSV text that opens correctly in Excel and Google Sheets.
function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Text starting with = + - @ could run as a formula in Excel, so neutralise it.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// columns: [['Heading', (row) => value], ...]
export function toCsv(columns, rows) {
  const lines = [
    columns.map(([heading]) => cell(heading)),
    ...rows.map((row) => columns.map(([, read]) => cell(read(row)))),
  ];
  // The BOM (\uFEFF) makes Excel read Hindi names correctly.
  return `\uFEFF${lines.map((line) => line.join(',')).join('\r\n')}\r\n`;
}
