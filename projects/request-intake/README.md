# Request Intake & Review

Portfolio prototype for procurement operations. The browser demo processes synthetic text locally. The API receives webhook deliveries and persists records in SQLite. They share the extraction and validation rules.

[Interactive demo](https://lavrentiy123.github.io/portfolio/intake-review/) · [Product case](https://lavrentiy123.github.io/portfolio/intake-review/case.html) · [API contract](openapi.yaml) · [BPMN](process.bpmn)

## Run and inspect

From the portfolio repository root with Node.js 24:

```text
node projects/request-intake/server.cjs
node projects/request-intake/evaluate.cjs
```

Run `node projects/request-intake/server.cjs` to start the API on `127.0.0.1:8789`. Run `node projects/request-intake/evaluate.cjs` for the synthetic evaluation. Open `docs/intake-review/index.html` in a browser to try the local UI. Set `INTAKE_DB=:memory:` for an ephemeral API database.

## Product scope and release decision

- **User.** Procurement reviewer who needs to turn incoming requests into reliable records and handle incomplete ones.
- **Job.** When a request arrives, determine whether it can be recorded or needs a decision. Show which field triggered review, retain the final values, and handle webhook retries without creating another record.
- **Buy-in.** In a real pilot, a procurement lead would approve business rules and authorize automatic approval. A user study, live data and organizational rollout have yet to take place.
- **Initial metric.** Time from receipt to verified record. Secondary metrics are review share, wrong automatic approvals and proportion corrected successfully. The table stores timestamps and the SQL view exposes counts and observed review time. A manual time baseline needs an observed pilot.
- **Decision.** Use explicit rules for labeled inputs. If discovery shows diverse formats, compare LLM extraction with the same held-out labeled examples. Compare field accuracy, false auto-approvals, manual review rates, latency and cost. Keep rule validation and expert confirmation independent of model output.

## API examples

POST `/api/requests` with `Content-Type: application/json`:

```json
{"id":"delivery-1042","text":"Request ID: PR-1042\nSupplier: Northgate Parts\nAmount: 4850.50\nCurrency: EUR"}
```

For manual review, POST the four corrected fields to `/api/requests/{id}/approve`. GET `/api/requests/{id}` returns the current record. GET `/api/metrics` returns the SQL view. A repeated delivery ID with identical input returns the same record; a changed payload requires a new delivery ID and receives 409 if it reuses an existing one.

The local API is designed for synthetic data on the loopback interface. The demo has no account roles, production connector, live model calls or production telemetry. The browser demo deduplicates exact text within the current tab; the API deduplicates by delivery ID and verifies the content hash.

## Observed evaluation

32 synthetic cases, four scenarios × eight request variations. Each of the four fields matched the fixture expectation on 32/32 cases, including expected omissions and invalid values. Routing matched on 32/32, with 24/32 sent to review in this deliberately exception-heavy dataset. This measures a narrow baseline on known labeled inputs. Wall-clock time for manual review and incremental value from an LLM remain unmeasured.
