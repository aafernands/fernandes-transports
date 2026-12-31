'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const StatementImport = require('../business/statement-import.js');

test('parses Bank of America synthetic statement with Dec/Jan span, multi-line descriptions, checks, purchase dates, and reconciliation', () => {
  const bofaPages = [
    [
      'Bank of America',
      'Business Advantage Checking',
      'for December 15, 2025 to January 14, 2026',
      'Account number: 0000 1234 5678',
      'Account summary',
      'Beginning balance on December 15, 2025   $1,000.00',
      'Deposits and other additions   450.00',
      'Withdrawals and other subtractions   -185.50',
      'Checks   -120.00',
      'Service fees   -15.00',
      'Ending balance on January 14, 2026   $1,129.50',
      'Deposits and other additions',
      'Date  Description  Amount',
      '12/28/25  DOORDASH INC DES:PAYOUT ID:998877  250.00',
      'INDN:FERNANDES TRANSPORTS CO ID:123456',
      '01/06  SHIPT PAYOUT DIRECT DEP  200.00',
      'Total deposits and other additions  $450.00',
    ],
    [
      'Page 2 of 2',
      'Withdrawals and other subtractions',
      'Date  Description  Amount',
      '12/30  CHECKCARD 1229 SHELL OIL 57442100 NEWARK NJ  -45.50',
      'CARD 5678',
      '01/08/26  AUTOZONE #1044 PARTS  -140.00',
      'Total withdrawals and other subtractions  -$185.50',
      'Checks',
      'Date  Check #  Amount  Date  Check #  Amount',
      '01/05/26  1042*  -70.00   01/10/26  1043  -50.00',
      'Total checks  -$120.00',
      'Service fees',
      '01/14/26  Monthly Maintenance Fee  -15.00',
      'Total service fees  -$15.00',
    ],
  ];

  const out = StatementImport.parseStatementPages(bofaPages, { fileName: 'bofa-jan-2026.pdf' });
  assert.equal(out.bankFormat, 'bofa');
  assert.equal(out.accountLast4, '5678');
  assert.deepEqual(out.statementPeriod, { start: '2025-12-15', end: '2026-01-14' });
  assert.equal(out.rows.length, 7);

  // Dec/Jan year inference
  assert.equal(out.rows[0].date, '2025-12-28');
  assert.equal(out.rows[0].amountCents, 25000);
  assert.match(out.rows[0].description, /DOORDASH INC.*FERNANDES TRANSPORTS/);
  assert.equal(out.rows[1].date, '2026-01-06');
  assert.equal(out.rows[1].amountCents, 20000);

  // Purchase date extracted from CHECKCARD 1229
  assert.equal(out.rows[2].date, '2025-12-30');
  assert.equal(out.rows[2].authorizedDate, '2025-12-29');
  assert.equal(out.rows[2].amountCents, -4550);
  assert.match(out.rows[2].description, /SHELL OIL.*CARD 5678/);

  // Two-column checks
  assert.equal(out.rows[4].checkNumber, '1042');
  assert.equal(out.rows[4].amountCents, -7000);
  assert.equal(out.rows[5].checkNumber, '1043');
  assert.equal(out.rows[5].amountCents, -5000);

  // Service fee
  assert.equal(out.rows[6].amountCents, -1500);

  // Reconciliation: 1000.00 + 450.00 - 185.50 - 120.00 - 15.00 = 1129.50
  assert.equal(out.reconciliation.hasBalances, true);
  assert.equal(out.reconciliation.reconciled, true);
  assert.equal(out.reconciliation.differenceCents, 0);
});

test('parses Capital One synthetic statement with Mon DD dates, running balance sign inference, and checks', () => {
  const capOnePages = [
    [
      'Capital One',
      '360 Business Checking',
      'Statement Period: Jan 1, 2026 - Jan 31, 2026',
      'Account ending in 8842',
      'Opening Balance   $2,000.00',
      'Ending Balance   $2,215.25',
      'Transactions',
      'DATE  DESCRIPTION  CATEGORY  AMOUNT  BALANCE',
      'Jan 03  LYFT EXPRESS PAY  Credit  $320.00  $2,320.00',
      'Jan 09  EXXONMOBIL STATION  Debit  $54.75  $2,265.25',
      'MEMO: FUEL PURCHASE',
      'Jan 18  Check #201  -$50.00  $2,215.25',
    ],
  ];

  const out = StatementImport.parseStatementPages(capOnePages, { fileName: 'capone-jan-2026.pdf' });
  assert.equal(out.bankFormat, 'capital-one');
  assert.equal(out.accountLast4, '8842');
  assert.deepEqual(out.statementPeriod, { start: '2026-01-01', end: '2026-01-31' });
  assert.equal(out.rows.length, 3);
  assert.equal(out.rows[0].amountCents, 32000);
  assert.equal(out.rows[1].amountCents, -5475);
  assert.match(out.rows[1].description, /EXXONMOBIL.*FUEL PURCHASE/);
  assert.equal(out.rows[2].checkNumber, '201');
  assert.equal(out.rows[2].amountCents, -5000);
  assert.equal(out.reconciliation.reconciled, true);
});

test('generic parser handles positioned pdf.js text items and flags reconciliation mismatch', () => {
  const positionedPage = [
    { str: 'First Community Bank', x: 40, y: 760, width: 120 },
    { str: 'Statement Period: 02/01/2026 - 02/28/2026', x: 40, y: 740, width: 200 },
    { str: 'Acct # ****3319', x: 40, y: 720, width: 90 },
    { str: 'Beginning Balance', x: 40, y: 690, width: 90 },
    { str: '$500.00', x: 450, y: 690, width: 50 },
    { str: 'Ending Balance', x: 40, y: 670, width: 80 },
    { str: '$650.00', x: 450, y: 670, width: 50 }, // Deliberate $50 mismatch (actual net is +$100)
    { str: 'Account Activity', x: 40, y: 640, width: 90 },
    { str: '02/05/2026', x: 40, y: 615, width: 55 },
    { str: 'ROADIE PAYOUT DEPOSIT', x: 115, y: 615, width: 130 },
    { str: '125.00', x: 380, y: 615, width: 40 },
    { str: '625.00', x: 450, y: 615, width: 40 },
    { str: '02/14/2026', x: 40, y: 595, width: 55 },
    { str: 'TIRE SHOP REPAIR', x: 115, y: 595, width: 110 },
    { str: '25.00', x: 380, y: 595, width: 35 },
    { str: '600.00', x: 450, y: 595, width: 40 },
  ];

  const out = StatementImport.parseStatementPages([positionedPage], { fileName: 'generic-feb.pdf' });
  assert.equal(out.bankFormat, 'generic');
  assert.equal(out.accountLast4, '3319');
  assert.equal(out.rows.length, 2);
  assert.equal(out.rows[0].amountCents, 12500);
  assert.equal(out.rows[1].amountCents, -2500);
  assert.equal(out.reconciliation.hasBalances, true);
  assert.equal(out.reconciliation.reconciled, false);
  assert.equal(out.reconciliation.differenceCents, 5000);
});

test('rejects scanned image-only PDFs with no extractable text', () => {
  assert.throws(
    () => StatementImport.parseStatementPages([[]], { fileName: 'scan.pdf' }),
    /scanned image with no readable text/i
  );
});

test('P&L UI labels Statement import months, renders Imported bank statements with Remove import, and clears state on logout', () => {
  const dashSource = fs.readFileSync(path.join(__dirname, '../business/dashboard.js'), 'utf8');
  const listeners = new Map();
  const makeEl = () => ({
    innerHTML: '', textContent: '', value: '', open: false, dataset: {},
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {}, showModal: () => {}, close: () => {},
  });
  const byId = new Map();
  const doc = {
    getElementById: (id) => { if (!byId.has(id)) byId.set(id, makeEl()); return byId.get(id); },
    addEventListener: (t, fn) => { const arr = listeners.get(t) || []; arr.push(fn); listeners.set(t, arr); },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const win = {
    location: { hash: '#profit', search: '' },
    scrollTo: () => {},
    addEventListener: (t, fn) => { const arr = listeners.get('win:' + t) || []; arr.push(fn); listeners.set('win:' + t, arr); },
    dispatchEvent: () => {},
    CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class Event { constructor(t) { this.type = t; } },
  };
  const ctx = vm.createContext({
    window: win, document: doc, location: win.location,
    CustomEvent: win.CustomEvent, Event: win.Event,
    StatementImport, setTimeout: () => 0, confirm: () => true,
  });
  vm.runInContext(dashSource, ctx);

  const authDispatch = (detail) => {
    for (const fn of listeners.get('win:business-state') || []) fn({ detail });
  };

  authDispatch({
    status: 'ready',
    month: '2026-01',
    data: {
      month: '2026-01',
      complete: true,
      cashTotal: 100000,
      reserveTotal: 20000,
      accounts: [{ name: 'Operations Checking', institution: 'Bank of America', role: 'business', currency: 'USD', cash: true, available: 1000, current: 1000, accountKey: 'a'.repeat(64), last4: '5678' }],
      statementImports: [{ statementKey: 'b'.repeat(64), accountName: 'Operations Checking', institution: 'Bank of America', periodStart: '2026-01-01', periodEnd: '2026-01-31', rowCount: 7, bankFormat: 'bofa', reconciled: true }],
      annual: {
        year: '2026', through: '2026-12-30', available: true, complete: false,
        coverage: [{ name: 'Operations Checking', institution: 'Bank of America', from: '2026-10-01', through: '2026-12-30', statementPeriods: [{ from: '2026-01-01', through: '2026-01-31' }] }],
        periods: [
          { month: '2026-01', available: true, future: false, complete: true, coverageSource: 'statement', revenue: 45000, operating: 20000, result: 25000 },
          { month: '2026-02', available: false, future: false, complete: false, coverageSource: 'none', revenue: null, operating: null, result: null },
        ],
        report: { income: [], expenses: [], revenue: 45000, operating: 20000, result: 25000, ownerIn: 0, ownerOut: 0, tax: 0, debt: 0, credits: 0, reserveIn: 0, reserveOut: 0, reviewIn: 0, reviewOut: 0, pending: 0 },
      },
      report: { income: [], expenses: [], revenue: 45000, operating: 20000, result: 25000, ownerIn: 0, ownerOut: 0, tax: 0, debt: 0, credits: 0, reserveIn: 0, reserveOut: 0, reviewIn: 0, reviewOut: 0, pending: 0 },
      transactions: [],
    },
  });

  const html = vm.runInContext('profitReport()', ctx);
  assert.match(html, /Upload bank statements/);
  assert.match(html, /Statement import/);
  assert.match(html, /Imported bank statements/);
  assert.match(html, /Remove import/);
  assert.equal(vm.runInContext("matchAccountKeyByLast4('5678')", ctx), 'a'.repeat(64));

  // Open panel, add an item, then sign out -> state must clear completely
  vm.runInContext("statementOpen = true; statementQueue = [{ id: 's1' }];", ctx);
  authDispatch({ status: 'signedOut', month: '2026-01', data: null });
  assert.equal(vm.runInContext('statementOpen', ctx), false);
  assert.equal(vm.runInContext('statementQueue.length', ctx), 0);
});

test('P&L shows unclassified outflows openly with a link to Activity review', () => {
  const dashSource = fs.readFileSync(path.join(__dirname, '../business/dashboard.js'), 'utf8');
  assert.match(dashSource, /r\.reviewOut>0\?'<p class="report-note unclassified-note"><strong>Unclassified outflows: '/);
  assert.match(dashSource, /metrics\+unclassified\+/);
  assert.match(dashSource, /href="#transactions">Review them in Activity/);
  const html = fs.readFileSync(path.join(__dirname, '../business/index.html'), 'utf8');
  assert.match(html, /dashboard\.js\?v=20261230-statement-expenses/);
});
