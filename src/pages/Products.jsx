import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, FileSpreadsheet, ListPlus, Download } from 'lucide-react';
import { UNITS } from '../lib/seed.js';
import { saveProduct, deleteProduct, formatMoney, formatDate } from '../lib/inventory.js';
import { productsToCSV, downloadFile } from '../lib/dataTransfer.js';
import { ConfirmDialog, useToast } from '../components/UI.jsx';

const EMPTY = {
  name: '', sku: '', category: '', unit: 'Piece',
  purchasePrice: '', sellingPrice: '', quantity: '', lowStockLimit: 5, supplier: '', notes: '',
};

function validate(p, products, editingId) {
  const errors = {};
  if (!p.name || !p.name.trim()) errors.name = 'Product name is required';
  else if (products.some((x) => x.name.toLowerCase() === p.name.trim().toLowerCase() && x.id !== editingId)) {
    errors.name = 'A product with this name already exists';
  }
  if (p.purchasePrice === '' || Number(p.purchasePrice) < 0) errors.purchasePrice = 'Enter a valid purchase price';
  if (p.sellingPrice === '' || Number(p.sellingPrice) < 0) errors.sellingPrice = 'Enter a valid selling price';
  if (p.quantity === '' || Number(p.quantity) < 0 || !Number.isInteger(Number(p.quantity))) errors.quantity = 'Enter a valid whole quantity';
  if (!p.category) errors.category = 'Select a category';
  return errors;
}

export default function Products({ products, categories, currency }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState(1);
  const [mode, setMode] = useState(null); // null | 'app' | 'sheet'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const [sheet, setSheet] = useState([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (q && !(p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q) || (p.supplier || '').toLowerCase().includes(q))) return false;
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (stockFilter === 'low' && !(p.quantity > 0 && p.quantity <= p.lowStockLimit)) return false;
      if (stockFilter === 'out' && p.quantity !== 0) return false;
      if (stockFilter === 'ok' && (p.quantity === 0 || p.quantity <= p.lowStockLimit)) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir;
      return String(va).localeCompare(String(vb)) * sortDir;
    });
    return list;
  }, [products, search, catFilter, stockFilter, sortKey, sortDir]);

  function toggleSort(key) {
    if (sortKey === key) setSortDir((d) => -d);
    else { setSortKey(key); setSortDir(1); }
  }

  function openAppForm(product = null) {
    if (product) {
      setEditingId(product.id);
      setForm({
        name: product.name, sku: product.sku || '', category: product.category, unit: product.unit,
        purchasePrice: String(product.purchasePrice), sellingPrice: String(product.sellingPrice),
        quantity: String(product.quantity), lowStockLimit: String(product.lowStockLimit),
        supplier: product.supplier || '', notes: product.notes || '',
      });
    } else {
      setEditingId(null);
      setForm({ ...EMPTY, category: categories[0] || '' });
    }
    setErrors({});
    setMode('app');
  }

  function openSheet() {
    if (sheet.length === 0) {
      setSheet(categories.slice(0, 3).map((c) => ({ ...EMPTY, category: c })));
    }
    setMode('sheet');
    setErrors({});
  }

  function setField(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function submitApp(e) {
    e.preventDefault();
    const errs = validate(form, products, editingId);
    if (Object.keys(errs).length) { setErrors(errs); toast('Please fix the highlighted fields', 'error'); return; }
    const res = saveProduct({
      ...form,
      id: editingId,
      name: form.name.trim(),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      quantity: Number(form.quantity),
      lowStockLimit: Number(form.lowStockLimit) || 0,
    });
    if (res.ok) {
      toast(editingId ? 'Product updated' : 'Product added');
      setMode(null);
    } else {
      toast(res.error, 'error');
    }
  }

  function submitSheet() {
    const valid = sheet.filter((r) => r.name.trim());
    if (!valid.length) { toast('Add at least one row with a product name', 'error'); return; }
    let saved = 0;
    const seen = new Set();
    for (const row of valid) {
      const errs = validate(row, products, null);
      const dup = seen.has(row.name.trim().toLowerCase());
      if (Object.keys(errs).length || dup) {
        toast(`Row "${row.name}": ${dup ? 'duplicate in this sheet' : Object.values(errs)[0]}`, 'error');
        return;
      }
      seen.add(row.name.trim().toLowerCase());
    }
    valid.forEach((row) => {
      saveProduct({
        ...row,
        id: null,
        name: row.name.trim(),
        purchasePrice: Number(row.purchasePrice),
        sellingPrice: Number(row.sellingPrice),
        quantity: Number(row.quantity),
        lowStockLimit: Number(row.lowStockLimit) || 0,
      });
      saved += 1;
    });
    toast(`${saved} product${saved > 1 ? 's' : ''} added from sheet`);
    setSheet([]);
    setMode(null);
  }

  const setSheetCell = (i, field, value) => {
    setSheet((rows) => rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  };
  const addSheetRow = () => setSheet((rows) => [...rows, { ...EMPTY, category: categories[0] || '' }]);
  const removeSheetRow = (i) => setSheet((rows) => rows.filter((_, idx) => idx !== i));

  function askDelete(p) {
    setConfirm({
      title: 'Delete product?',
      message: `"${p.name}" and its stock record will be removed. Past transactions stay in history.`,
      onConfirm: () => {
        deleteProduct(p.id);
        toast(`"${p.name}" deleted`);
        setConfirm(null);
      },
    });
  }

  function exportCSV() {
    downloadFile('stockgo-products.csv', productsToCSV(filtered), 'text/csv');
    toast(`Exported ${filtered.length} products to CSV`);
  }

  const stockStatus = (p) => {
    if (p.quantity === 0) return <span className="pill pill-danger">Out</span>;
    if (p.quantity <= p.lowStockLimit) return <span className="pill pill-warn">Low</span>;
    return <span className="pill pill-ok">OK</span>;
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p className="page-sub">{products.length} products · {filtered.length} shown</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-ghost" onClick={exportCSV}><Download size={16} /> CSV</button>
          <button className="btn btn-outline" onClick={openSheet}><FileSpreadsheet size={16} /> Sheet Entry</button>
          <button className="btn btn-primary" onClick={() => openAppForm()}><Plus size={16} /> Add Product</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-box">
          <Search size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, barcode or supplier..."
          />
          {search && <button className="clear-btn" onClick={() => setSearch('')}><X size={14} /></button>}
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
          <option value="all">All stock levels</option>
          <option value="ok">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {[
                  ['name', 'Product'], ['category', 'Category'], ['quantity', 'Stock'],
                  ['purchasePrice', 'Cost'], ['sellingPrice', 'Price'], ['updatedAt', 'Updated'],
                ].map(([key, label]) => (
                  <th key={key} className="th-sortable" onClick={() => toggleSort(key)}>
                    {label}{sortKey === key && <span className="sort-arrow">{sortDir === 1 ? ' ▲' : ' ▼'}</span>}
                  </th>
                ))}
                <th>Status</th>
                <th className="th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="cell-strong">{p.name}</div>
                    {p.sku && <div className="cell-muted cell-small">SKU {p.sku}</div>}
                  </td>
                  <td><span className="chip">{p.category}</span></td>
                  <td className="cell-strong">{p.quantity} <span className="cell-muted">{p.unit}</span></td>
                  <td>{formatMoney(p.purchasePrice, currency)}</td>
                  <td className="cell-strong">{formatMoney(p.sellingPrice, currency)}</td>
                  <td className="cell-muted">{formatDate(p.updatedAt)}</td>
                  <td>{stockStatus(p)}</td>
                  <td className="th-actions">
                    <button className="icon-btn" title="Edit" onClick={() => openAppForm(p)}><Pencil size={15} /></button>
                    <button className="icon-btn icon-danger" title="Delete" onClick={() => askDelete(p)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="8" className="empty-row">No products match your filters</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* App-style single product form */}
      {mode === 'app' && (
        <div className="modal-overlay" onClick={() => setMode(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{editingId ? 'Edit Product' : 'New Product'}</h3>
              <button className="icon-btn" onClick={() => setMode(null)}><X size={18} /></button>
            </div>
            <form onSubmit={submitApp} noValidate>
              <div className="form-grid">
                <div className={`field ${errors.name ? 'field-error' : ''}`}>
                  <label>Product name *</label>
                  <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Basmati Rice 5kg" autoFocus />
                  {errors.name && <span className="error-msg">{errors.name}</span>}
                </div>
                <div className="field">
                  <label>Barcode / SKU</label>
                  <input value={form.sku} onChange={(e) => setField('sku', e.target.value)} placeholder="Optional" />
                </div>
                <div className={`field ${errors.category ? 'field-error' : ''}`}>
                  <label>Category *</label>
                  <select value={form.category} onChange={(e) => setField('category', e.target.value)}>
                    <option value="">Select category...</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {errors.category && <span className="error-msg">{errors.category}</span>}
                </div>
                <div className="field">
                  <label>Unit</label>
                  <select value={form.unit} onChange={(e) => setField('unit', e.target.value)}>
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div className={`field ${errors.purchasePrice ? 'field-error' : ''}`}>
                  <label>Purchase price ({currency}) *</label>
                  <input type="number" step="0.01" min="0" value={form.purchasePrice} onChange={(e) => setField('purchasePrice', e.target.value)} />
                  {errors.purchasePrice && <span className="error-msg">{errors.purchasePrice}</span>}
                </div>
                <div className={`field ${errors.sellingPrice ? 'field-error' : ''}`}>
                  <label>Selling price ({currency}) *</label>
                  <input type="number" step="0.01" min="0" value={form.sellingPrice} onChange={(e) => setField('sellingPrice', e.target.value)} />
                  {errors.sellingPrice && <span className="error-msg">{errors.sellingPrice}</span>}
                </div>
                <div className={`field ${errors.quantity ? 'field-error' : ''}`}>
                  <label>Quantity in stock *</label>
                  <input type="number" step="1" min="0" value={form.quantity} onChange={(e) => setField('quantity', e.target.value)} />
                  {errors.quantity && <span className="error-msg">{errors.quantity}</span>}
                </div>
                <div className="field">
                  <label>Low stock alert at</label>
                  <input type="number" step="1" min="0" value={form.lowStockLimit} onChange={(e) => setField('lowStockLimit', e.target.value)} />
                </div>
                <div className="field field-full">
                  <label>Supplier</label>
                  <input value={form.supplier} onChange={(e) => setField('supplier', e.target.value)} placeholder="Optional" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save changes' : 'Add product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Spreadsheet-style bulk entry */}
      {mode === 'sheet' && (
        <div className="modal-overlay" onClick={() => setMode(null)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3><FileSpreadsheet size={18} /> Spreadsheet Entry</h3>
              <button className="icon-btn" onClick={() => setMode(null)}><X size={18} /></button>
            </div>
            <div className="table-wrap sheet-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Name *</th><th>Category</th><th>Unit</th>
                    <th>Cost *</th><th>Price *</th><th>Qty *</th><th>Low at</th><th>Supplier</th><th />
                  </tr>
                </thead>
                <tbody>
                  {sheet.map((row, i) => (
                    <tr key={i}>
                      <td className="cell-muted">{i + 1}</td>
                      <td><input value={row.name} onChange={(e) => setSheetCell(i, 'name', e.target.value)} placeholder="Product name" /></td>
                      <td>
                        <select value={row.category} onChange={(e) => setSheetCell(i, 'category', e.target.value)}>
                          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </td>
                      <td>
                        <select value={row.unit} onChange={(e) => setSheetCell(i, 'unit', e.target.value)}>
                          {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </td>
                      <td><input type="number" step="0.01" min="0" className="input-num" value={row.purchasePrice} onChange={(e) => setSheetCell(i, 'purchasePrice', e.target.value)} /></td>
                      <td><input type="number" step="0.01" min="0" className="input-num" value={row.sellingPrice} onChange={(e) => setSheetCell(i, 'sellingPrice', e.target.value)} /></td>
                      <td><input type="number" step="1" min="0" className="input-num" value={row.quantity} onChange={(e) => setSheetCell(i, 'quantity', e.target.value)} /></td>
                      <td><input type="number" step="1" min="0" className="input-num input-sm" value={row.lowStockLimit} onChange={(e) => setSheetCell(i, 'lowStockLimit', e.target.value)} /></td>
                      <td><input value={row.supplier} onChange={(e) => setSheetCell(i, 'supplier', e.target.value)} /></td>
                      <td><button type="button" className="icon-btn icon-danger" onClick={() => removeSheetRow(i)}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-actions space-between">
              <button type="button" className="btn btn-outline" onClick={addSheetRow}><ListPlus size={16} /> Add row</button>
              <div className="btn-row">
                <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={submitSheet}>Save all products</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        onCancel={() => setConfirm(null)}
        onConfirm={confirm?.onConfirm}
      />
    </div>
  );
}
