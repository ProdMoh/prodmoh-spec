const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

async function get(path, user) {
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers: user ? { 'x-user': user } : {} });
    return { status: res.status, body: await res.text() };
  } finally { server.close(); }
}
test('sign-in is required', async () => assert.equal((await get('/reports/sales')).status, 401));
test('people only see their regions', async () => assert.doesNotMatch((await get('/reports/sales', 'maya')).body, /<td>South<\/td>/));
test('the month filter limits rows', async () => assert.doesNotMatch((await get('/reports/sales?month=2026-03', 'omar')).body, /<td>2026-0[12]/));
