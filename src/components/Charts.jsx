export function BarChart({ data, currency }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.inQty, d.outQty)));
  return (
    <div className="barchart">
      <div className="barchart-plot">
        {data.map((d, i) => (
          <div className="barchart-group" key={i} title={`${d.label}: In ${d.inQty} / Out ${d.outQty}`}>
            <div className="barchart-bars">
              <div className="barchart-bar bar-in" style={{ height: `${(d.inQty / max) * 100}%` }} />
              <div className="barchart-bar bar-out" style={{ height: `${(d.outQty / max) * 100}%` }} />
            </div>
            <span className="barchart-label">{d.label}</span>
          </div>
        ))}
      </div>
      <div className="barchart-legend">
        <span><i className="dot dot-in" /> Stock In</span>
        <span><i className="dot dot-out" /> Stock Out</span>
      </div>
    </div>
  );
}

export function DonutChart({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const colors = ['#0d4f84', '#2e7d32', '#ef6c00', '#00838f', '#6d4c41', '#455a64', '#ad1457', '#558b2f', '#f9a825', '#283593', '#4e342e', '#37474f'];
  let offset = 0;
  const stops = data.map((d, i) => {
    const pct = (d.value / total) * 100;
    const stop = `${colors[i % colors.length]} ${offset}% ${offset + pct}%`;
    offset += pct;
    return stop;
  });
  const background = `conic-gradient(${stops.join(', ')})`;

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ background }}>
        <div className="donut-hole">
          <strong>{data.length}</strong>
          <span>categories</span>
        </div>
      </div>
      <ul className="donut-legend">
        {data.slice(0, 6).map((d, i) => (
          <li key={d.category}>
            <i className="dot" style={{ background: colors[i % colors.length] }} />
            <span className="legend-name">{d.category}</span>
            <span className="legend-value">{((d.value / total) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MiniSparkline({ data }) {
  const max = Math.max(1, ...data.map((d) => d.outQty));
  return (
    <div className="sparkline">
      {data.map((d, i) => (
        <div key={i} className="sparkline-col" style={{ height: `${Math.max(6, (d.outQty / max) * 100)}%` }} title={`${d.label}: ${d.outQty} out`} />
      ))}
    </div>
  );
}
