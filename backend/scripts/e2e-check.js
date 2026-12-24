/**
 * Development-only end-to-end API verification.
 * Boots an in-memory MongoDB, starts the real Express server, and exercises
 * the whole API: auth, CRUD, ownership isolation, dashboard, analytics,
 * CSV export and budgets.
 *
 * Run with: npm run verify
 */
process.env.NODE_ENV = 'test';

const { MongoMemoryServer } = require('mongodb-memory-server');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 5099;
const BASE = `http://127.0.0.1:${PORT}/api`;

let passes = 0;
let failures = 0;

const check = (name, cond, extra = '') => {
  if (cond) {
    passes += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${name}${extra ? ' -> ' + extra : ''}`);
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const req = async (method, url, { token, body, raw = false } = {}) => {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  if (raw) return { status: res.status, text, headers: res.headers };
  let json = null;
  try { json = JSON.parse(text); } catch (_) { /* non-json */ }
  return { status: res.status, json, text, headers: res.headers };
};

const waitForServer = async () => {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch (_) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('Server did not start in time');
};

const main = async () => {
  console.log('Starting in-memory MongoDB...');
  const mongod = await MongoMemoryServer.create();
  const mongoUri = mongod.getUri();

  console.log('Starting API server...');
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env,
      MONGO_URI: mongoUri,
      JWT_SECRET: 'e2e-test-secret',
      JWT_EXPIRES_IN: '1h',
      PORT: String(PORT),
      CLIENT_URL: 'http://localhost:5173',
      NODE_ENV: 'test'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  server.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
  server.stderr.on('data', (d) => process.stderr.write(`[server] ${d}`));

  try {
    await waitForServer();

    // ---------- Auth ----------
    console.log('\n== Authentication ==');
    const stamp = Date.now();
    const emailA = `alice${stamp}@test.com`;
    const emailB = `bob${stamp}@test.com`;

    let r = await req('POST', '/auth/register', { body: { name: 'Alice', email: emailA, password: 'secret123' } });
    check('register returns 201 + token', r.status === 201 && !!r.json?.token);
    check('register response has no passwordHash', r.json && JSON.stringify(r.json.user).includes('passwordHash') === false);
    const tokenA = r.json?.token;

    r = await req('POST', '/auth/register', { body: { name: 'Alice', email: emailA, password: 'secret123' } });
    check('duplicate email returns 409', r.status === 409, `got ${r.status}`);

    r = await req('POST', '/auth/register', { body: { name: 'X', email: 'bad-email', password: '123' } });
    check('invalid registration returns 400', r.status === 400, `got ${r.status}`);

    r = await req('POST', '/auth/login', { body: { email: emailA, password: 'wrongpass' } });
    check('wrong password returns 401', r.status === 401, `got ${r.status}`);

    r = await req('POST', '/auth/login', { body: { email: emailA, password: 'secret123' } });
    check('login returns token', r.status === 200 && !!r.json?.token);
    const loginTokenA = r.json?.token;

    r = await req('GET', '/auth/me', { token: loginTokenA });
    check('GET /auth/me returns profile', r.status === 200 && r.json?.user?.email === emailA);
    check('/auth/me hides passwordHash', !JSON.stringify(r.json).includes('passwordHash'));

    r = await req('GET', '/auth/me');
    check('protected route without token returns 401', r.status === 401);
    r = await req('GET', '/auth/me', { token: 'not.a.jwt' });
    check('protected route with bad token returns 401', r.status === 401);

    r = await req('POST', '/auth/register', { body: { name: 'Bob', email: emailB, password: 'secret456' } });
    const tokenB = r.json?.token;
    check('second user registered', r.status === 201 && !!tokenB);

    // ---------- Expenses CRUD ----------
    console.log('\n== Expenses CRUD ==');
    const today = new Date();
    const iso = (d) => new Date(d).toISOString();
    const daysAgo = (n) => iso(today.getTime() - n * 24 * 60 * 60 * 1000);

    r = await req('POST', '/expenses', {
      token: tokenA,
      body: { title: 'Campus lunch', amount: 120.5, category: 'Food', date: daysAgo(0), note: 'with friends' }
    });
    check('create expense returns 201', r.status === 201 && r.json?.expense?._id);
    const expense1Id = r.json?.expense?._id;
    check('expense has timestamps', !!r.json?.expense?.createdAt && !!r.json?.expense?.updatedAt);

    r = await req('POST', '/expenses', { token: tokenA, body: { title: 'Bad', amount: -5, category: 'Food', date: daysAgo(1) } });
    check('negative amount returns 400', r.status === 400, `got ${r.status}`);
    r = await req('POST', '/expenses', { token: tokenA, body: { title: 'Bad', amount: 10, category: 'Nope', date: daysAgo(1) } });
    check('invalid category returns 400', r.status === 400, `got ${r.status}`);
    r = await req('POST', '/expenses', { token: tokenA, body: { amount: 10, category: 'Food', date: daysAgo(1) } });
    check('missing title returns 400', r.status === 400, `got ${r.status}`);
    r = await req('POST', '/expenses', { token: tokenA, body: { title: 'No date expense', amount: 10, category: 'Food' } });
    check('missing date returns 400', r.status === 400, `got ${r.status}`);

    // Deterministic dataset for analytics checks
    const fixtures = [
      { title: 'Grocery run', amount: 800, category: 'Groceries', date: daysAgo(2), note: 'weekly vegetables' },
      { title: 'Bus pass', amount: 300, category: 'Transport', date: daysAgo(3), note: '' },
      { title: 'Netflix', amount: 499, category: 'Entertainment', date: daysAgo(5), note: 'subscription' },
      { title: 'Textbook', amount: 1250, category: 'Education', date: daysAgo(8), note: 'DBMS book' },
      { title: 'Pizza night', amount: 650, category: 'Food', date: daysAgo(1), note: 'party' },
      { title: 'Pharmacy', amount: 220, category: 'Healthcare', date: daysAgo(4), note: '' },
      { title: 'Old jacket', amount: 1500, category: 'Shopping', date: daysAgo(40), note: 'last month' }
    ];
    for (const f of fixtures) {
      const created = await req('POST', '/expenses', { token: tokenA, body: f });
      if (created.status !== 201) { check(`fixture created (${f.title})`, false, `got ${created.status}`); }
    }
    check('fixture expenses created', true);

    const expectedTotal = Number((120.5 + fixtures.reduce((s, f) => s + f.amount, 0)).toFixed(2));
    const expectedCount = 1 + fixtures.length;

    r = await req('GET', '/expenses', { token: tokenA });
    check('list expenses returns all own records', r.status === 200 && r.json?.pagination?.total === expectedCount,
      `total=${r.json?.pagination?.total} expected=${expectedCount}`);

    r = await req('GET', '/expenses?search=grocery', { token: tokenA });
    check('search by title works', r.status === 200 && r.json?.expenses?.length === 1 && r.json.expenses[0].title === 'Grocery run');

    r = await req('GET', '/expenses?search=vegetables', { token: tokenA });
    check('search by note works', r.status === 200 && r.json?.expenses?.length === 1);

    r = await req('GET', '/expenses?category=Food', { token: tokenA });
    check('category filter works', r.status === 200 && r.json?.pagination?.total === 2, `got ${r.json?.pagination?.total}`);

    const from = daysAgo(6);
    r = await req('GET', `/expenses?from=${encodeURIComponent(from)}`, { token: tokenA });
    check('date-range filter works', r.status === 200 && r.json?.pagination?.total === 6, `got ${r.json?.pagination?.total}`);

    r = await req('GET', '/expenses?sort=amount&order=asc', { token: tokenA });
    const amounts = (r.json?.expenses || []).map((e) => e.amount);
    check('sort by amount asc works', r.status === 200 && amounts.every((v, i) => i === 0 || amounts[i - 1] <= v));

    r = await req('GET', '/expenses?sort=amount&order=asc&limit=3&page=2', { token: tokenA });
    check('pagination works', r.status === 200 && r.json?.expenses?.length === 3 && r.json?.pagination?.page === 2 && r.json?.pagination?.totalPages === 3,
      JSON.stringify(r.json?.pagination));

    r = await req('GET', `/expenses/${expense1Id}`, { token: tokenA });
    check('get single expense works', r.status === 200 && r.json?.expense?.title === 'Campus lunch');

    r = await req('PUT', `/expenses/${expense1Id}`, { token: tokenA, body: { title: 'Campus lunch (edit)', amount: 150.75 } });
    check('update own expense works', r.status === 200 && r.json?.expense?.title === 'Campus lunch (edit)' && r.json?.expense?.amount === 150.75);

    r = await req('GET', `/expenses/${expense1Id}`, { token: tokenA });
    const updatedAmount = r.json?.expense?.amount;
    check('update persists to database', updatedAmount === 150.75, `got ${updatedAmount}`);

    r = await req('PUT', `/expenses/${expense1Id}`, { token: tokenA, body: { amount: -1 } });
    check('update with invalid amount returns 400', r.status === 400, `got ${r.status}`);

    // ---------- Ownership isolation ----------
    console.log('\n== Ownership isolation ==');
    r = await req('GET', '/expenses', { token: tokenB });
    check('user B sees zero expenses', r.status === 200 && r.json?.pagination?.total === 0, `got ${r.json?.pagination?.total}`);

    r = await req('GET', `/expenses/${expense1Id}`, { token: tokenB });
    check("user B cannot read user A's expense", r.status === 404, `got ${r.status}`);
    r = await req('PUT', `/expenses/${expense1Id}`, { token: tokenB, body: { amount: 1 } });
    check("user B cannot update user A's expense", r.status === 404, `got ${r.status}`);
    r = await req('DELETE', `/expenses/${expense1Id}`, { token: tokenB });
    check("user B cannot delete user A's expense", r.status === 404, `got ${r.status}`);
    r = await req('GET', `/expenses/${expense1Id}`, { token: tokenA });
    check("user A's expense still intact", r.status === 200);

    // ---------- Dashboard ----------
    console.log('\n== Dashboard summary ==');
    r = await req('GET', '/dashboard/summary', { token: tokenA });
    const totalWithEdit = Number((expectedTotal - 120.5 + 150.75).toFixed(2));
    check('summary total matches records', r.status === 200 && Math.abs(r.json?.totalExpenses - totalWithEdit) < 0.01,
      `api=${r.json?.totalExpenses} expected=${totalWithEdit}`);
    check('summary transaction count matches', r.json?.transactionCount === expectedCount, `api=${r.json?.transactionCount} expected=${expectedCount}`);
    check('summary has today + current month figures', typeof r.json?.today?.total === 'number' && typeof r.json?.currentMonth?.total === 'number');
    check('summary highest category is Shopping', r.json?.highestCategory?.category === 'Shopping', `got ${r.json?.highestCategory?.category}`);
    check('summary has recent transactions', Array.isArray(r.json?.recentTransactions) && r.json.recentTransactions.length > 0);
    check('summary byCategory sums to total',
      Math.abs(r.json.byCategory.reduce((s, c) => s + c.total, 0) - totalWithEdit) < 0.01);

    r = await req('GET', '/dashboard/summary', { token: tokenB });
    check("summary is scoped per user (B's total is 0)", r.status === 200 && r.json?.totalExpenses === 0);

    // ---------- Analytics ----------
    console.log('\n== Analytics ==');
    r = await req('GET', '/analytics/category', { token: tokenA });
    check('category breakdown works', r.status === 200 && r.json?.categories?.length > 0);
    check('category percentages sum ~100', Math.abs(r.json.categories.reduce((s, c) => s + c.percentage, 0) - 100) < 0.5,
      `sum=${r.json.categories.reduce((s, c) => s + c.percentage, 0)}`);

    for (const g of ['daily', 'weekly', 'monthly']) {
      r = await req('GET', `/analytics/trends?granularity=${g}`, { token: tokenA });
      check(`trends (${g}) returns series`, r.status === 200 && Array.isArray(r.json?.series) && r.json.series.length > 0,
        `len=${r.json?.series?.length}`);
    }
    r = await req('GET', '/analytics/trends?granularity=bogus', { token: tokenA });
    check('invalid granularity returns 400', r.status === 400, `got ${r.status}`);

    r = await req('GET', '/analytics/reports', { token: tokenA });
    check('report totals match records', r.status === 200 && Math.abs(r.json?.total - totalWithEdit) < 0.01,
      `api=${r.json?.total}`);
    check('report has monthly comparison', Array.isArray(r.json?.monthly) && r.json.monthly.length >= 2);
    check('report has top categories', Array.isArray(r.json?.topCategories) && r.json.topCategories.length > 0);

    // ---------- CSV export ----------
    console.log('\n== CSV export ==');
    r = await req('GET', '/analytics/export', { token: tokenA, raw: true });
    const lines = r.text.trim().split('\r\n');
    check('export returns CSV content type', (r.headers.get('content-type') || '').includes('text/csv'), r.headers.get('content-type'));
    check('export has attachment header', (r.headers.get('content-disposition') || '').includes('attachment'));
    check('export has header + all rows', lines.length === expectedCount + 1, `lines=${lines.length} expected=${expectedCount + 1}`);
    check('export header fields correct', lines[0] === 'Title,Amount,Category,Date,Note,Created At,Updated At', lines[0]);

    r = await req('GET', '/analytics/export?category=Food', { token: tokenA, raw: true });
    const foodLines = r.text.trim().split('\r\n');
    check('export honours filters', foodLines.length === 3, `lines=${foodLines.length} expected=3`);

    // ---------- Budgets ----------
    console.log('\n== Budgets ==');
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    r = await req('POST', '/budgets', {
      token: tokenA,
      body: { month, year, totalBudget: 5000, categoryBudgets: { Food: 2000, Transport: 1000, Bogus: 500 } }
    });
    check('create budget returns 201', r.status === 201, `got ${r.status} ${JSON.stringify(r.json)}`);
    check('unknown category budgets are stripped', r.json?.budget && !Object.keys(r.json.budget.categoryBudgets || {}).includes('Bogus'));
    const budgetId = r.json?.budget?._id;

    r = await req('POST', '/budgets', { token: tokenA, body: { month, year, totalBudget: 100 } });
    check('duplicate budget returns 409', r.status === 409, `got ${r.status}`);

    r = await req('GET', `/budgets?month=${month}&year=${year}`, { token: tokenA });
    const budget = r.json?.budgets?.[0];
    check('GET budgets returns enriched budget', r.status === 200 && !!budget);
    const foodBudgetStatus = budget?.categoryStatus?.find((c) => c.category === 'Food');
    check('budget status shows real spending', foodBudgetStatus && Math.abs(foodBudgetStatus.spent - 800.75) < 0.01,
      `spent=${foodBudgetStatus?.spent} expected=800.75`);
    check('budget percentUsed computed', typeof budget?.percentUsed === 'number');
    check('budget spending summary present', typeof r.json?.spending?.totalSpent === 'number');

    r = await req('PUT', `/budgets/${budgetId}`, { token: tokenA, body: { totalBudget: 9000 } });
    check('update budget works', r.status === 200 && r.json?.budget?.totalBudget === 9000);

    r = await req('PUT', `/budgets/${budgetId}`, { token: tokenB, body: { totalBudget: 1 } });
    check("user B cannot update user A's budget", r.status === 404, `got ${r.status}`);
    r = await req('DELETE', `/budgets/${budgetId}`, { token: tokenB });
    check("user B cannot delete user A's budget", r.status === 404, `got ${r.status}`);

    // ---------- Delete flow ----------
    console.log('\n== Delete ==');
    r = await req('GET', '/expenses?search=Netflix', { token: tokenA });
    const netflixId = r.json?.expenses?.[0]?._id;
    r = await req('DELETE', `/expenses/${netflixId}`, { token: tokenA });
    check('delete own expense works', r.status === 200, `got ${r.status}`);
    r = await req('GET', `/expenses/${netflixId}`, { token: tokenA });
    check('deleted expense returns 404', r.status === 404, `got ${r.status}`);

    r = await req('DELETE', `/budgets/${budgetId}`, { token: tokenA });
    check('delete own budget works', r.status === 200, `got ${r.status}`);

    r = await req('GET', '/expenses/not-a-valid-id', { token: tokenA });
    check('malformed id returns 400', r.status === 400, `got ${r.status}`);

    r = await req('GET', '/no/such/route', { token: tokenA });
    check('unknown route returns 404 JSON', r.status === 404 && r.json?.success === false);
  } finally {
    console.log(`\n===== ${passes} passed, ${failures} failed =====`);
    server.kill('SIGTERM');
    await mongod.stop();
  }

  process.exit(failures > 0 ? 1 : 0);
};

main().catch((err) => {
  console.error('Verification crashed:', err);
  process.exit(1);
});
