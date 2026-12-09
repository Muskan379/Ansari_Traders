import { read, write, KEYS } from './storage.js';
import { getProducts, saveProduct, addCategory } from './inventory.js';

function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i += 1; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function productsToCSV(products) {
  const header = ['name', 'sku', 'category', 'unit', 'purchasePrice', 'sellingPrice', 'quantity', 'lowStockLimit', 'supplier', 'notes'];
  const rows = products.map((p) =>
    header.map((h) => {
      const val = String(p[h] ?? '');
      return val.includes(',') || val.includes('"') || val.includes('\n') ? `"${val.replace(/"/g, '""')}"` : val;
    }).join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function transactionsToCSV(txns) {
  const header = ['date', 'type', 'productName', 'quantity', 'unit', 'rate', 'reference', 'note'];
  const rows = txns.map((t) =>
    header.map((h) => {
      const val = String(t[h] ?? '');
      return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
    }).join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function parseProductsCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { ok: false, error: 'CSV file is empty or has no data rows.' };
  const header = parseCSVLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, ''));
  const nameIdx = header.indexOf('name');
  if (nameIdx === -1) return { ok: false, error: 'CSV must have a "name" column.' };
  const idx = (key, alt) => {
    let i = header.indexOf(key);
    if (i === -1 && alt) i = header.indexOf(alt);
    return i;
  };
  const skuI = idx('sku', 'barcode');
  const catI = idx('category');
  const unitI = idx('unit');
  const ppI = idx('purchaseprice', 'costprice');
  const spI = idx('sellingprice', 'price');
  const qtyI = idx('quantity', 'qty', 'stock');
  const lowI = idx('lowstocklimit', 'lowstock', 'minstock');
  const supI = idx('supplier');
  const notesI = idx('notes', 'note');

  const products = [];
  const errors = [];
  for (let r = 1; r < lines.length; r += 1) {
    const cells = parseCSVLine(lines[r]);
    const name = cells[nameIdx];
    if (!name) { errors.push(`Row ${r + 1}: missing product name — skipped.`); continue; }
    const num = (i, dflt) => {
      if (i === -1) return dflt;
      const v = parseFloat(cells[i]);
      return Number.isFinite(v) ? v : dflt;
    };
    products.push({
      name,
      sku: skuI !== -1 ? cells[skuI] || '' : '',
      category: catI !== -1 && cells[catI] ? cells[catI] : 'Uncategorised',
      unit: unitI !== -1 && cells[unitI] ? cells[unitI] : 'Piece',
      purchasePrice: num(ppI, 0),
      sellingPrice: num(spI, 0),
      quantity: num(qtyI, 0),
      lowStockLimit: num(lowI, 5),
      supplier: supI !== -1 ? cells[supI] || '' : '',
      notes: notesI !== -1 ? cells[notesI] || '' : '',
    });
  }
  return { ok: true, products, errors };
}

export function importProducts(products) {
  let added = 0;
  let updated = 0;
  products.forEach((p) => {
    const existing = getProducts().find((e) => e.name.toLowerCase() === p.name.toLowerCase());
    if (existing) {
      saveProduct({ ...existing, ...p, id: existing.id });
      updated += 1;
    } else {
      if (p.category) {
        const res = addCategory(p.category);
        if (!res.ok && res.error !== 'This category already exists.') return;
      }
      saveProduct(p);
      added += 1;
    }
  });
  return { added, updated };
}

/* ---------- backup / restore ---------- */

export function createBackup() {
  return {
    app: 'Stock. Go',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      products: read(KEYS.products, []),
      categories: read(KEYS.categories, []),
      transactions: read(KEYS.transactions, []),
      settings: read(KEYS.settings, {}),
    },
  };
}

export function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function restoreBackup(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  const d = parsed.data;
  if (!d || !Array.isArray(d.products)) {
    return { ok: false, error: 'This file is not a Stock. Go backup file.' };
  }
  write(KEYS.products, d.products);
  write(KEYS.categories, Array.isArray(d.categories) ? d.categories : []);
  write(KEYS.transactions, Array.isArray(d.transactions) ? d.transactions : []);
  if (d.settings) write(KEYS.settings, d.settings);
  return { ok: true, products: d.products.length, transactions: (d.transactions || []).length };
}

export function resetAllData() {
  write(KEYS.products, []);
  write(KEYS.transactions, []);
  write(KEYS.categories, ['General']);
  write(KEYS.seeded, true);
}
