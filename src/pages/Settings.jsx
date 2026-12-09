import { useState } from 'react';
import { saveSettings } from '../lib/inventory.js';
import { useToast } from '../components/UI.jsx';
import { UNITS } from '../lib/seed.js';

export default function Settings({ settings, categories, products }) {
  const toast = useToast();
  const [form, setForm] = useState({
    businessName: settings.businessName || '',
    ownerName: settings.ownerName || '',
    currency: settings.currency || '$',
    lowStockGlobal: settings.lowStockGlobal ?? 10,
  });

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function submit(e) {
    e.preventDefault();
    saveSettings({
      businessName: form.businessName.trim() || 'Stock. Go',
      ownerName: form.ownerName.trim(),
      currency: form.currency || '$',
      lowStockGlobal: Number(form.lowStockGlobal) || 10,
    });
    toast('Settings saved');
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="page-sub">Business profile and app preferences</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><h2>Business profile</h2></div>
          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <div className="field">
                <label>Business name</label>
                <input value={form.businessName} onChange={(e) => set('businessName', e.target.value)} placeholder="Stock. Go" />
              </div>
              <div className="field">
                <label>Owner / manager</label>
                <input value={form.ownerName} onChange={(e) => set('ownerName', e.target.value)} placeholder="Your name" />
              </div>
              <div className="field">
                <label>Currency symbol</label>
                <select value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                  {['$', '€', '£', '₹', '¥', 'R'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Default low-stock threshold</label>
                <input type="number" min="0" value={form.lowStockGlobal} onChange={(e) => set('lowStockGlobal', e.target.value)} />
              </div>
            </div>
            <div className="modal-actions">
              <button type="submit" className="btn btn-primary">Save settings</button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-head"><h2>About this app</h2></div>
          <ul className="about-list">
            <li><strong>Stock. Go</strong> — offline-first inventory management for small shops and wholesalers.</li>
            <li>{products.length} products across {categories.length} categories are stored on this device.</li>
            <li>All data persists in your browser and works without an internet connection.</li>
            <li>Use <strong>Backup &amp; Data</strong> to move your data to another device or keep it safe.</li>
            <li>Units available: {UNITS.join(', ')}.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
