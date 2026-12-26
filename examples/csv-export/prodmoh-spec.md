# ProdMoh Spec: Export a report to CSV

- **Approval:** Approved by the product owner, 2026-12-10
- **Revision:** 1

## Problem and goals

Finance managers copy report rows into a spreadsheet by hand each month. It is slow, and rows get missed.

Let them download exactly what they see on screen.

## Customer evidence

- 11 of 40 support requests about reports last quarter asked for an export (made-up figures for this example)

## Out of scope

- Scheduled or emailed exports
- Excel and PDF files
- Choosing which columns to export

## Requirements

| Requirement | Priority | Detail |
|---|---|---|
| FR-001: Export the current report | Must | A button on the report page downloads a CSV file |
| FR-002: Respect filters | Must | The file contains only the rows that match the filters in use |
| FR-003: Handle an empty report | Should | The button is disabled when there are no rows |

## Acceptance criteria

- **FR-001:** Given a report with 3 rows, when the manager selects Export, then the file has a header and 3 rows in the same order
- **FR-001:** Given a name containing a comma, when it is exported, then it stays in one column
- **FR-002:** Given a filter for March, when the manager exports, then no rows from other months are included
- **FR-003:** Given a report with no rows, when the page opens, then Export is disabled and the page says why

## Quality requirements

- **NFR-001:** A 10,000-row export starts downloading within 5 seconds

## Guardrails and checks

- A person can export only the rows they are allowed to see on screen
- Values that a spreadsheet could run as a formula are exported as text

## Success metrics

- Number of finance managers who export at least once a month
- Support requests about copying report data

## Open questions

- None
