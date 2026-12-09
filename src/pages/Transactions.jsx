import { useMemo, useState } from 'react';
import { Search, Trash2, Download, X } from 'lucide-react';
import { deleteTransaction, formatMoney, formatDateTime } from '../lib/inventory.js';
import { transactionsToCSV, downloadFile } from '../lib/dataTransfer.js';
import { exportTransactionsPDF } from '../lib/pdf.js';
import { ConfirmDialog, useToast } from '../components/UI.jsx';

export default function Transactions({ products, transactions, currency }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [productFilter, setProductFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [confirm, setConfirm] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (q && !(t.productName.toLowerCase().includes(q) || (t.reference || '').toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q))) return false;
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (productFilter !== 'all' && t.productId !== productFilter) return false;
      if (dateFrom && t.date.slice(0, 10) < dateFrom) return false;
      if (dateTo && t.date.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [transactions, search, typeFilter, productFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    let inQty = 0;
    let outQty = 0;
    let inVal = 0;
    let outVal = 0;
    filtered.forEach((t) => {
      if (t.type === 'in') { inQty += t.quantity; inVal += t.quantity * (t.rate || 0); }
      else { outQty += t.quantity; outVal += t.quantity * (t.rate || 0); }
    });
    return { inQty, outQty, inVal, outVal };
  }, [filtered]);

  function askDelete(t) {
    setConfirm({
      title: 'Delete transaction?',
      message: `"${t.productName}" (${t.type === 'in' ? 'in' : 'out'} ${t.quantity}) will be removed and the stock level restored.`,
      onConfirm: () => {
        const res = deleteTransaction(t.id);
        if (res.ok) toast('Transaction deleted, stock restored');
        else toast(res.error, 'error');
        setConfirm(null);
      },
    });
  }

  function exportPDF() {
    exportTransactionsPDF(filtered, 'Transaction History', currency);
    toast(`Exported ${filtered.length} records to PDF`);
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Transactions</h1>
          <p className="page-sub">{transactions.length} records · {filtered.length} shown</p>
        </div>
        <div className="head-actions">
          <button className="btn btn-ghost" onClick={() => { downloadFile('stockgo-transactions.csv', transactionsToCSV(filtered), 'text/csv'); toast('CSV downloaded'); }}>
            <Download size={16} /> CSV
          </button>
          <button className="btn btn-outline" onClick={exportPDF}><Download size={16} /> PDF</button>
        </div>
      </div>

      <div className="filter-bar wrap">
        <div className="search-box">
          <Search size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product, reference, note..." />
          {search && <button className="clear-btn" onClick={() => setSearch('')}><X size={14} /></button>}
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All types</option>
          <option value="in">Stock In</option>
          <option value="out">Stock Out</option>
        </select>
        <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)}>
          <option value="all">All products</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="date-label">From <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></label>
        <label className="date-label">To <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></label>
        {(search || typeFilter !== 'all' || productFilter !== 'all' || dateFrom || dateTo) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setTypeFilter('all'); setProductFilter('all'); setDateFrom(''); setDateTo(''); }}>
            <X size={14} /> Clear
          </button>
        )}
      </div>

      <div className="txn-summary">
        <div className="txn-sum-card in"><span>Stock In</span><strong>{totals.inQty} units</strong><span>{formatMoney(totals.inVal, currency)}</span></div>
        <div className="txn-sum-card out"><span>Stock Out</span><strong>{totals.outQty} units</strong><span>{formatMoney(totals.outVal, currency)}</span></div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Product</th><th>Qty</th><th>Rate</th><th>Value</th><th>Reference</th><th className="th-actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="cell-muted">{formatDateTime(t.date)}</td>
                  <td><span className={`pill ${t.type === 'in' ? 'pill-in' : 'pill-out'}`}>{t.type === 'in' ? 'In' : 'Out'}</span></td>
                  <td className="cell-strong">
                    {t.productName}
                    {(t.note || t.reference === 'ADJ') && <div className="cell-muted cell-small">{t.note}</div>}
                  </td>
                  <td className="cell-strong">{t.quantity} <span className="cell-muted">{t.unit}</span></td>
                  <td>{formatMoney(t.rate, currency)}</td>
                  <td className="cell-strong">{formatMoney(t.quantity * (t.rate || 0), currency)}</td>
                  <td className="cell-muted">{t.reference}</td>
                  <td className="th-actions">
                    <button className="icon-btn icon-danger" title="Delete & restore stock" onClick={() => askDelete(t)}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="8" className="empty-row">No transactions match your filters</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel="Delete"
        onCancel={() => setConfirm(null)}
        onConfirm={confirm?.onConfirm}
      />
    </div>
  );
}
