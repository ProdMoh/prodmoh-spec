const PAGE_SIZE = 25;

// Every row the person may see that matches the filters, in screen order.
function matchingRows({ sales, user, month }) {
  return sales
    .filter(r => !user.regions || user.regions.includes(r.region))
    .filter(r => !month || r.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || a.customer.localeCompare(b.customer));
}

function salesReport({ sales, user, month, page = 1 }) {
  const rows = matchingRows({ sales, user, month });
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);
  return { total: rows.length, page: current, pages, rows: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE) };
}
module.exports = { salesReport, matchingRows, PAGE_SIZE };
