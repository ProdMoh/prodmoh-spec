const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

async function get(path, user, sales) {
  const server = createServer(sales ? { sales } : {}).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers: user ? { 'x-user': user } : {} });
    return { status: res.status, headers: res.headers, body: await res.text() };
  } finally { server.close(); }
}

// Minimal RFC 4180 parser, so tests check columns the way a spreadsheet would.
function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\r' && text[i + 1] === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const threeRows = [
  { date: '2026-03-09', customer: 'Cobalt', region: 'North', amount: 30 },
  { date: '2026-03-01', customer: 'Acme', region: 'North', amount: 10 },
  { date: '2026-03-05', customer: 'Birch', region: 'North', amount: 20 }
];

test('FR-001: the report page has an Export button that downloads a CSV file', async () => {
  const page = await get('/reports/sales?month=2026-03', 'omar');
  assert.match(page.body, /<form action="\/reports\/sales\.csv"><input type="hidden" name="month" value="2026-03"><button>Export CSV<\/button>/);
  const csv = await get('/reports/sales.csv?month=2026-03', 'omar');
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /^text\/csv/);
  assert.equal(csv.headers.get('content-disposition'), 'attachment; filename="sales-2026-03.csv"');
});

test('FR-001: a 3-row report exports a header and 3 rows in the same order as the screen', async () => {
  const page = await get('/reports/sales', 'omar', threeRows);
  const screenOrder = [...page.body.matchAll(/<tr><td>[^<]*<\/td><td>([^<]*)<\/td>/g)].map(m => m[1]);
  const rows = parseCsv((await get('/reports/sales.csv', 'omar', threeRows)).body);
  assert.deepEqual(rows[0], ['Date', 'Customer', 'Region', 'Amount']);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.slice(1).map(r => r[1]), screenOrder);
  assert.deepEqual(screenOrder, ['Acme', 'Birch', 'Cobalt']);
});

test('FR-001: a name containing a comma stays in one column', async () => {
  const rows = parseCsv((await get('/reports/sales.csv?month=2026-03', 'maya')).body);
  const row = rows.find(r => r[1] === 'Smith, Lee & Co');
  assert.ok(row, 'comma name exported as a single field');
  assert.equal(row.length, 4);
  assert.ok(rows.every(r => r.length === 4));
});

test('FR-002: with a March filter, no rows from other months are exported', async () => {
  const rows = parseCsv((await get('/reports/sales.csv?month=2026-03', 'omar')).body).slice(1);
  assert.ok(rows.length > 25, 'exports every matching row, not just one screen page');
  assert.ok(rows.every(r => r[0].startsWith('2026-03-')));
  const page = await get('/reports/sales?month=2026-03', 'omar');
  assert.match(page.body, new RegExp(`<p>${rows.length} rows</p>`));
});

test('FR-003: with no rows, Export is disabled and the page says why', async () => {
  const page = await get('/reports/sales', 'ines');
  assert.match(page.body, /<button disabled aria-describedby="export-note">Export CSV<\/button>/);
  assert.match(page.body, /<p id="export-note">Export is unavailable because there are no rows to export\.<\/p>/);
  const withRows = await get('/reports/sales', 'omar');
  assert.doesNotMatch(withRows.body, /disabled/);
});

test('Guardrail: an export contains only the regions the person may see', async () => {
  const rows = parseCsv((await get('/reports/sales.csv', 'maya')).body).slice(1);
  assert.ok(rows.length > 0);
  assert.ok(rows.every(r => r[2] === 'North'));
  assert.equal((await get('/reports/sales.csv')).status, 401);
});

test('Guardrail: values a spreadsheet could run as a formula are exported as text', async () => {
  const rows = parseCsv((await get('/reports/sales.csv?month=2026-03', 'omar')).body);
  const customers = rows.map(r => r[1]);
  assert.ok(customers.includes(`'=HYPERLINK("http://example.com","Click")`));
  assert.ok(customers.includes(`'+44 Trading`));
  assert.ok(customers.includes('The "Blue" Door'));
  assert.ok(rows.some(r => r[3] === '-45.25'), 'negative amounts stay numbers');
});
