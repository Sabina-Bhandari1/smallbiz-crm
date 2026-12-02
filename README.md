# SmallBiz CRM — MSc prototype

A working full-stack CRM prototype aligned to Sabina Bhandari's project specification: customer records, sales opportunities, task reminders, and basic reporting.

## Requirements
- Node.js 20+
- PostgreSQL 15+

## Start
1. Create a PostgreSQL database named `smallbizcrm`.
2. Copy `server/.env.example` to `server/.env`. Update `DATABASE_URL` and set `JWT_SECRET` to a unique random string of at least 24 characters.
3. In the project root run `npm install`.
4. Run `npm run db:push` to create the tables.
5. Run `npm run dev`.
6. Open `http://localhost:5173`.
7. Select **Create an account** and register using a test email and password (10+ characters).

The React development server proxies `/api` to Express on port 4000. Data persists in PostgreSQL. Each account can only access its own records.

## Scope
- Customer create/read/update/delete and search
- Sales opportunities with customer links and six pipeline stages
- Tasks with priorities, statuses, deadlines, and optional customer links
- Dashboard and reports based on persisted data
- Account registration and login
- Responsive design

## API
`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me`.
Authenticated routes: `GET/POST /api/customers`, `/api/opportunities`, `/api/tasks`; `PUT/DELETE /api/{resource}/:id`; `GET /api/summary`. Send `Authorization: Bearer <token>`.

## Academic evaluation
Do not claim usability testing or user research has happened until it has. Obtain ethics approval before collecting participant data. Use fictional data for demonstrations.

## Limitations and next steps
This is an academic prototype, not a production-ready SaaS product. Before public deployment, add automated tests, account recovery, HTTPS, secure cookie-based sessions, audit logging, monitoring, backups, deployment hardening, and stronger security review. In this prototype, the session token is stored in sessionStorage. The updated reports page uses a server-side overdue count across all incomplete tasks.

## Proposed Agile evidence
Maintain a dated backlog, sprint notes, risk register, and actual test evidence alongside implementation. Suggested sequence: setup, customers, sales, tasks, reports/integration/testing.

## Updated evaluation package
The original setup instructions still apply. On Windows PowerShell use `npm.cmd` if script execution is blocked. Set the correct PostgreSQL port (5433 if your existing installation uses it). The corrected example environment file contains one variable per line. Do not commit .env.

### Fictional data
The data folder contains linked CSV and JSON files: 100 customers, 150 opportunities, 200 tasks (450 records total), plus an Excel comparison workbook. All data are invented. Generate the same data again with `npm run data:generate`. The fixed reference date is 1 December 2026; the running dashboard uses the current UTC date, so set the workbook reference date to the date of your live comparison.

After npm install and db:push, set DEMO_EMAIL and DEMO_PASSWORD in server/.env, then run `npm run db:seed`. This creates a new demo account and never replaces an existing account. Sign in with those values.

### Automated rule tests
Run `npm test`. These cover calendar dates, empty records, closed sales exclusion, decimal totals, overdue counts beyond five, task completion and fixture integrity. The recorded output is in docs/unit-test-results.txt. These are business-rule unit checks, not full database/browser integration tests.

### Evaluation workflow
Open data/CRM_Spreadsheet_Baseline.xlsx in Excel or Calc, allow formula recalculation and copy observed CRM dashboard totals into the Comparison sheet. Record the test date and evidence. Do not report formula agreement or performance until actual comparisons are performed. For smaller scenarios, use a fresh database/workspace with consistent linked subsets and record the size. Record repeated elapsed-time measurements under a defined environment; do not infer performance from unit-test duration.

### Project management evidence
The docs directory contains blank forms for backlog, sprint commitments, burndown, defects, risks, retrospectives, functional checks and timing. Complete them from genuine records only. Do not backdate or invent historical sprints. The final evaluation uses synthetic records. See docs/VALIDATION.md for the scope confirmed by the tutor.

### Updated limitations
Overdue totals now count every incomplete task due before the current UTC date, independent of the five-item upcoming list. Date inputs are checked for valid calendar dates. The seed and selected reporting outputs were verified locally on macOS. See docs/VALIDATION.md for the observed comparison and remaining limitations. This remains an academic prototype.

## Tutor demo on Render

The root `render.yaml` defines a single web service for the React build and
Express API, plus a separate PostgreSQL database for synthetic records. Connect
this repository in Render and create a Blueprint from the `main` branch. Set
`DEMO_PASSWORD` to a new random password when prompted. Render generates
`JWT_SECRET` and supplies the database URL from the connected database.

The first startup creates the schema and seeds the workspace for
`tutor-demo@example.com`. Later startups reuse that workspace and preserve its
records. Public registration is disabled in this deployment. Keep the demo
password in Render's environment settings and share it privately with the
reviewer. Share the web service URL once login and the Reports page have been
checked in a private browser window.

The free database expires after 30 days. Confirm access through the marking
period before relying on the live link.
