const byId = id => document.getElementById(id);
const records = new Map();
let active;

byId('sample').onclick = () => { byId('document').value = Intake.sample; };
byId('exception').onclick = () => { byId('document').value = Intake.exception; };
byId('sample').click();

function list(target, items) {
  target.replaceChildren(...items.map(text => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
}

function render(record, message, issues = record.issues) {
  byId('status').textContent = message;
  byId('status').dataset.state = record.status;
  byId('review').hidden = false;
  const needsReview = record.status === 'review';
  byId('approve').hidden = !needsReview;
  list(byId('issues'), issues);
  byId('fields').replaceChildren(...Intake.fields.map((field, index) => {
    const wrapper = document.createElement('div');
    const label = document.createElement('label');
    label.textContent = Intake.labels[index];
    label.htmlFor = field;
    const input = document.createElement('input');
    input.id = field;
    input.value = record.values[field] ?? '';
    input.readOnly = !needsReview;
    wrapper.append(label, input);
    return wrapper;
  }));
  const entries = [...records.values()].reverse();
  byId('summary').textContent = entries.length + ' received · ' +
    entries.filter(item => item.status === 'review').length + ' awaiting review';
  list(byId('history'), entries.map(item => (item.values.requestId || 'Missing request ID') + ' — ' +
    (item.status === 'review' ? 'Awaiting review' : item.reviewed ? 'Approved by reviewer' : 'Approved by rules')));
}

byId('submit').addEventListener('submit', event => {
  event.preventDefault();
  const text = byId('document').value.trim().replace(/\r\n/g, '\n');
  if (!text) {
    byId('status').textContent = 'Enter a request before processing.';
    byId('document').focus();
    return;
  }
  active = text;
  const existing = records.get(text);
  const record = existing ?? Intake.extract(text);
  records.set(text, record);
  render(record, existing ? 'This request was already received. Showing its current status.' :
    record.status === 'review' ? 'Needs manual review' : 'Approved by validation rules');
});

byId('review').addEventListener('submit', event => {
  event.preventDefault();
  const current = records.get(active);
  if (current?.status !== 'review') return;
  const corrected = Intake.resolve(Object.fromEntries(Intake.fields.map(field => [field, byId(field).value])));
  if (corrected.issues.length) {
    render({ ...current, values: corrected.values }, 'Review the highlighted issues before confirming.', corrected.issues);
    return;
  }
  const record = { ...corrected, status: 'approved', reviewed: true };
  records.set(active, record);
  render(record, 'Approved by reviewer. The decision is recorded.');
});
