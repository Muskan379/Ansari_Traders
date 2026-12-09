import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from './inventory.js';

const BRAND = [13, 79, 132];

function docHeader(doc, title, subtitle) {
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Stock. Go', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Inventory Management', 14, 19);
  doc.setFontSize(11);
  doc.text(title, 196, 12, { align: 'right' });
  if (subtitle) doc.setFontSize(8);
  doc.text(subtitle, 196, 19, { align: 'right' });
  doc.setTextColor(0, 0, 0);
}

function docFooter(doc) {
  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Generated ${formatDateTime(new Date().toISOString())}  |  Page ${i} of ${pages}`, 105, 292, { align: 'center' });
  }
}

function tableStyles() {
  return {
    headStyles: { fillColor: BRAND, textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [244, 247, 250] },
    margin: { top: 34 },
  };
}

export function exportStockSheetPDF(products, categories, currency = '$') {
  const doc = new jsPDF();
  docHeader(doc, 'Stock Sheet', 'All products, current quantities');

  const lowStyle = { fillColor: [255, 235, 238], textColor: [183, 28, 28] };

  autoTable(doc, {
    ...tableStyles(),
    startY: 34,
    head: [['Product', 'Category', 'Unit', 'Qty', 'Low Limit', `Cost (${currency})`, `Price (${currency})`, `Value (${currency})`, 'Status']],
    body: products.map((p) => {
      const status = p.quantity === 0 ? 'Out of stock' : p.quantity <= p.lowStockLimit ? 'Low' : 'OK';
      const row = [
        p.name,
        p.category,
        p.unit,
        p.quantity,
        p.lowStockLimit,
        Number(p.purchasePrice).toFixed(2),
        Number(p.sellingPrice).toFixed(2),
        (p.quantity * p.purchasePrice).toFixed(2),
        status,
      ];
      row.rowStyles = status === 'OK' ? null : lowStyle;
      return row;
    }),
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        const v = data.cell.raw;
        if (v === 'Out of stock' || v === 'Low') {
          data.cell.styles.textColor = [183, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    foot: [[
      'Totals', '', '', '',
      products.reduce((s, p) => s + p.quantity, 0),
      '', '',
      products.reduce((s, p) => s + p.quantity * p.purchasePrice, 0).toFixed(2), '',
    ]],
    showFoot: 'lastPage',
    footStyles: { fillColor: [230, 236, 242], textColor: 30, fontStyle: 'bold', fontSize: 8 },
  });
  docFooter(doc);
  doc.save('stockgo-stock-sheet.pdf');
}

export function exportTransactionsPDF(transactions, title = 'Transactions', currency = '$') {
  const doc = new jsPDF({ orientation: 'landscape' });
  docHeader(doc, title, `${transactions.length} records`);

  autoTable(doc, {
    ...tableStyles(),
    startY: 34,
    head: [['Date', 'Type', 'Product', 'Qty', 'Unit', `Rate (${currency})`, `Value (${currency})`, 'Reference', 'Note']],
    body: transactions.map((t) => [
      formatDateTime(t.date),
      t.type === 'in' ? 'Stock In' : 'Stock Out',
      t.productName,
      t.quantity,
      t.unit,
      Number(t.rate || 0).toFixed(2),
      (t.quantity * (t.rate || 0)).toFixed(2),
      t.reference || '',
      t.note || '',
    ]),
    columnStyles: { 0: { cellWidth: 38 } },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        data.cell.styles.textColor = data.cell.raw === 'Stock In' ? [27, 94, 32] : [183, 28, 28];
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });
  docFooter(doc);
  doc.save(`stockgo-${title.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

export function exportCategoryReportPDF(breakdown, products, currency = '$') {
  const doc = new jsPDF();
  docHeader(doc, 'Category Report', 'Inventory value by category');

  autoTable(doc, {
    ...tableStyles(),
    startY: 34,
    head: [['Category', 'Products', 'Units in stock', `Stock value (${currency})`, `Retail value (${currency})`]],
    body: breakdown.map((c) => {
      const prods = products.filter((p) => p.category === c.category);
      return [
        c.category,
        c.items,
        c.units,
        c.value.toFixed(2),
        prods.reduce((s, p) => s + p.quantity * p.sellingPrice, 0).toFixed(2),
      ];
    }),
    foot: [[
      'Total',
      breakdown.reduce((s, c) => s + c.items, 0),
      breakdown.reduce((s, c) => s + c.units, 0),
      breakdown.reduce((s, c) => s + c.value, 0).toFixed(2),
      products.reduce((s, p) => s + p.quantity * p.sellingPrice, 0).toFixed(2),
    ]],
    footStyles: { fillColor: [230, 236, 242], textColor: 30, fontStyle: 'bold' },
  });
  docFooter(doc);
  doc.save('stockgo-category-report.pdf');
}

export function exportItemReportPDF(product, transactions, currency = '$') {
  const doc = new jsPDF();
  docHeader(doc, `Item Report: ${product.name}`, `Category: ${product.category} | Current stock: ${product.quantity} ${product.unit}(s)`);

  autoTable(doc, {
    ...tableStyles(),
    startY: 34,
    head: [['Date', 'Type', 'Qty', `Rate (${currency})`, `Value (${currency})`, 'Reference', 'Note']],
    body: transactions.map((t) => [
      formatDateTime(t.date),
      t.type === 'in' ? 'Stock In' : 'Stock Out',
      t.quantity,
      Number(t.rate || 0).toFixed(2),
      (t.quantity * (t.rate || 0)).toFixed(2),
      t.reference || '',
      t.note || '',
    ]),
  });
  docFooter(doc);
  doc.save(`stockgo-item-${product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}.pdf`);
}
