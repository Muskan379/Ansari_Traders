import { read, write, KEYS } from './storage.js';

export function getProducts() {
  return read(KEYS.products, []);
}

export function getTransactions() {
  return read(KEYS.transactions, []);
}

export function getCategories() {
  return read(KEYS.categories, []);
}

function nextId(list, prefix) {
  const nums = list
    .map((i) => parseInt(String(i.id).replace(/\D/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

export function saveProduct(data) {
  const products = getProducts();
  const now = new Date().toISOString();
  if (data.id) {
    const idx = products.findIndex((p) => p.id === data.id);
    if (idx === -1) return { ok: false, error: 'Product not found.' };
    const updated = { ...products[idx], ...data, updatedAt: now };
    // keep quantity changes through editing consistent with transactions
    const oldQty = products[idx].quantity;
    if (data.quantity !== undefined && Number(data.quantity) !== oldQty) {
      const diff = Number(data.quantity) - oldQty;
      addTransaction({
        type: diff > 0 ? 'in' : 'out',
        productId: data.id,
        productName: data.name || products[idx].name,
        quantity: Math.abs(diff),
        unit: data.unit || products[idx].unit,
        rate: diff > 0 ? (data.purchasePrice ?? products[idx].purchasePrice) : (data.sellingPrice ?? products[idx].sellingPrice),
        reference: 'ADJ',
        note: 'Quantity adjusted via product edit',
      });
    }
    updated.quantity = Number(data.quantity);
    products[idx] = updated;
    write(KEYS.products, products);
    return { ok: true, product: updated };
  }
  const product = {
    id: nextId(products, 'p'),
    sku: '',
    supplier: '',
    notes: '',
    ...data,
    quantity: Number(data.quantity) || 0,
    createdAt: now,
    updatedAt: now,
  };
  products.push(product);
  write(KEYS.products, products);
  if (product.quantity > 0) {
    addTransaction({
      type: 'in',
      productId: product.id,
      productName: product.name,
      quantity: product.quantity,
      unit: product.unit,
      rate: product.purchasePrice,
      reference: 'OPEN',
      note: 'Opening stock',
    });
  }
  return { ok: true, product };
}

export function deleteProduct(id) {
  const products = getProducts();
  const next = products.filter((p) => p.id !== id);
  write(KEYS.products, next);
  return next.length !== products.length;
}

export function stockMove({ type, productId, quantity, rate, reference, note, date }) {
  const products = getProducts();
  const product = products.find((p) => p.id === productId);
  if (!product) return { ok: false, error: 'Product not found.' };
  const qty = Number(quantity);
  if (!qty || qty <= 0) return { ok: false, error: 'Quantity must be greater than zero.' };
  if (type === 'out' && qty > product.quantity) {
    return { ok: false, error: `Only ${product.quantity} ${product.unit}(s) in stock.` };
  }
  const updated = {
    ...product,
    quantity: type === 'in' ? product.quantity + qty : product.quantity - qty,
    updatedAt: new Date().toISOString(),
  };
  write(KEYS.products, products.map((p) => (p.id === productId ? updated : p)));
  const txn = addTransaction({
    type,
    productId,
    productName: product.name,
    quantity: qty,
    unit: product.unit,
    rate: rate !== undefined && rate !== '' ? Number(rate) : type === 'in' ? product.purchasePrice : product.sellingPrice,
    reference: reference || (type === 'in' ? 'STOCK-IN' : 'STOCK-OUT'),
    note: note || '',
    date: date || new Date().toISOString(),
  });
  return { ok: true, product: updated, txn };
}

function addTransaction(data) {
  const txns = getTransactions();
  const txn = {
    id: nextId(txns, 't'),
    ...data,
  };
  txns.unshift(txn);
  txns.sort((a, b) => new Date(b.date) - new Date(a.date));
  write(KEYS.transactions, txns);
  return txn;
}

export function deleteTransaction(id) {
  const txns = getTransactions();
  const txn = txns.find((t) => t.id === id);
  if (!txn) return { ok: false, error: 'Transaction not found.' };
  // reverse the stock effect
  const products = getProducts();
  const product = products.find((p) => p.id === txn.productId);
  if (product) {
    const reverted = txn.type === 'in' ? product.quantity - txn.quantity : product.quantity + txn.quantity;
    write(KEYS.products, products.map((p) => (p.id === txn.productId ? { ...p, quantity: Math.max(0, reverted) } : p)));
  }
  write(KEYS.transactions, txns.filter((t) => t.id !== id));
  return { ok: true };
}

export function addCategory(name) {
  const cats = getCategories();
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: 'Category name is required.' };
  if (cats.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, error: 'This category already exists.' };
  }
  write(KEYS.categories, [...cats, trimmed]);
  return { ok: true, category: trimmed };
}

export function renameCategory(oldName, newName) {
  const cats = getCategories();
  const trimmed = newName.trim();
  if (!trimmed) return { ok: false, error: 'Category name is required.' };
  if (oldName !== trimmed && cats.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, error: 'This category already exists.' };
  }
  write(KEYS.categories, cats.map((c) => (c === oldName ? trimmed : c)));
  const products = getProducts();
  write(KEYS.products, products.map((p) => (p.category === oldName ? { ...p, category: trimmed } : p)));
  return { ok: true, category: trimmed };
}

export function deleteCategory(name) {
  const products = getProducts();
  if (products.some((p) => p.category === name)) {
    return { ok: false, error: 'Move or delete its products first.' };
  }
  write(KEYS.categories, getCategories().filter((c) => c !== name));
  return { ok: true };
}

export function saveSettings(next) {
  const current = read(KEYS.settings, {});
  write(KEYS.settings, { ...current, ...next });
}

/* ---------- stats ---------- */

export function computeStats(products, transactions) {
  const totalProducts = products.length;
  const totalUnits = products.reduce((s, p) => s + p.quantity, 0);
  const stockValue = products.reduce((s, p) => s + p.quantity * p.purchasePrice, 0);
  const retailValue = products.reduce((s, p) => s + p.quantity * p.sellingPrice, 0);
  const lowStock = products.filter((p) => p.quantity > 0 && p.quantity <= p.lowStockLimit);
  const outOfStock = products.filter((p) => p.quantity === 0);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthTxns = transactions.filter((t) => new Date(t.date) >= monthStart);
  const stockInMonth = monthTxns.filter((t) => t.type === 'in').reduce((s, t) => s + t.quantity, 0);
  const stockOutMonth = monthTxns.filter((t) => t.type === 'out').reduce((s, t) => s + t.quantity, 0);

  return {
    totalProducts,
    totalUnits,
    stockValue,
    retailValue,
    potentialProfit: retailValue - stockValue,
    lowStock,
    outOfStock,
    alerts: [...outOfStock, ...lowStock],
    stockInMonth,
    stockOutMonth,
    monthTxns,
  };
}

export function recentTransactions(transactions, n = 8) {
  return [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, n);
}

export function dailyMovement(transactions, days = 14) {
  const out = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    let inQty = 0;
    let outQty = 0;
    transactions.forEach((t) => {
      if (t.date.slice(0, 10) === key) {
        if (t.type === 'in') inQty += t.quantity;
        else outQty += t.quantity;
      }
    });
    out.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, inQty, outQty });
  }
  return out;
}

export function categoryBreakdown(products) {
  const map = new Map();
  products.forEach((p) => {
    const cur = map.get(p.category) || { category: p.category, units: 0, value: 0, items: 0 };
    cur.units += p.quantity;
    cur.value += p.quantity * p.purchasePrice;
    cur.items += 1;
    map.set(p.category, cur);
  });
  return [...map.values()].sort((a, b) => b.value - a.value);
}

export function topSelling(transactions, n = 5) {
  const map = new Map();
  transactions
    .filter((t) => t.type === 'out')
    .forEach((t) => {
      const cur = map.get(t.productId) || { name: t.productName, qty: 0, revenue: 0 };
      cur.qty += t.quantity;
      cur.revenue += t.quantity * (t.rate || 0);
      map.set(t.productId, cur);
    });
  return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, n);
}

export function formatMoney(value, currency = '$') {
  return `${currency}${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  return `${d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}, ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}
