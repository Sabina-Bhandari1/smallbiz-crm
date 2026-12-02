# Validation and evidence status

## Local CRM and spreadsheet comparison

On 1 December 2026, the CRM ran on macOS with Node.js 20.17.0, PostgreSQL 17 and Prisma 6.19.3. The database schema was synchronised and the demo seed created 100 fictional customers, 150 opportunities and 200 tasks. The running browser dashboard and Reports page were compared with Excel formulas applied to the same synthetic data.

| Metric | Excel expected | CRM observed | Difference |
| --- | ---: | ---: | ---: |
| Customers | 100 | 100 | 0 |
| Active opportunities | 100 | 100 | 0 |
| Active pipeline value | £111,062.50 | £111,062.50 | £0.00 |
| Outstanding tasks | 134 | 134 | 0 |
| Overdue tasks | 70 | 70 | 0 |

The overdue comparison counted incomplete tasks due before 1 December 2026 UTC. Follow the current UTC date when reproducing the check with a running CRM. The final report contains the screenshots of the local run and the completed Excel comparison. The workbook in this source package is a reusable template with blank CRM observations.

## Automated checks and scope

Six Node.js business-rule tests passed. Run `npm test` to repeat them. The tests address valid dates, empty workspaces, closed sales and currency totals, overdue rules, task completion, and fixture integrity. The five spreadsheet comparisons verify selected reporting totals for this fixture. Browser integration coverage and performance were not measured exhaustively, and this package contains no hosted deployment.

The evaluation used only synthetic records and technical observations. Volkan Tunali confirmed in written feedback that ethical approval was unnecessary for this synthetic-data approach. Agile documentation templates are blank and should be completed only from genuine records.
