import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, Package } from 'lucide-react';
import { addCategory, renameCategory, deleteCategory, computeStats, formatMoney } from '../lib/inventory.js';
import { ConfirmDialog, useToast } from '../components/UI.jsx';
import { exportCategoryReportPDF } from '../lib/pdf.js';
import { Download } from 'lucide-react';

export default function Categories({ products, categories, currency, onNavigate }) {
  const toast = useToast();
  const [mode, setMode] = useState(null); // null | 'add' | 'edit'
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);

  const breakdown = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      const cur = map.get(p.category) || { items: 0, units: 0, value: 0, low: 0 };
      cur.items += 1;
      cur.units += p.quantity;
      cur.value += p.quantity * p.purchasePrice;
      if (p.quantity <= p.lowStockLimit) cur.low += 1;
      map.set(p.category, cur);
    });
    return map;
  }, [products]);

  function submit(e) {
    e.preventDefault();
    const res = mode === 'add' ? addCategory(name) : renameCategory(editing, name);
    if (!res.ok) { setError(res.error); return; }
    toast(mode === 'add' ? 'Category added' : 'Category renamed');
    setMode(null);
    setName('');
    setError('');
  }

  function askDelete(cat) {
    setConfirm({
      title: `Delete "${cat}"?`,
      message: 'Only empty categories can be deleted. Move its products to another category first.',
      onConfirm: () => {
        const res = deleteCategory(cat);
        if (!res.ok) toast(res.error, 'error');
        else toast('Category deleted');
        setConfirm(null);
      },
    });
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Categories</h1>
          <p className="page-sub">Organise products into groups</p>
        </div>
        <div className="head-actions">
          <button
            className="btn btn-ghost"
            onClick={() => {
              const data = categories.map((c) => {
                const b = breakdown.get(c) || { items: 0, units: 0, value: 0 };
                return { category: c, ...b };
              });
              exportCategoryReportPDF(data, products, currency);
              toast('Category report PDF downloaded');
            }}
          ><Download size={16} /> Report PDF</button>
          <button className="btn btn-primary" onClick={() => { setMode('add'); setName(''); setError(''); }}>
            <Plus size={16} /> New Category
          </button>
        </div>
      </div>

      <div className="cat-grid">
        {categories.map((c) => {
          const b = breakdown.get(c) || { items: 0, units: 0, value: 0, low: 0 };
          return (
            <div className="card cat-card" key={c}>
              <div className="cat-head">
                <div className="cat-icon"><Package size={18} /></div>
                <div className="cat-actions">
                  <button className="icon-btn" title="Rename" onClick={() => { setMode('edit'); setEditing(c); setName(c); setError(''); }}>
                    <Pencil size={15} />
                  </button>
                  <button className="icon-btn icon-danger" title="Delete" onClick={() => askDelete(c)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <h3>{c}</h3>
              <div className="cat-stats">
                <span><strong>{b.items}</strong> products</span>
                <span><strong>{b.units}</strong> units</span>
                <span><strong>{formatMoney(b.value, currency)}</strong> value</span>
              </div>
              {b.low > 0 && <span className="pill pill-warn cat-alert">{b.low} low / out</span>}
              <button className="btn btn-ghost btn-sm cat-link" onClick={() => onNavigate('products')}>View products</button>
            </div>
          );
        })}
        {categories.length === 0 && (
          <div className="card empty-state"><Package size={28} /><p>No categories yet. Add one to get started.</p></div>
        )}
      </div>

      {mode && (
        <div className="modal-overlay" onClick={() => setMode(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{mode === 'add' ? 'New Category' : 'Rename Category'}</h3>
              <button className="icon-btn" onClick={() => setMode(null)}><X size={18} /></button>
            </div>
            <form onSubmit={submit}>
              <div className={`field ${error ? 'field-error' : ''}`}>
                <label>Category name *</label>
                <input value={name} onChange={(e) => { setName(e.target.value); setError(''); }} autoFocus />
                {error && <span className="error-msg">{error}</span>}
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setMode(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{mode === 'add' ? 'Add' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
