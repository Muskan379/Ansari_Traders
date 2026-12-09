import { useMemo, useState } from 'react';
import { Download, FileText, Layers } from 'lucide-react';
import { categoryBreakdown, formatMoney } from '../lib/inventory.js';
import { exportCategoryReportPDF, exportItemReportPDF, exportStockSheetPDF } from '../lib/pdf.js';
import { useToast } from '../components/UI.jsx';

export default function Reports({ products, transactions, categories, currency }) {
  const toast = useToast();
  const [tab, setTab] = useState('category'); // 'category' | 'item'
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const breakdown = useMemo(() => categoryBreakdown(products), [products]);

  const itemTransactions = useMemo(() => {
    if (!selectedItem) return [];
    return transactions
      .filter((t) => t.productId === selectedItem.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, selectedItem]);

  const itemStats = useMemo(() => {
    if (!selectedItem) return null;
    const inQty = itemTransactions.filter((t) => t.type === 'in').reduce((s, t) => s + t.quantity, 0);
    const outQty = itemTransactions.filter((t) => t.type === 'out').reduce((s, t) => s + t.quantity, 0);
    const revenue = itemTransactions.filter((t) => t.type === 'out').reduce((s, t) => s + t.quantity * (t.rate || 0), 0);
    const cost = itemTransactions.filter((t) => t.type === 'in').reduce((s, t) => s + t.quantity * (t.rate || 0), 0);
    return { inQty, outQty, revenue, cost };
  }, [itemTransactions, selectedItem]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => (catFilter === 'all' || p.category === catFilter) && (!q || p.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, catFilter, search]);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="page-sub">Category-wise and item-wise inventory reports</p>
        </div>
        <div className="head-actions">
          {tab === 'category' ? (
            <button className="btn btn-primary" onClick={() => { exportCategoryReportPDF(breakdown, products, currency); toast('Category report PDF downloaded'); }}>
              <Download size={16} /> Export PDF
            </button>
          ) : (
            <button className="btn btn-ghost" onClick={() => { exportStockSheetPDF(filteredItems, categories, currency); toast('Stock sheet PDF downloaded'); }}>
              <Download size={16} /> Stock sheet PDF
            </button>
          )}
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'category' ? 'active' : ''}`} onClick={() => setTab('category')}><Layers size={16} /> Category Report</button>
        <button className={`tab ${tab === 'item' ? 'active' : ''}`} onClick={() => setTab('item')}><FileText size={16} /> Item Report</button>
      </div>

      {tab === 'category' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th><th>Products</th><th>Units in stock</th>
                  <th>Stock value</th><th>Retail value</th><th>Potential profit</th><th />
                </tr>
              </thead>
              <tbody>
                {breakdown.map((c) => {
                  const prods = products.filter((p) => p.category === c.category);
                  const retail = prods.reduce((s, p) => s + p.quantity * p.sellingPrice, 0);
                  return (
                    <tr key={c.category}>
                      <td className="cell-strong">{c.category}</td>
                      <td>{c.items}</td>
                      <td>{c.units}</td>
                      <td>{formatMoney(c.value, currency)}</td>
                      <td>{formatMoney(retail, currency)}</td>
                      <td className="cell-profit">{formatMoney(retail - c.value, currency)}</td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => { exportCategoryReportPDF([c], prods, currency); toast(`"${c.category}" report PDF downloaded`); }}
                        >
                          <Download size={14} /> PDF
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td className="cell-strong">Total</td>
                  <td className="cell-strong">{products.length}</td>
                  <td className="cell-strong">{breakdown.reduce((s, c) => s + c.units, 0)}</td>
                  <td className="cell-strong">{formatMoney(breakdown.reduce((s, c) => s + c.value, 0), currency)}</td>
                  <td className="cell-strong">{formatMoney(products.reduce((s, p) => s + p.quantity * p.sellingPrice, 0), currency)}</td>
                  <td className="cell-strong">{formatMoney(products.reduce((s, p) => s + p.quantity * (p.sellingPrice - p.purchasePrice), 0), currency)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {tab === 'item' && (
        <>
          <div className="filter-bar">
            <div className="search-box">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items..." />
            </div>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {selectedItem && (
            <div className="card item-report-card">
              <div className="card-head">
                <h2>{selectedItem.name} — movement history</h2>
                <div className="btn-row">
                  <button className="btn btn-primary btn-sm" onClick={() => { exportItemReportPDF(selectedItem, itemTransactions, currency); toast('Item report PDF downloaded'); }}>
                    <Download size={14} /> Export PDF
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setSelectedItem(null)}>Close</button>
                </div>
              </div>
              <div className="txn-summary">
                <div className="txn-sum-card in"><span>Received</span><strong>{itemStats.inQty}</strong><span>{formatMoney(itemStats.cost, currency)} cost</span></div>
                <div className="txn-sum-card out"><span>Issued</span><strong>{itemStats.outQty}</strong><span>{formatMoney(itemStats.revenue, currency)} sales</span></div>
                <div className="txn-sum-card neutral"><span>On hand</span><strong>{selectedItem.quantity} {selectedItem.unit}</strong><span>{formatMoney(selectedItem.quantity * selectedItem.purchasePrice, currency)}</span></div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Type</th><th>Qty</th><th>Rate</th><th>Value</th><th>Reference</th></tr></thead>
                  <tbody>
                    {itemTransactions.map((t) => (
                      <tr key={t.id}>
                        <td className="cell-muted">{new Date(t.date).toLocaleDateString()}</td>
                        <td><span className={`pill ${t.type === 'in' ? 'pill-in' : 'pill-out'}`}>{t.type === 'in' ? 'In' : 'Out'}</span></td>
                        <td>{t.quantity} {t.unit}</td>
                        <td>{formatMoney(t.rate, currency)}</td>
                        <td className="cell-strong">{formatMoney(t.quantity * (t.rate || 0), currency)}</td>
                        <td className="cell-muted">{t.reference}</td>
                      </tr>
                    ))}
                    {itemTransactions.length === 0 && <tr><td colSpan="6" className="empty-row">No movement recorded</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item</th><th>Category</th><th>Stock</th><th>Cost</th><th>Price</th><th>Stock value</th><th /></tr>
                </thead>
                <tbody>
                  {filteredItems.map((p) => (
                    <tr key={p.id} className={selectedItem?.id === p.id ? 'row-selected' : ''}>
                      <td className="cell-strong">{p.name}</td>
                      <td><span className="chip">{p.category}</span></td>
                      <td>{p.quantity} {p.unit}</td>
                      <td>{formatMoney(p.purchasePrice, currency)}</td>
                      <td>{formatMoney(p.sellingPrice, currency)}</td>
                      <td className="cell-strong">{formatMoney(p.quantity * p.purchasePrice, currency)}</td>
                      <td>
                        <button className="btn btn-outline btn-sm" onClick={() => setSelectedItem(p)}>View report</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
