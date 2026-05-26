// V2 — customizable widget system
// Widget shape: { id, type, metric, scope, title?, span? }
//   type:   'donut' | 'sparkline' | 'kpi' | 'bars'
//   metric: see METRICS catalog below
//   scope:  'fleet' | <hostId>
//   span:   3 | 4 | 6 | 12 (cols out of 12)

const WIDGET_CSS = `
.widget-grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 14px; }
.w { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; position: relative; overflow: hidden; transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s; min-height: 132px; display: flex; flex-direction: column; }
.w:hover { border-color: var(--line2); }
.w.editing { cursor: grab; }
.w.editing:hover { box-shadow: var(--shadow); }
.w.dragging { opacity: 0.4; cursor: grabbing; }
.w.drop-target { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent) inset; }
.w-add { background: transparent; border: 1.5px dashed var(--line2); border-radius: 14px; padding: 16px; min-height: 132px; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: var(--dim); font: inherit; font-size: 13px; transition: all 0.15s; }
.w-add:hover { border-color: var(--accent); color: var(--accent); background: color-mix(in oklab, var(--accent) 5%, transparent); }
.w-add .plus { font-size: 22px; font-weight: 300; line-height: 1; }

.w-head { display: flex; align-items: baseline; gap: 8px; }
.w-head .label { font-size: 11px; color: var(--dim); letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.w-head .scope { font-size: 10px; color: var(--dim2); letter-spacing: 0.06em; }

.w-controls { position: absolute; top: 10px; right: 10px; display: flex; gap: 4px; opacity: 0; transition: opacity 0.15s; }
.w:hover .w-controls, .w.editing .w-controls { opacity: 1; }
.w-controls button { background: var(--panel); border: 1px solid var(--line2); width: 24px; height: 24px; border-radius: 6px; padding: 0; cursor: pointer; color: var(--text); display: grid; place-items: center; font-size: 11px; }
.w-controls button:hover { color: var(--accent); border-color: var(--accent); }
.w-controls button.danger:hover { color: var(--red); border-color: var(--red); }

.w-kpi .value { font-size: 32px; font-weight: 600; letter-spacing: -0.02em; margin-top: 8px; font-variant-numeric: tabular-nums; }
.w-kpi .value small { font-size: 14px; color: var(--dim); font-weight: 500; margin-left: 4px; }
.w-kpi .sub { font-size: 11.5px; color: var(--dim); margin-top: 4px; }

.w-donut { display: flex; align-items: center; gap: 16px; flex: 1; }
.w-donut .donut-wrap { flex-shrink: 0; }
.w-donut .text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.w-donut .text .num { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.w-donut .text .num small { font-size: 12px; color: var(--dim); font-weight: 500; margin-left: 3px; }
.w-donut .text .sub { font-size: 11.5px; color: var(--dim); }

.w-spark .top { display: flex; align-items: baseline; justify-content: space-between; }
.w-spark .top .value { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.w-spark .top .value small { font-size: 12px; color: var(--dim); font-weight: 500; margin-left: 3px; }
.w-spark .top .sub { font-size: 11px; color: var(--dim); }
.w-spark .chart-wrap { margin-top: 10px; flex: 1; min-height: 50px; }

.w-bars { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; flex: 1; }
.w-bars .row { display: grid; grid-template-columns: 100px 1fr 50px; gap: 10px; align-items: center; font-size: 12px; }
.w-bars .row .n { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 500; }
.w-bars .row .track { height: 6px; background: var(--line2); border-radius: 999px; overflow: hidden; }
.w-bars .row .fill { height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.6s ease; }
.w-bars .row .v { text-align: right; font-variant-numeric: tabular-nums; color: var(--dim); font-size: 11.5px; }
`;

// ── Metric catalog ──────────────────────────────────────────────────────
// resolve(metric, scope, { hosts, containers }) → { value, max, formatted, unit, label, accent }
function resolveMetric(metric, scope, { hosts, containers }) {
  const host = scope === 'fleet' ? null : hosts.find((h) => h.id === scope);
  const scopeLabel = scope === 'fleet' ? 'Fleet' : host?.name || scope;

  switch (metric) {
    case 'cpu': {
      const val = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.cpu.used, 0) / hosts.length
        : host?.cpu.used || 0;
      const cores = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.cpu.cores, 0)
        : host?.cpu.cores;
      return { value: val, max: 100, formatted: `${val.toFixed(0)}%`, unit: '%', label: 'CPU', scopeLabel, sub: `${cores} cores`, color: 'var(--accent)' };
    }
    case 'ram': {
      const used = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.ram.used, 0)
        : host?.ram.used || 0;
      const total = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.ram.total, 0)
        : host?.ram.total || 1;
      const pct = (used / total) * 100;
      return { value: pct, max: 100, formatted: `${used.toFixed(0)} / ${total} GB`, unit: '%', label: 'Memory', scopeLabel, sub: `${pct.toFixed(0)}% used`, color: 'var(--accent2)' };
    }
    case 'gpu': {
      const target = host || hosts.find((h) => h.gpu.used != null);
      if (!target || target.gpu.used == null) return { value: 0, max: 100, formatted: 'no GPU', label: 'GPU', scopeLabel, sub: '—', color: '#fbbf24', empty: true };
      return { value: target.gpu.used, max: 100, formatted: `${target.gpu.used.toFixed(0)}%`, unit: '%', label: 'GPU', scopeLabel, sub: `${target.gpu.model} · ${target.gpu.temp}°C`, color: '#fbbf24' };
    }
    case 'net.rx': {
      const rx = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.net.rx, 0)
        : host?.net.rx || 0;
      return { value: rx, max: null, formatted: `${rx.toFixed(0)} Mbps`, unit: 'Mbps', label: 'Network ↓', scopeLabel, sub: 'Download', color: '#4ade80' };
    }
    case 'net.tx': {
      const tx = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.net.tx, 0)
        : host?.net.tx || 0;
      return { value: tx, max: null, formatted: `${tx.toFixed(0)} Mbps`, unit: 'Mbps', label: 'Network ↑', scopeLabel, sub: 'Upload', color: 'var(--accent)' };
    }
    case 'net.total': {
      const rx = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.net.rx, 0)
        : host?.net.rx || 0;
      const tx = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.net.tx, 0)
        : host?.net.tx || 0;
      return { value: rx + tx, max: null, formatted: `${(rx+tx).toFixed(0)} Mbps`, unit: 'Mbps', label: 'Network', scopeLabel, sub: `↓${rx.toFixed(0)} ↑${tx.toFixed(0)}`, color: 'var(--accent)' };
    }
    case 'disk': {
      const used = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.disk.used, 0)
        : host?.disk.used || 0;
      const total = scope === 'fleet'
        ? hosts.reduce((s, h) => s + h.disk.total, 0)
        : host?.disk.total || 1;
      const pct = (used / total) * 100;
      return { value: pct, max: 100, formatted: `${(used/1000).toFixed(2)} / ${(total/1000).toFixed(1)} TB`, unit: '%', label: 'Disk', scopeLabel, sub: `${pct.toFixed(0)}% used`, color: '#fb7185' };
    }
    case 'workloads.running': {
      const running = containers.filter((c) => c.status === 'running').length;
      const total = containers.length || 1;
      const pct = (running / total) * 100;
      const issues = containers.filter((c) => c.status === 'stopped' || c.status === 'degraded').length;
      return { value: pct, max: 100, formatted: `${running} / ${total}`, unit: '%', label: 'Workloads', scopeLabel, sub: issues > 0 ? `${issues} attention` : 'all green', color: 'var(--green)' };
    }
    case 'cpu.top': {
      const rows = [...containers]
        .filter((c) => c.status === 'running' && (scope === 'fleet' || c.host === scope))
        .sort((a, b) => b.cpu - a.cpu).slice(0, 5)
        .map((c) => ({ key: c.name, label: c.name, value: c.cpu, formatted: `${c.cpu.toFixed(1)}%` }));
      const mx = Math.max(...rows.map((r) => r.value), 1);
      return { rows, max: mx, label: 'Top CPU', scopeLabel, sub: 'by container', color: 'var(--accent)' };
    }
    case 'ram.top': {
      const rows = [...containers]
        .filter((c) => c.status === 'running' && (scope === 'fleet' || c.host === scope))
        .sort((a, b) => b.ram - a.ram).slice(0, 5)
        .map((c) => ({ key: c.name, label: c.name, value: c.ram, formatted: c.ram >= 1024 ? `${(c.ram/1024).toFixed(2)} GB` : `${c.ram.toFixed(0)} MB` }));
      const mx = Math.max(...rows.map((r) => r.value), 1);
      return { rows, max: mx, label: 'Top RAM', scopeLabel, sub: 'by container', color: 'var(--accent2)' };
    }
    case 'uptime': {
      const up = host?.uptime || hosts[0]?.uptime || '—';
      return { value: up, formatted: up, label: 'Uptime', scopeLabel, sub: host?.name || 'host', color: 'var(--accent)' };
    }
    default:
      return { value: 0, formatted: '—', label: metric, scopeLabel, sub: '—', color: 'var(--accent)' };
  }
}

// ── Widget renderer ─────────────────────────────────────────────────────
function Widget({ widget, hosts, containers, history, editing, onRemove, onEdit, ...drag }) {
  const m = resolveMetric(widget.metric, widget.scope, { hosts, containers });
  const title = widget.title || `${m.label}${widget.scope !== 'fleet' ? ' · ' + m.scopeLabel : ''}`;

  let body = null;
  if (widget.type === 'donut') {
    body = (
      <div className="w-donut">
        <div className="donut-wrap"><Donut value={m.value || 0} color={m.color} size={72} stroke={7} /></div>
        <div className="text">
          <div className="num">{m.formatted}</div>
          <div className="sub">{m.sub}</div>
        </div>
      </div>
    );
  } else if (widget.type === 'kpi') {
    body = (
      <div className="w-kpi" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div className="value">{m.formatted}</div>
        <div className="sub">{m.sub}</div>
      </div>
    );
  } else if (widget.type === 'sparkline') {
    const hist = history || [];
    body = (
      <div className="w-spark" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div className="top">
          <div className="value">{m.formatted}</div>
          <div className="sub">{m.sub}</div>
        </div>
        <div className="chart-wrap">
          <MiniChart hist={hist} color={m.color} height={60} />
        </div>
      </div>
    );
  } else if (widget.type === 'bars') {
    body = (
      <div className="w-bars">
        {m.rows && m.rows.length > 0 ? m.rows.map((r) => (
          <div key={r.key} className="row">
            <span className="n">{r.label}</span>
            <span className="track"><span className="fill" style={{ width: `${(r.value / m.max) * 100}%`, background: m.color }} /></span>
            <span className="v">{r.formatted}</span>
          </div>
        )) : <div style={{ color: 'var(--dim)', fontSize: 12, fontStyle: 'italic' }}>No running containers.</div>}
      </div>
    );
  }

  return (
    <div
      className={`w ${editing ? 'editing' : ''} ${drag.dragging ? 'dragging' : ''} ${drag.dropTarget ? 'drop-target' : ''}`}
      style={{ gridColumn: `span ${widget.span || 3}` }}
      draggable={editing}
      onDragStart={drag.onDragStart}
      onDragEnd={drag.onDragEnd}
      onDragOver={drag.onDragOver}
      onDragLeave={drag.onDragLeave}
      onDrop={drag.onDrop}
    >
      <div className="w-head">
        <span className="label">{title}</span>
        <span className="scope">{m.scopeLabel}</span>
      </div>
      {body}
      <div className="w-controls">
        <button title="Edit widget" onClick={(e) => { e.stopPropagation(); onEdit(); }}>✎</button>
        <button className="danger" title="Remove" onClick={(e) => { e.stopPropagation(); onRemove(); }}>×</button>
      </div>
    </div>
  );
}

window.Widget = Widget;
window.resolveMetric = resolveMetric;
window.WIDGET_CSS = WIDGET_CSS;
