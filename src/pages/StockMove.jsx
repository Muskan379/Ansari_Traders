import { useMemo, useState } from 'react';
import { Search, ArrowDownToLine, ArrowUpFromLine, History, Info } from 'lucide-react';
import { stockMove, formatMoney, formatDateTime } from '../lib/inventory.js';
import { useToast, ConfirmDialog } from '../components/UI.jsx';

/* Combined Stock In / Stock Out page */
export default function StockMove({ products, transactions, currency, defaultType = 'in' }) {
  const toast = useToast();
  const [type, setType] = useState(defaultType);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [rate, setRate] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products
      .filter((p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q))
      .slice(0, 8);
  }, [products, search]);

  const productHistory = useMemo(() => {
    if (!selected) return [];
    return transactions.filter((t) => t.productId === selected.id).slice(0, 6);
  }, [transactions, selected]);

  function pick(p) {
    setSelected(p);
    setSearch(p.name);
    setRate(type === 'in' ? String(p.purchasePrice) : String(p.sellingPrice));
    setQuantity('');
    setError('');
  }

  function submit(e) {
    e.preventDefault();
    if (!selected) { setError('Select a product first'); return; }
    const qty = Number(quantity);
    if (!qty || qty <= 0 || !Number.isInteger(qty)) { setError('Enter a valid whole quantity'); return; }
    if (type === 'out' && qty > selected.quantity) {
      setError(`Only ${selected.quantity} ${selected.unit}(s) available`);
      return;
    }
    setConfirm({
      title: `${type === 'in' ? 'Record stock in' : 'Record stock out'}?`,
      message: `${qty} × ${selected.name} will be ${type === 'in' ? 'added to' : 'removed from'} inventory at ${formatMoney(rate || 0, currency)} each.`,
      onConfirm: () => {
        const res = stockMove({
          type,
          productId: selected.id,
          quantity: qty,
          rate,
          reference,
          note,
        });
        if (!res.ok) { toast(res.error, 'error'); setConfirm(null); return; }
        toast(`${qty} ${selected.unit}(s) ${type === 'in' ? 'added to' : 'removed from'} "${selected.name}"`);
        setConfirm(null);
        setSelected(null);
        setSearch('');
        setQuantity('');
        setRate('');
        setReference('');
        setNote('');
        setError('');
      },
    });
  }

  const isIn = type === 'in';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{isIn ? 'Stock In' : 'Stock Out'}</h1>
          <p className="page-sub">{isIn ? 'Record goods received from suppliers' : 'Record goods sold or issued'}</p>
        </div>
        <div className="type-toggle">
          <button className={`toggle-btn ${isIn ? 'active-in' : ''}`} onClick={() => { setType('in'); if (selected) setRate(String(selected.purchasePrice)); }}>
            <ArrowDownToLine size={16} /> Stock In
          </button>
          <button className={`toggle-btn ${!isIn ? 'active-out' : ''}`} onClick={() => { setType('out'); if (selected) setRate(String(selected.sellingPrice)); }}>
            <ArrowUpFromLine size={16} /> Stock Out
          </button>
        </div>
      </div>

      <div className="grid-2 move-grid">
        <div className="card">
          <div className="card-head"><h2>1. Select product</h2></div>
          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSelected(null); }}
              placeholder="Type to search products..."
            />
          </div>
          <ul className="pick-list">
            {matches.map((p) => (
              <li
                key={p.id}
                className={`pick-item ${selected?.id === p.id ? 'selected' : ''}`}
                onClick={() => pick(p)}
              >
                <div>
                  <span className="cell-strong">{p.name}</span>
                  <span className="cell-muted cell-small">{p.category} · {p.supplier || 'No supplier'}</span>
                </div>
                <span className={`pill ${p.quantity === 0 ? 'pill-danger' : p.quantity <= p.lowStockLimit ? 'pill-warn' : 'pill-ok'}`}>
                  {p.quantity} {p.unit}
                </span>
              </li>
            ))}
            {matches.length === 0 && <li className="empty-row">No products found</li>}
          </ul>
        </div>

        <div className="card">
          <div className="card-head"><h2>2. Entry details</h2></div>
          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <div className={`field ${error && !selected ? 'field-error' : ''}`}>
                <label>Product *</label>
                <input value={selected ? `${selected.name} (${selected.quantity} ${selected.unit} in stock)` : ''} placeholder="Pick from the list" disabled />
                {error && !selected && <span className="error-msg">{error}</span>}
              </div>
              <div className="field">
                <label>Quantity *</label>
                <input
                  type="number" min="1" step="1"
                  value={quantity}
                  onChange={(e) => { setQuantity(e.target.value); setError(''); }}
                  placeholder="0"
                />
              </div>
              <div className="field">
                <label>{isIn ? 'Purchase rate' : 'Sale rate'} ({currency})</label>
                <input type="number" step="0.01" min="0" value={rate} onChange={(e) => setRate(e.target.value)} />
              </div>
              <div className="field">
                <label>{isIn ? 'Purchase order / bill no.' : 'Invoice / receipt no.'}</label>
                <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Optional reference" />
              </div>
              <div className="field field-full">
                <label>Note</label>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note" />
              </div>
            </div>
            {quantity && rate && selected && (
              <div className="total-strip">
                <Info size={16} />
                Line total: <strong>{formatMoney(Number(quantity) * Number(rate), currency)}</strong>
                {type === 'out' && <span className="cell-muted"> · new stock: {selected.quantity - Number(quantity)} {selected.unit}</span>}
                {type === 'in' && <span className="cell-muted"> · new stock: {selected.quantity + Number(quantity)} {selected.unit}</span>}
              </div>
            )}
            <div className="modal-actions">
              <button type="submit" className={`btn ${isIn ? 'btn-primary' : 'btn-danger'}`}>
                {isIn ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
                Record {isIn ? 'Stock In' : 'Stock Out'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {selected && (
        <div className="card">
          <div className="card-head">
            <h2><History size={16} /> Recent history: {selected.name}</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Qty</th><th>Rate</th><th>Reference</th></tr></thead>
              <tbody>
                {productHistory.map((t) => (
                  <tr key={t.id}>
                    <td className="cell-muted">{formatDateTime(t.date)}</td>
                    <td><span className={`pill ${t.type === 'in' ? 'pill-in' : 'pill-out'}`}>{t.type === 'in' ? 'In' : 'Out'}</span></td>
                    <td>{t.quantity} {t.unit}</td>
                    <td>{formatMoney(t.rate, currency)}</td>
                    <td className="cell-muted">{t.reference}</td>
                  </tr>
                ))}
                {productHistory.length === 0 && <tr><td colSpan="5" className="empty-row">No history for this product yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel="Confirm"
        onCancel={() => setConfirm(null)}
        onConfirm={confirm?.onConfirm}
      />
    </div>
  );
}
