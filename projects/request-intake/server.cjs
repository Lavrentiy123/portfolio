const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { extract, resolve } = require('../../docs/intake-review/core.js');

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function jsonBody(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] ?? '')) {
    request.resume();
    throw new RequestError(415, 'Use application/json.');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 65536) {
      request.resume();
      throw new RequestError(413, 'Request exceeds 64 KiB.');
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    // Both malformed JSON and a non-object body get the same response.
  }
  throw new RequestError(400, 'Expected a JSON object.');
}

function application(databasePath = ':memory:') {
  const db = new DatabaseSync(databasePath);
  db.exec(readFileSync(join(__dirname, 'schema.sql'), 'utf8'));
  const get = db.prepare('SELECT * FROM requests WHERE id = ?');
  const insert = db.prepare(`INSERT INTO requests
    (id, source_hash, request_id, supplier, amount, currency, issues, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`);
  const approve = db.prepare(`UPDATE requests SET request_id=?, supplier=?, amount=?, currency=?,
    issues='[]', status='approved', reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id=? AND status='review'`);
  const metrics = db.prepare('SELECT * FROM intake_metrics');

  function record(row) {
    if (!row) throw new RequestError(404, 'Request not found.');
    const { source_hash, issues, ...visible } = row;
    return { ...visible, issues: JSON.parse(issues) };
  }

  async function route(request) {
    const path = new URL(request.url, 'http://localhost').pathname;
    const matched = /^\/api\/requests\/([a-zA-Z0-9_-]{1,80})(\/approve)?$/.exec(path);
    if (request.method === 'POST' && path === '/api/requests') {
      const { id, text } = await jsonBody(request);
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
          typeof text !== 'string' || !text.trim() || text.length > 12000) {
        throw new RequestError(400, 'Provide a delivery ID and 1–12000 characters of request text.');
      }
      const source = text.trim().replace(/\r\n/g, '\n');
      const hash = createHash('sha256').update(source).digest('hex');
      const { values, issues, status } = extract(source);
      const result = insert.run(id, hash, values.requestId, values.supplier,
        typeof values.amount === 'number' ? values.amount : null, values.currency, JSON.stringify(issues), status);
      const row = get.get(id);
      if (row.source_hash !== hash) throw new RequestError(409, 'Delivery ID already belongs to different content.');
      return [result.changes ? 201 : 200, record(row)];
    }
    if (request.method === 'POST' && matched?.[2]) {
      const id = matched[1];
      const current = record(get.get(id));
      const { values, issues } = resolve(await jsonBody(request));
      if (issues.length) return [422, { issues }];
      if (current.status === 'approved' && !current.reviewed_at) {
        throw new RequestError(409, 'Already approved by rules.');
      }
      const result = approve.run(values.requestId, values.supplier, values.amount, values.currency, id);
      const saved = get.get(id);
      const unchanged = saved.reviewed_at && saved.request_id === values.requestId && saved.supplier === values.supplier &&
        saved.amount === values.amount && saved.currency === values.currency;
      if (!result.changes && !unchanged) throw new RequestError(409, 'Review was already completed with other values.');
      return [200, record(saved)];
    }
    if (request.method === 'GET' && matched && !matched[2]) return [200, record(get.get(matched[1]))];
    if (request.method === 'GET' && path === '/api/metrics') return [200, metrics.get()];
    throw new RequestError(404, 'Route not found.');
  }

  const server = createServer(async (request, response) => {
    let status;
    let payload;
    try {
      [status, payload] = await route(request);
    } catch (error) {
      status = error.status ?? 500;
      payload = { error: status === 500 ? 'Unexpected server error.' : error.message };
      if (status === 500) console.error(error);
    }
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(payload));
  });
  server.on('close', () => db.close());
  return server;
}

if (require.main === module) {
  const server = application(process.env.INTAKE_DB || join(__dirname, 'intake.sqlite'));
  server.listen(Number(process.env.PORT ?? 8789), '127.0.0.1', () => {
    console.log('Request Intake API listening on http://127.0.0.1:' + server.address().port);
  });
}

module.exports = { application };
