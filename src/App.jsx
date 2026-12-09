import { useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import { ToastProvider } from './components/UI.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import StockMove from './pages/StockMove.jsx';
import Transactions from './pages/Transactions.jsx';
import Reports from './pages/Reports.jsx';
import DataBackup from './pages/DataBackup.jsx';
import Settings from './pages/Settings.jsx';
import { useCollection, useSettings, useCategories } from './lib/hooks.js';
import { computeStats } from './lib/inventory.js';
import './App.css';

function Shell() {
  const [view, viewSet] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const products = useCollection('products');
  const transactions = useCollection('transactions');
  const categories = useCategories();
  const settings = useSettings();

  const alertsCount = useMemo(
    () => computeStats(products, transactions).alerts.length,
    [products, transactions],
  );

  function navigate(id) {
    if (id === '__toggle') { setSidebarOpen((o) => !o); return; }
    viewSet(id);
    setSidebarOpen(false);
    window.scrollTo({ top: 0 });
  }

  const pages = {
    dashboard: <Dashboard products={products} transactions={transactions} currency={settings.currency} onNavigate={navigate} />,
    products: <Products products={products} categories={categories} currency={settings.currency} />,
    categories: <Categories products={products} categories={categories} currency={settings.currency} onNavigate={navigate} />,
    'stock-in': <StockMove products={products} transactions={transactions} currency={settings.currency} defaultType="in" />,
    'stock-out': <StockMove products={products} transactions={transactions} currency={settings.currency} defaultType="out" />,
    transactions: <Transactions products={products} transactions={transactions} currency={settings.currency} />,
    reports: <Reports products={products} transactions={transactions} categories={categories} currency={settings.currency} />,
    data: <DataBackup products={products} transactions={transactions} categories={categories} />,
    settings: <Settings settings={settings} categories={categories} products={products} />,
  };

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        onNavigate={navigate}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        alertsCount={alertsCount}
      />
      <main className="main">
        <header className="topbar">
          <div>
            <span className="topbar-business">{settings.businessName || 'Stock. Go'}</span>
            <span className="topbar-view">{view.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</span>
          </div>
          <div className="topbar-right">
            {alertsCount > 0 && <span className="topbar-alert">{alertsCount} stock alert{alertsCount > 1 ? 's' : ''}</span>}
            <span className="topbar-avatar">{(settings.ownerName || 'S')[0].toUpperCase()}</span>
          </div>
        </header>
        {pages[view]}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
