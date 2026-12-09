(function (root) {
  const fields = ['requestId', 'supplier', 'amount', 'currency'];
  const labels = ['Request ID', 'Supplier', 'Amount', 'Currency'];
  const normalizers = [
    v => v.toUpperCase(),
    v => v,
    v => /^\d{1,9}(?:[.,]\d{1,2})?$/.test(v) ? Number(v.replace(',', '.')) : v,
    v => v.toUpperCase()
  ];

  function assess(values) {
    const issues = [];
    if (!/^PR-\d{4}$/.test(String(values.requestId ?? ''))) issues.push('Request ID must match PR-0000.');
    if (typeof values.supplier !== 'string' || !values.supplier.trim() || values.supplier.length > 120) {
      issues.push('Supplier must contain 1–120 characters.');
    }
    if (typeof values.amount !== 'number' || !Number.isFinite(values.amount) || values.amount <= 0 ||
        values.amount > 999999999 || Math.abs(values.amount * 100 - Math.round(values.amount * 100)) > 1e-5) {
      issues.push('Amount must be positive with up to two decimals.');
    }
    if (!['USD', 'EUR', 'RUB'].includes(values.currency)) issues.push('Currency must be USD, EUR or RUB.');
    return issues;
  }

  function extract(text) {
    const repeated = [];
    const values = {};
    for (const [index, field] of fields.entries()) {
      const matches = text.split(/\r?\n/).flatMap(line => {
        const match = line.match(new RegExp('^\\s*' + labels[index] + '\\s*:\\s*(.*?)\\s*$', 'i'));
        return match ? [match[1]] : [];
      });
      if (matches.length > 1) repeated.push(labels[index] + ' appears more than once.');
      values[field] = matches.length === 1 && matches[0] ? normalizers[index](matches[0]) : null;
    }
    const issues = [...repeated, ...assess(values)];
    return { values, issues, status: issues.length ? 'review' : 'approved' };
  }

  function resolve(values) {
    const normalized = Object.fromEntries(fields.map((field, index) => {
      const raw = values[field];
      const usable = typeof raw === 'string' || (field === 'amount' && typeof raw === 'number');
      return [field, usable ? normalizers[index](String(raw).trim()) : null];
    }));
    return { values: normalized, issues: assess(normalized) };
  }

  const sample = 'Request ID: PR-1042\nSupplier: Northgate Parts\nAmount: 4850.50\nCurrency: EUR';
  const exception = 'Request ID: PR-1043\nSupplier: Northgate Parts\nAmount: pending\nCurrency: EUR';
  const api = { fields, labels, extract, resolve, sample, exception };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Intake = api;
})(globalThis);
