// V2 — widget picker modal

const METRIC_OPTIONS = [
  { id: 'cpu',               label: 'CPU usage',         types: ['donut', 'sparkline', 'kpi'], icon: '⚡' },
  { id: 'ram',               label: 'Memory',            types: ['donut', 'sparkline', 'kpi'], icon: '▥' },
  { id: 'gpu',               label: 'GPU usage',         types: ['donut', 'kpi'],              icon: '◈' },
  { id: 'disk',              label: 'Disk usage',        types: ['donut', 'kpi'],              icon: '◉' },
  { id: 'net.rx',            label: 'Network download',  types: ['sparkline', 'kpi'],          icon: '↓' },
  { id: 'net.tx',            label: 'Network upload',    types: ['sparkline', 'kpi'],          icon: '↑' },
  { id: 'net.total',         label: 'Network total',     types: ['sparkline', 'kpi'],          icon: '⇅' },
  { id: 'workloads.running', label: 'Workloads health',  types: ['donut', 'kpi'],              icon: '◐' },
  { id: 'cpu.top',           label: 'Top CPU consumers', types: ['bars'],                      icon: '▤' },
  { id: 'ram.top',           label: 'Top RAM consumers', types: ['bars'],                      icon: '▣' },
  { id: 'uptime',            label: 'Uptime',            types: ['kpi'],                       icon: '⏱' },
];

const TYPE_OPTIONS = [
  { id: 'donut',     label: 'Donut',     hint: 'Percentage / ratio',     defaultSpan: 3 },
  { id: 'sparkline', label: 'Sparkline', hint: 'Live trend over time',   defaultSpan: 4 },
  { id: 'kpi',       label: 'Big number', hint: 'Plain value',           defaultSpan: 3 },
  { id: 'bars',      label: 'Top bars',   hint: 'Ranked list',           defaultSpan: 6 },
];

const SPAN_OPTIONS = [
  { v: 3,  label: 'S',   sub: '¼' },
  { v: 4,  label: 'M',   sub: '⅓' },
  { v: 6,  label: 'L',   sub: '½' },
  { v: 12, label: 'XL',  sub: 'Full' },
];

const PICKER_CSS = `
.pk-overlay { position: fixed; inset: 0; background: rgba(8,9,12,0.6); backdrop-filter: blur(3px); z-index: 50; display: grid; place-items: center; animation: fade 0.2s ease; }
.pk-modal { background: var(--bg); border: 1px solid var(--line); border-radius: 16px; width: 720px; max-width: 94vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.5); animation: popIn 0.2s ease; }
.pk-head { padding: 18px 22px 14px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 10px; }
.pk-head h3 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.pk-head .badge { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; background: var(--panel2); color: var(--dim); }
.pk-head .close { margin-left: auto; background: transparent; border: 1px solid var(--line); border-radius: 8px; padding: 5px 10px; color: var(--dim); cursor: pointer; font: inherit; font-size: 11px; }
.pk-head .close:hover { color: var(--text); border-color: var(--line2); }

.pk-body { padding: 18px 22px; display: grid; grid-template-columns: 1.4fr 1fr; gap: 22px; }
.pk-section { margin-bottom: 18px; }
.pk-section h4 { margin: 0 0 8px; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--dim); font-weight: 600; }

.pk-metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.pk-metric { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 9px 11px; cursor: pointer; font: inherit; color: var(--text); display: flex; align-items: center; gap: 8px; text-align: left; transition: all 0.15s; }
.pk-metric:hover { border-color: var(--line2); }
.pk-metric.on { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 12%, var(--panel)); }
.pk-metric .ico { font-size: 14px; color: var(--accent); width: 18px; text-align: center; }
.pk-metric .l { font-size: 12px; font-weight: 500; }

.pk-row { display: flex; gap: 6px; flex-wrap: wrap; }
.pk-pill { background: var(--panel); border: 1px solid var(--line); border-radius: 999px; padding: 6px 14px; cursor: pointer; font: inherit; font-size: 12px; color: var(--text); transition: all 0.15s; }
.pk-pill:hover { border-color: var(--line2); }
.pk-pill.on { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 14%, var(--panel)); color: var(--accent); }
.pk-pill[disabled] { opacity: 0.35; cursor: not-allowed; }
.pk-pill .hint { font-size: 10px; color: var(--dim); margin-left: 6px; }

.pk-span { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.pk-span button { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 8px 4px; cursor: pointer; font: inherit; color: var(--text); display: flex; flex-direction: column; align-items: center; gap: 1px; }
.pk-span button.on { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 12%, var(--panel)); color: var(--accent); }
.pk-span button .l { font-weight: 600; font-size: 12px; }
.pk-span button .s { font-size: 9px; color: var(--dim); letter-spacing: 0.08em; }
.pk-span button.on .s { color: var(--accent); }

.pk-title-input { background: var(--panel); border: 1px solid var(--line); color: var(--text); padding: 8px 11px; border-radius: 8px; font: inherit; font-size: 13px; outline: none; width: 100%; box-sizing: border-box; }
.pk-title-input:focus { border-color: var(--accent); }

.pk-preview { background: var(--panel2); border: 1px dashed var(--line2); border-radius: 12px; padding: 14px; min-height: 200px; display: flex; flex-direction: column; gap: 10px; }
.pk-preview .l { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--dim); }
.pk-preview .frame { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; min-height: 132px; display: flex; flex-direction: column; position: relative; }

.pk-foot { padding: 14px 22px; border-top: 1px solid var(--line); display: flex; gap: 8px; justify-content: flex-end; align-items: center; }
`;

function WidgetPicker({ initial, hosts, containers, onSave, onClose }) {
  const isNew = !initial;
  const [metric, setMetric] = React.useState(initial?.metric || 'cpu');
  const [type, setType] = React.useState(initial?.type || 'donut');
  const [scope, setScope] = React.useState(initial?.scope || 'fleet');
  const [span, setSpan] = React.useState(initial?.span || 3);
  const [title, setTitle] = React.useState(initial?.title || '');

  const metricDef = METRIC_OPTIONS.find((m) => m.id === metric);

  // When metric changes, ensure a compatible type is selected
  React.useEffect(() => {
    if (!metricDef.types.includes(type)) {
      const newType = metricDef.types[0];
      setType(newType);
      const td = TYPE_OPTIONS.find((t) => t.id === newType);
      if (td && !initial) setSpan(td.defaultSpan);
    }
  }, [metric]);

  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const submit = () => {
    onSave({
      id: initial?.id,
      metric,
      type,
      scope,
      span,
      title: title.trim() || undefined,
    });
  };

  // Preview widget — show with current data, no drag
  const previewWidget = { id: 'preview', metric, type, scope, span: 12, title: title.trim() || undefined };
  const previewHist = type === 'sparkline'
    ? Array.from({ length: 16 }, (_, i) => 40 + Math.sin(i * 0.6) * 20 + Math.random() * 8)
    : [];

  return (
    <div className="pk-overlay" onClick={onClose}>
      <style dangerouslySetInnerHTML={{ __html: PICKER_CSS }} />
      <div className="pk-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pk-head">
          <h3>{isNew ? 'Add a widget' : 'Edit widget'}</h3>
          <span className="badge">{isNew ? 'NEW' : 'EDIT'}</span>
          <button className="close" onClick={onClose}>Esc ✕</button>
        </div>

        <div className="pk-body">
          {/* Left: configuration */}
          <div>
            <div className="pk-section">
              <h4>Metric</h4>
              <div className="pk-metric-grid">
                {METRIC_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    className={`pk-metric ${metric === m.id ? 'on' : ''}`}
                    onClick={() => setMetric(m.id)}
                  >
                    <span className="ico">{m.icon}</span>
                    <span className="l">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pk-section">
              <h4>Visualization</h4>
              <div className="pk-row">
                {TYPE_OPTIONS.map((tp) => {
                  const ok = metricDef.types.includes(tp.id);
                  return (
                    <button
                      key={tp.id}
                      className={`pk-pill ${type === tp.id ? 'on' : ''}`}
                      disabled={!ok}
                      onClick={() => ok && setType(tp.id)}
                      title={ok ? tp.hint : `Not available for ${metricDef.label}`}
                    >
                      {tp.label}<span className="hint">{tp.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pk-section">
              <h4>Scope</h4>
              <div className="pk-row">
                <button className={`pk-pill ${scope === 'fleet' ? 'on' : ''}`} onClick={() => setScope('fleet')}>Fleet (all hosts)</button>
                {hosts.map((h) => (
                  <button key={h.id} className={`pk-pill ${scope === h.id ? 'on' : ''}`} onClick={() => setScope(h.id)}>{h.name}</button>
                ))}
              </div>
            </div>

            <div className="pk-section">
              <h4>Width</h4>
              <div className="pk-span">
                {SPAN_OPTIONS.map((s) => (
                  <button key={s.v} className={span === s.v ? 'on' : ''} onClick={() => setSpan(s.v)}>
                    <span className="l">{s.label}</span>
                    <span className="s">{s.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pk-section">
              <h4>Title (optional)</h4>
              <input
                className="pk-title-input"
                type="text"
                placeholder={`Default: "${metricDef.label}${scope !== 'fleet' ? ' · ' + (hosts.find(h => h.id === scope)?.name || scope) : ''}"`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          {/* Right: preview */}
          <div>
            <div className="pk-preview">
              <div className="l">Preview</div>
              <Widget
                widget={previewWidget}
                hosts={hosts}
                containers={containers}
                history={previewHist}
                editing={false}
                onRemove={() => {}}
                onEdit={() => {}}
              />
            </div>
          </div>
        </div>

        <div className="pk-foot">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit}>{isNew ? 'Add widget' : 'Save changes'}</button>
        </div>
      </div>
    </div>
  );
}

window.WidgetPicker = WidgetPicker;
window.METRIC_OPTIONS = METRIC_OPTIONS;
window.TYPE_OPTIONS = TYPE_OPTIONS;
