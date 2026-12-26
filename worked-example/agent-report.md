The CSV export is built and the whole suite passes (10 of 10: my 7 new tests and the 3 existing ones). I haven't committed anything.

**What changed**
- **`src/csv.js` (new):** turns report rows into CSV. Values containing commas, quotes or line breaks are quoted so they stay in one column. Text starting with `=`, `+`, `-`, `@`, tab or carriage return gets a `'` in front so a spreadsheet treats it as text, not a formula.
- **`src/report.js`:** I pulled the region filter, month filter and sorting into a shared `matchingRows()`. The page and the export now use the same code, so the export can only contain rows the person is allowed to see.
- **`src/server.js`:** a new `GET /reports/sales.csv?month=…` route downloads the file, named `sales-2026-03.csv` (or `sales.csv` with no filter).
- **`src/page.js`:** adds an Export CSV button that keeps the month filter. With no rows, the button is disabled and the page says "Export is unavailable because there are no rows to export."

**Requirements**

| Requirement | Status | Tests in `test/csv-export.test.js` |
|---|---|---|
| FR-001 Export the current report | Done | `FR-001: the report page has an Export button…`, `FR-001: a 3-row report exports a header and 3 rows in the same order…`, `FR-001: a name containing a comma stays in one column` |
| FR-002 Respect filters | Done | `FR-002: with a March filter, no rows from other months are exported` |
| FR-003 Handle an empty report | Done | `FR-003: with no rows, Export is disabled and the page says why` |
| Guardrail: only rows the person may see | Done | `Guardrail: an export contains only the regions…` |
| Guardrail: formulas exported as text | Done | `Guardrail: values a spreadsheet could run as a formula…` |
| NFR-001 10,000 rows within 5 s | Done, checked by hand | A one-off timing run returned the first byte in 40 ms and all 10,001 lines (header plus rows) in 42 ms. I didn't add an automated test for this. |

**Decisions the product owner should confirm**
1. **All pages or just one?** The report shows 25 rows per page. I export every row that matches the filter, across all pages, not just the page on screen. FR-002 and the 10,000-row target in NFR-001 point that way, but "exactly what they see on screen" could be read as one page.
2. **Amounts:** they're exported as plain numbers (`1200.5`, `-45.25`), not as shown on screen (`$1,200.50`), so a spreadsheet can add them up. The formula guard skips numbers, so negative amounts stay numeric.

**Not checked:** I haven't tried the button in a real browser, and I haven't opened a file in Excel or another spreadsheet program. The tests read the file with a small CSV parser.

**Proposed additions** (not built, need approval)
- Start the file with a UTF-8 byte-order mark. Without it, Excel can garble names like "Café Zoë".
- An automated test for NFR-001, so a slowdown would be caught later.
