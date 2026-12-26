// CSV per RFC 4180 (CRLF line endings, quoted when needed).
// Text that a spreadsheet could run as a formula is prefixed with ' so it is read as text.
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value) {
  let s = String(value);
  if (typeof value === 'string' && FORMULA_START.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const COLUMNS = [['Date', 'date'], ['Customer', 'customer'], ['Region', 'region'], ['Amount', 'amount']];

function salesCsv(rows) {
  const lines = [COLUMNS.map(([title]) => title), ...rows.map(r => COLUMNS.map(([, key]) => r[key]))];
  return lines.map(line => line.map(cell).join(',')).join('\r\n') + '\r\n';
}
module.exports = { salesCsv, cell };
