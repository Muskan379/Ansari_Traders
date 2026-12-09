import { useMemo, useState } from 'react';
import {
  Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, TrendingUp,
  Wallet, Boxes, Download,
} from 'lucide-react';
import { BarChart, DonutChart, MiniSparkline } from '../components/Charts.jsx';
import {
  computeStats, recentTransactions, dailyMovement, categoryBreakdown,
  topSelling, formatMoney, formatDateTime,
} from '../lib/inventory.js';
import { exportTransactionsPDF } from '../lib/pdf.js';
import { useToast } from '../components/UI.jsx';

function StatCard({ icon: Icon, label, value, sub, tone = 'blue' }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-icon"><Icon size={20} /></div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
    </div>
  );
}

export default function Dashboard({ products, transactions, currency, onNavigate }) {
  const toast = useToast();
  const stats = useMemo(() => computeStats(products, transactions), [products, transactions]);
  const recent = useMemo(() => recentTransactions(transactions, 8), [transactions]);
  const daily = useMemo(() => dailyMovement(transactions, 14), [transactions]);
  const breakdown = useMemo(() => categoryBreakdown(products), [products]);
  const top = useMemo(() => topSelling(transactions, 5), [transactions]);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="page-sub">Live overview of your inventory</p>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard icon={Package} label="Total Products" value={stats.totalProducts} sub={`${stats.totalUnits} units on hand`} tone="blue" />
        <StatCard icon={Wallet} label="Stock Value" value={formatMoney(stats.stockValue, currency)} sub={`Retail ${formatMoney(stats.retailValue, currency)}`} tone="green" />
        <StatCard icon={ArrowDownToLine} label="Stock In (this month)" value={stats.stockInMonth} sub={`${stats.monthTxns.filter((t) => t.type === 'in').length} entries`} tone="teal" />
        <StatCard icon={ArrowUpFromLine} label="Stock Out (this month)" value={stats.stockOutMonth} sub={`${stats.monthTxns.filter((t) => t.type === 'out').length} sales`} tone="orange" />
        <StatCard icon={AlertTriangle} label="Low Stock" value={stats.lowStock.length} sub={`${stats.outOfStock.length} out of stock`} tone="red" />
        <StatCard icon={TrendingUp} label="Potential Profit" value={formatMoney(stats.potentialProfit, currency)} sub="If all stock sells" tone="violet" />
      </div>

      {stats.alerts.length > 0 && (
        <div className="alert-banner">
          <div className="alert-text">
            <AlertTriangle size={18} />
            <span>
              <strong>{stats.alerts.length} product{stats.alerts.length > 1 ? 's' : ''} need attention</strong>
              {' '}- {stats.outOfStock.length} out of stock, {stats.lowStock.length} running low.
            </span>
          </div>
          <button className="btn btn-light btn-sm" onClick={() => onNavigate('products')}>Review stock</button>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Stock Movement (last 14 days)</h2>
          </div>
          <BarChart data={daily} />
        </div>
        <div className="card">
          <div className="card-head">
            <h2>Inventory Value by Category</h2>
          </div>
          <DonutChart data={breakdown} />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Recent Transactions</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('transactions')}>View all</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Product</th><th>Type</th><th>Qty</th><th>Date</th></tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td className="cell-strong">{t.productName}</td>
                    <td><span className={`pill ${t.type === 'in' ? 'pill-in' : 'pill-out'}`}>{t.type === 'in' ? 'In' : 'Out'}</span></td>
                    <td>{t.quantity} {t.unit}</td>
                    <td className="cell-muted">{formatDateTime(t.date)}</td>
                  </tr>
                ))}
                {recent.length === 0 && <tr><td colSpan="4" className="empty-row">No transactions yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-head">
              <h2>Top Selling Items</h2>
              <MiniSparkline data={daily} />
            </div>
            <ul className="rank-list">
              {top.map((t, i) => (
                <li key={t.name}>
                  <span className="rank-num">{i + 1}</span>
                  <span className="rank-name">{t.name}</span>
                  <span className="rank-meta">{t.qty} sold · {formatMoney(t.revenue, currency)}</span>
                </li>
              ))}
              {top.length === 0 && <li className="empty-row">No sales recorded yet</li>}
            </ul>
          </div>
          <div className="card">
            <div className="card-head"><h2>Quick Actions</h2></div>
            <div className="quick-actions">
              <button className="quick-btn" onClick={() => onNavigate('products')}><Boxes size={18} /> Add Product</button>
              <button className="quick-btn" onClick={() => onNavigate('stock-in')}><ArrowDownToLine size={18} /> Stock In</button>
              <button className="quick-btn" onClick={() => onNavigate('stock-out')}><ArrowUpFromLine size={18} /> Stock Out</button>
              <button
                className="quick-btn"
                onClick={() => { exportTransactionsPDF(transactions.slice(0, 100), 'Recent Transactions', currency); toast('Transactions PDF downloaded'); }}
              ><Download size={18} /> Export PDF</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
