const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { extract, fields } = require('../../docs/intake-review/core.js');

const fixtures = [];
for (let index = 0; index < 8; index++) {
  const id = 'PR-' + String(index + 1100);
  const supplier = ['Atlas Tools', 'Boreal Supply', 'Orchard Paper', 'Nova Parts'][index % 4];
  const amount = 110 + index * 0.25;
  const currency = ['EUR', 'USD', 'RUB'][index % 3];
  const values = { requestId: id, supplier, amount, currency };
  const prefix = 'Request ID: ' + id + '\nSupplier: ' + supplier + '\n';
  const clean = prefix + 'Amount: ' + amount + '\nCurrency: ' + currency;
  fixtures.push(
    { type: 'clean', text: clean, values, review: false },
    { type: 'missing amount', text: prefix + 'Currency: ' + currency, values: { ...values, amount: null }, review: true },
    { type: 'duplicate supplier', text: clean + '\nSupplier: Other', values: { ...values, supplier: null }, review: true },
    { type: 'unknown currency', text: clean.replace('Currency: ' + currency, 'Currency: XYZ'),
      values: { ...values, currency: 'XYZ' }, review: true }
  );
}

const totals = Object.fromEntries(fields.map(field => [field, 0]));
const times = [];
let correctlyRouted = 0;
let reviewed = 0;
for (const fixture of fixtures) {
  const start = performance.now();
  const outcome = extract(fixture.text);
  times.push(performance.now() - start);
  for (const field of fields) totals[field] += Number(outcome.values[field] === fixture.values[field]);
  correctlyRouted += Number((outcome.status === 'review') === fixture.review);
  reviewed += Number(outcome.status === 'review');
}
times.sort((a, b) => a - b);
console.log(JSON.stringify({ cases: fixtures.length, correct_fields: totals, correctly_routed: correctlyRouted,
  manual_review: reviewed, p95_extraction_ms: Number(times[Math.ceil(times.length * 0.95) - 1].toFixed(3)) }, null, 2));
assert.equal(correctlyRouted, fixtures.length);
for (const score of Object.values(totals)) assert.equal(score, fixtures.length);
