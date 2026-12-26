const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

function reportPage({ user, month, report }) {
  const link = p => `/reports/sales?${new URLSearchParams({ ...(month && { month }), page: p })}`;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sales report</title></head>
<body>
<h1>Sales report</h1>
<p>Signed in as ${esc(user.name)}</p>
<form action="/reports/sales"><label>Month <input type="month" name="month" value="${esc(month || '')}"></label> <button>Filter</button></form>
<p>${report.total} rows</p>
<form action="/reports/sales.csv">${month ? `<input type="hidden" name="month" value="${esc(month)}">` : ''}${report.total
  ? '<button>Export CSV</button></form>'
  : '<button disabled aria-describedby="export-note">Export CSV</button></form>\n<p id="export-note">Export is unavailable because there are no rows to export.</p>'}
<table>
<thead><tr><th>Date</th><th>Customer</th><th>Region</th><th>Amount</th></tr></thead>
<tbody>
${report.rows.map(r => `<tr><td>${esc(r.date)}</td><td>${esc(r.customer)}</td><td>${esc(r.region)}</td><td>${esc(money(r.amount))}</td></tr>`).join('\n')}
</tbody>
</table>
<p>Page ${report.page} of ${report.pages}${report.page > 1 ? ` <a href="${esc(link(report.page - 1))}">Previous</a>` : ''}${report.page < report.pages ? ` <a href="${esc(link(report.page + 1))}">Next</a>` : ''}</p>
</body>
</html>`;
}
module.exports = { reportPage };
