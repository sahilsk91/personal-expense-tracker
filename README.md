# SpendWise — Personal Expense Tracker

A complete, modern, responsive full-stack expense tracker built for an academic
(final-year / college project) demonstration.

**Stack (as required):** React.js + HTML5/CSS3/JavaScript · Node.js + Express.js ·
MongoDB + Mongoose · Axios · Chart.js (react-chartjs-2) · bcrypt.js + JWT · React Router.

```
personal-expense-tracker/
├── backend/      Express + Mongoose REST API
│   ├── config/       DB connection
│   ├── models/       User, Expense, Budget
│   ├── controllers/  auth, expenses, dashboard, analytics, budgets
│   ├── routes/       /api/auth, /api/expenses, /api/dashboard, /api/analytics, /api/budgets
│   ├── middleware/   JWT auth, rate limiting, validation, central error handler
│   ├── services/     analytics aggregations, CSV builder
│   ├── utils/        categories, JWT signing, AppError
│   ├── seed/         dev-only seed script
│   ├── scripts/      dev-only E2E API verification + in-memory MongoDB helper
│   └── server.js
└── frontend/     React (Vite)
    ├── src/components/  tables, forms, charts wrappers, modals, pagination…
    ├── src/pages/       landing, login, register, dashboard, expenses,
    │                    add-expense, analytics, budget, profile, settings, 404
    ├── src/layouts/     dashboard shell (sidebar + topbar), auth layout
    ├── src/services/    axios instance + per-domain API services
    ├── src/hooks/       useDebounce, useDocumentTitle
    ├── src/context/     AuthContext (JWT session), ThemeContext (light/dark)
    ├── src/utils/       categories, formatters, validators, Chart.js setup
    └── src/styles/      design system (theme, global, layout, pages)
```

## 1. Prerequisites

- **Node.js ≥ 18** (tested on Node 24)
- **MongoDB ≥ 6** running locally, **or** a free MongoDB Atlas cluster

## 2. Install dependencies

```bash
cd backend  && npm install
cd ../frontend && npm install
```

## 3. Configure environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

| Variable        | Meaning                                              |
|-----------------|------------------------------------------------------|
| `PORT`          | API port (default `5000`)                            |
| `MONGO_URI`     | `mongodb://127.0.0.1:27017/expense_tracker` or your Atlas SRV URI |
| `JWT_SECRET`    | Long random string — e.g. `openssl rand -hex 32`     |
| `JWT_EXPIRES_IN`| Token lifetime (default `7d`)                        |
| `CLIENT_URL`    | Frontend origin(s), comma separated (default `http://localhost:5173`) |

The frontend needs no configuration for local development: `VITE_API_URL` defaults
to `/api` and the Vite dev server proxies it to `http://localhost:5000`
(see `frontend/vite.config.js` and `frontend/.env.example`).

## 4. Run the application

Terminal 1 — backend:

```bash
cd backend
npm run dev          # or: npm start
```

Terminal 2 — frontend:

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173**, register an account, and start adding expenses.

### Optional: demo data

```bash
cd backend
npm run seed
```

Creates the demo account **demo@demo.com / demo1234** with ~90 days of sample
expenses and a current-month budget.

### Optional: run without installing MongoDB

```bash
cd backend
npm install          # includes the devDependency mongodb-memory-server
node scripts/mongo-dev.js
# prints: MONGO_URI=mongodb://127.0.0.1:<port>/expense_tracker
MONGO_URI=<that URI> npm run seed
MONGO_URI=<that URI> npm run dev
```

An in-memory MongoDB is started for you — ideal for demos on a college machine.
Data lives in RAM, so it disappears when `mongo-dev.js` stops; use a real
MongoDB/Atlas for persistence across restarts.

## 5. Verify the backend (development-only test suite)

```bash
cd backend
npm run verify
```

This boots an in-memory MongoDB, starts the real Express server and runs 70 API
checks: registration/login, bcrypt hashing, JWT protection, expense CRUD,
server-side validation, **cross-user isolation**, dashboard totals vs database
records, category/trend/report analytics, CSV export contents, and budget CRUD
with real spending figures.

## API reference

Base URL: `http://localhost:5000/api` · Protected routes need
`Authorization: Bearer <token>`.

### Auth
| Method | Path                    | Body                                | Returns |
|--------|-------------------------|-------------------------------------|---------|
| POST   | `/auth/register`        | `{name, email, password}`           | `201 {token, user}` |
| POST   | `/auth/login`           | `{email, password}`                 | `200 {token, user}` |
| GET    | `/auth/me`              | —                                   | `200 {user}` |

### Expenses (protected)
| Method | Path | Query / Body |
|--------|------|--------------|
| POST   | `/expenses` | `{title, amount, category, date, note?}` |
| GET    | `/expenses` | `?search=&category=&from=&to=&sort=date\|amount\|createdAt&order=asc\|desc&page=&limit=` |
| GET    | `/expenses/:id` | — |
| PUT    | `/expenses/:id` | any subset of the create body |
| DELETE | `/expenses/:id` | — |

### Dashboard & analytics (protected)
| Method | Path | Query |
|--------|------|-------|
| GET | `/dashboard/summary` | `?from=&to=&category=` → totals, today, this month, avg/day, top category, recent |
| GET | `/analytics/category` | `?from=&to=` → breakdown with percentages |
| GET | `/analytics/trends` | `?from=&to=&granularity=daily\|weekly\|monthly` → zero-filled series |
| GET | `/analytics/reports` | `?from=&to=` → monthly comparison, top categories, highest day |
| GET | `/analytics/export` | same filters → CSV download |

### Budgets (protected)
| Method | Path | Body |
|--------|------|------|
| GET    | `/budgets?month=&year=` | — (returns budgets enriched with real spending) |
| POST   | `/budgets` | `{month, year, totalBudget, categoryBudgets}` |
| PUT    | `/budgets/:id` | any subset |
| DELETE | `/budgets/:id` | — |

Categories: Food, Transport, Shopping, Education, Bills & Utilities, Healthcare,
Entertainment, Travel, Groceries, Other.

## Security measures

- Passwords hashed with **bcrypt** (10 salt rounds) — plaintext never stored or returned
- **JWT** verification on every protected route; identity always taken from the
  verified token, never from the request body
- Every query filtered by the authenticated `userId`, so users can only ever see
  and modify their own records (verified by the test suite)
- Server-side validation (express-validator + Mongoose) in addition to client-side
- Rate limiting on `/api/auth/*` (30 requests / 15 min / IP)
- Helmet security headers, CORS restricted to `CLIENT_URL`
- Request body size limit, safe generic auth errors ("Invalid email or password"),
  centralized error handler that hides stack traces in production
- Secrets only in `.env` (git-ignored; `.env.example` committed without values)

> Note on sessions: the JWT is stored in `localStorage` for persistent login on the
> same device. For a public production deployment you would move it to an
> `httpOnly` cookie; the API change is small (read the cookie instead of the header).

## Features checklist

- ✅ Registration / login / logout, persistent session, profile page
- ✅ Expense CRUD with title, amount, category, date, note + timestamps + userId
- ✅ Search (title & note), category filter, date-range filter, sorting, pagination
- ✅ Dashboard: total, this month, today, transaction count, avg/day, top category,
  recent transactions, doughnut + bar + line charts, date/category filters, quick add
- ✅ Analytics: category breakdown, daily/weekly/monthly trends, monthly comparison,
  highest day, custom ranges, CSV export honouring active filters
- ✅ Budgets: overall + per-category monthly limits, usage %, progress bars,
  near-limit and overspend warnings, monthly summary
- ✅ Light/dark theme, responsive layout (sidebar → drawer + bottom nav on mobile),
  toasts, loading skeletons, empty states, delete confirmation dialog
- ✅ Real data everywhere — every figure is aggregated from MongoDB records

## Troubleshooting

- **`MongoNetworkError` on start** → MongoDB is not running, or `MONGO_URI` is wrong.
- **401s right after login** → `JWT_SECRET` changed between restarts; log in again.
- **CORS errors in the browser** → keep the frontend on `http://localhost:5173`
  (the Vite proxy avoids CORS entirely) or add its origin to `CLIENT_URL`.
