const raw = ($json.candidates?.[0]?.content?.parts ?? [])
  .map((p) => p.text ?? '')
  .join('')
  .trim();

let d = {};
try {
  d = JSON.parse(raw);
} catch (e) {
  d = {};
}

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const orNull = (v) => (v === undefined || v === null || v === '' ? null : v);
const issues = [];

if (Object.keys(d).length === 0) {
  issues.push('The model did not return valid JSON');
}

for (const field of ['document_number', 'document_date', 'supplier_name', 'customer_name', 'currency']) {
  if (!d[field]) issues.push(`Missing ${field.replace(/_/g, ' ')}`);
}

if (d.document_type === 'invoice' && !d.supplier_vat_id) {
  issues.push('Missing supplier VAT ID');
}

const items = Array.isArray(d.line_items) ? d.line_items : [];
if (items.length === 0) issues.push('No line items found');

for (const item of items) {
  const expected = r2(Number(item.quantity) * Number(item.unit_price));
  if (Math.abs(expected - r2(item.amount)) > 0.01) {
    issues.push(`Line "${item.description}": ${item.quantity} x ${item.unit_price} is ${expected}, not ${r2(item.amount)}`);
  }
}

const itemsSum = r2(items.reduce((sum, item) => sum + Number(item.amount || 0), 0));
if (Math.abs(itemsSum - r2(d.net_total)) > 0.01) {
  issues.push(`Line items add up to ${itemsSum}, but net total is ${r2(d.net_total)}`);
}

const expectedVat = r2((Number(d.net_total) * Number(d.vat_rate)) / 100);
if (Math.abs(expectedVat - r2(d.vat_amount)) > 0.02) {
  issues.push(`VAT ${r2(d.vat_amount)} does not match ${d.vat_rate}% of net total (${expectedVat})`);
}

const expectedGross = r2(r2(d.net_total) + r2(d.vat_amount));
if (Math.abs(expectedGross - r2(d.gross_total)) > 0.01) {
  issues.push(`Total ${r2(d.gross_total)} does not match net + VAT (${expectedGross})`);
}

const formItem = $('On form submission').first();
const fileName = formItem.binary ? Object.values(formItem.binary)[0]?.fileName ?? '' : '';

return {
  json: {
    file_name: fileName,
    document_type: orNull(d.document_type),
    document_number: orNull(d.document_number),
    document_date: orNull(d.document_date),
    due_date: orNull(d.due_date),
    supplier_name: orNull(d.supplier_name),
    supplier_vat_id: orNull(d.supplier_vat_id),
    customer_name: orNull(d.customer_name),
    currency: orNull(d.currency),
    net_total: r2(d.net_total),
    vat_rate: r2(d.vat_rate),
    vat_amount: r2(d.vat_amount),
    gross_total: r2(d.gross_total),
    line_items: items,
    status: issues.length === 0 ? 'Passed' : 'Needs review',
    issues,
  },
};
