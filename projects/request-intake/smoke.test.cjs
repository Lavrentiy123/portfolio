const { once } = require('node:events');
const test = require('node:test');
const assert = require('node:assert/strict');
const { application } = require('./server.cjs');
const { sample, exception } = require('../../docs/intake-review/core.js');

test('duplicate webhook requests and a concurrent manual review produce one final record', async t => {
  const server = application();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const send = async (path, body) => {
    const response = await fetch(base + path, body === undefined ? undefined : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    return { status: response.status, body: await response.json() };
  };
  const requests = '/api/requests';
  const delivery = { id: 'delivery-1', text: exception };
  const duplicates = await Promise.all([send(requests, delivery), send(requests, delivery)]);
  assert.deepEqual(duplicates.map(result => result.status).sort(), [200, 201]);
  assert.equal(duplicates[0].body.status, 'review');
  assert.equal((await send(requests, { ...delivery, text: sample })).status, 409);

  const approval = requests + '/delivery-1/approve';
  const fields = { requestId: 'PR-1043', supplier: 'Northgate Parts', amount: 125, currency: 'EUR' };
  assert.equal((await send(approval, { ...fields, supplier: {} })).status, 422);
  const results = await Promise.all([send(approval, fields), send(approval, { ...fields, amount: 130 })]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  const reviewed = (await send(requests + '/delivery-1')).body;
  assert.equal(reviewed.status, 'approved');
  assert.ok(reviewed.reviewed_at);
  assert.equal((await send(approval, { ...fields, amount: reviewed.amount })).status, 200);

  const clean = await send(requests, { id: 'delivery-2', text: sample });
  assert.equal(clean.body.status, 'approved');
  assert.equal((await send(requests + '/delivery-2/approve', fields)).status, 409);
  const stats = (await send('/api/metrics')).body;
  assert.deepEqual([stats.received, stats.awaiting_review, stats.approved_by_reviewer,
    stats.approved_by_rules], [2, 0, 1, 1]);
});
