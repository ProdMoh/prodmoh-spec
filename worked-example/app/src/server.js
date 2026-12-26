const http = require('node:http');
const { getUser } = require('./users');
const { salesReport, matchingRows } = require('./report');
const { reportPage } = require('./page');
const { salesCsv } = require('./csv');

function createServer({ sales = require('./data').sales } = {}) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const user = getUser(req.headers['x-user']);
    if (!user) { res.writeHead(401, { 'content-type': 'text/plain' }); return res.end('Sign in first'); }
    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : '';
    if (req.method === 'GET' && url.pathname === '/reports/sales.csv') {
      const filename = `sales${month ? `-${month}` : ''}.csv`;
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${filename}"` });
      return res.end(salesCsv(matchingRows({ sales, user, month })));
    }
    if (req.method === 'GET' && url.pathname === '/reports/sales') {
      const report = salesReport({ sales, user, month, page: Number(url.searchParams.get('page')) || 1 });
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(reportPage({ user, month, report }));
    }
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Not found');
  });
}
if (require.main === module) createServer().listen(3000, '127.0.0.1', () => console.log('http://localhost:3000/reports/sales'));
module.exports = { createServer };
