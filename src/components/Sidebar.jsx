import {
  LayoutDashboard, Package, Layers, ArrowDownToLine, ArrowUpFromLine,
  FileBarChart, Settings, DatabaseBackup, Menu, X,
} from 'lucide-react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'stock-in', label: 'Stock In', icon: ArrowDownToLine },
  { id: 'stock-out', label: 'Stock Out', icon: ArrowUpFromLine },
  { id: 'transactions', label: 'Transactions', icon: FileBarChart },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
  { id: 'data', label: 'Backup & Data', icon: DatabaseBackup },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ view, onNavigate, open, onClose, alertsCount }) {
  return (
    <>
      <div className={`sidebar-backdrop ${open ? 'visible' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">SG</div>
          <div>
            <span className="brand-name">Stock. Go</span>
            <span className="brand-sub">Inventory Manager</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="sidebar-nav">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${view === id ? 'active' : ''}`}
              onClick={() => onNavigate(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'products' && alertsCount > 0 && <span className="nav-badge">{alertsCount}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="offline-dot" />
          Works offline · Data stored on this device
        </div>
      </aside>
      <button className="mobile-menu-btn" onClick={() => onNavigate('__toggle')} aria-label="Open menu">
        <Menu size={22} />
      </button>
    </>
  );
}
