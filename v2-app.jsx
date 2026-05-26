// V2 — main app
// State management for container actions, drawer, tweaks, toast notifications.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "midnight",
  "accent": "#60a5fa",
  "accent2": "",
  "density": "regular",
  "bgStyle": "dim",
  "boxStyle": "solid",
  "panelColor": "",
  "useGradient": false,
  "gradientFrom": "#3b82f6",
  "gradientTo": "#a855f7",
  "gradientAngle": "135deg",
  "useBoxGradient": false,
  "boxGradientFrom": "#1e293b",
  "boxGradientTo": "#0f172a",
  "boxGradientAngle": "135deg",
  "showStopped": true,
  "groupByHost": false
}/*EDITMODE-END*/;

const STORAGE_KEY = 'hearth.containers.v1';
const WIDGETS_KEY = 'hearth.widgets.v1';
const HOSTS_KEY = 'hearth.hosts.v1';
const NAME_KEY = 'hearth.name.v1';
const LOGO_KEY = 'hearth.logo.v1';
const BG_KEY = 'hearth.bg.v1';
const SECTION_NAMES_KEY = 'hearth.sectionNames.v1';

function loadSectionNames() {
  try {
    const raw = localStorage.getItem(SECTION_NAMES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return { overview: 'Overview', workloads: 'Workloads', ...parsed };
    }
  } catch (e) { /* ignore */ }
  return { overview: 'Overview', workloads: 'Workloads' };
}
function saveSectionNames(v) {
  try { localStorage.setItem(SECTION_NAMES_KEY, JSON.stringify(v)); } catch (e) { /* ignore */ }
}

function loadDashboardName() {
  try {
    const v = localStorage.getItem(NAME_KEY);
    if (v && v.trim()) return v;
  } catch (e) { /* ignore */ }
  return 'Hearth';
}
function saveDashboardName(v) {
  try { localStorage.setItem(NAME_KEY, v); } catch (e) { /* ignore */ }
}

function loadLogo() {
  try { return localStorage.getItem(LOGO_KEY) || null; } catch (e) { return null; }
}
function saveLogo(v) {
  try {
    if (v) localStorage.setItem(LOGO_KEY, v);
    else localStorage.removeItem(LOGO_KEY);
  } catch (e) { /* quota — silently swallow, user will see no logo */ }
}

function loadBg() {
  try { return localStorage.getItem(BG_KEY) || null; } catch (e) { return null; }
}
function saveBg(v) {
  try {
    if (v) localStorage.setItem(BG_KEY, v);
    else localStorage.removeItem(BG_KEY);
  } catch (e) { /* quota */ }
}

// Read an image file as a data URL, downscaling to max `maxDim` px on
// the longest side so it fits in localStorage. SVGs pass through.
function readImageFile(file, maxDim = 128) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const dataUrl = reader.result;
      if (file.type === 'image/svg+xml') { resolve(dataUrl); return; }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        // JPEG saves a lot of space for photographs.
        resolve(canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// Read a File as a data URL for the logo (128px max).
function readLogoFile(file) {
  return readImageFile(file, 128);
}

function loadContainerDefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (e) { /* ignore */ }
  return CONTAINERS.map((c) => ({ ...c }));
}

function saveContainerDefs(defs) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(defs)); } catch (e) { /* ignore */ }
}

function loadHostDefs() {
  try {
    const raw = localStorage.getItem(HOSTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (e) { /* ignore */ }
  return HOSTS.map((h) => ({ ...h }));
}

function saveHostDefs(defs) {
  try { localStorage.setItem(HOSTS_KEY, JSON.stringify(defs)); } catch (e) { /* ignore */ }
}

const DEFAULT_WIDGETS = [
  { id: 'w-net',       metric: 'net.total',         type: 'sparkline', scope: 'fleet', span: 6, title: 'Network throughput' },
  { id: 'w-workloads', metric: 'workloads.running', type: 'donut',     scope: 'fleet', span: 3 },
  { id: 'w-uptime',    metric: 'uptime',            type: 'kpi',       scope: 'atlas', span: 3, title: 'Atlas uptime' },
  { id: 'w-cpu',       metric: 'cpu',               type: 'donut',     scope: 'fleet', span: 3 },
  { id: 'w-ram',       metric: 'ram',               type: 'donut',     scope: 'fleet', span: 3 },
  { id: 'w-gpu',       metric: 'gpu',               type: 'donut',     scope: 'olympus', span: 3, title: 'Olympus GPU' },
  { id: 'w-disk',      metric: 'disk',              type: 'donut',     scope: 'fleet', span: 3 },
  { id: 'w-top-cpu',   metric: 'cpu.top',           type: 'bars',      scope: 'fleet', span: 6 },
  { id: 'w-top-ram',   metric: 'ram.top',           type: 'bars',      scope: 'fleet', span: 6 },
];

function loadWidgets() {
  try {
    const raw = localStorage.getItem(WIDGETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* ignore */ }
  return DEFAULT_WIDGETS.map((w) => ({ ...w }));
}

function saveWidgets(widgets) {
  try { localStorage.setItem(WIDGETS_KEY, JSON.stringify(widgets)); } catch (e) { /* ignore */ }
}

function newWidgetId() { return 'w-' + Math.random().toString(36).slice(2, 9); }

function LogoMark({ name, src, onUpload, onClear }) {
  const inputRef = React.useRef(null);
  const [err, setErr] = React.useState(null);

  const pick = () => inputRef.current?.click();
  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setErr('not an image'); setTimeout(() => setErr(null), 2000); return; }
    try {
      const dataUrl = await readLogoFile(file);
      onUpload(dataUrl);
    } catch (e) { setErr('decode failed'); setTimeout(() => setErr(null), 2000); }
  };

  return (
    <div className="logo-mark" onClick={pick} title="Click to upload a logo">
      {src
        ? <img src={src} alt="logo" draggable={false} />
        : <span>{(name || '?').charAt(0).toUpperCase()}</span>}
      {src && (
        <button
          className="logo-clear"
          onClick={(e) => { e.stopPropagation(); onClear(); }}
          title="Remove custom logo"
        >×</button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        style={{ display: 'none' }}
        onChange={onPick}
      />
      {err && <span className="logo-err">{err}</span>}
    </div>
  );
}

function EditableName({ value, onChange }) {
  const ref = React.useRef(null);
  const commit = () => {
    const v = (ref.current?.textContent || '').trim();
    onChange(v || 'Dashboard');
  };
  return (
    <span
      className="editable-name"
      ref={ref}
      contentEditable
      spellCheck={false}
      suppressContentEditableWarning
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
        if (e.key === 'Escape') { e.target.textContent = value; e.target.blur(); }
      }}
      title="Click to rename"
    >{value}</span>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [containerDefs, setContainerDefs] = React.useState(loadContainerDefs);
  const [hostDefs, setHostDefs] = React.useState(loadHostDefs);
  const [dashboardName, setDashboardName] = React.useState(loadDashboardName);
  React.useEffect(() => { saveDashboardName(dashboardName); }, [dashboardName]);
  const [logoSrc, setLogoSrc] = React.useState(loadLogo);
  React.useEffect(() => { saveLogo(logoSrc); }, [logoSrc]);
  const [bgSrc, setBgSrc] = React.useState(loadBg);
  React.useEffect(() => { saveBg(bgSrc); }, [bgSrc]);
  const [sectionNames, setSectionNames] = React.useState(loadSectionNames);
  React.useEffect(() => { saveSectionNames(sectionNames); }, [sectionNames]);
  const setSectionName = (k, v) => setSectionNames((s) => ({ ...s, [k]: v }));
  const { hosts, containers: liveContainers, tick } = useLiveData(2, containerDefs, hostDefs);

  // Persist any changes to container definitions
  React.useEffect(() => { saveContainerDefs(containerDefs); }, [containerDefs]);
  React.useEffect(() => { saveHostDefs(hostDefs); }, [hostDefs]);

  // Overrides for status/uptime per container (start/stop/restart actions)
  // shape: { [id]: { status, up, since } }
  const [overrides, setOverrides] = React.useState({});
  const [drawerId, setDrawerId] = React.useState(null);
  const [filter, setFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [toasts, setToasts] = React.useState([]);
  // editor: { mode: 'new'|'edit', initial?: container }
  const [editor, setEditor] = React.useState(null);
  // hostEditor: { mode: 'new'|'edit', initial?: host }
  const [hostEditor, setHostEditor] = React.useState(null);
  // mobile tab navigation
  const [mobileTab, setMobileTab] = React.useState('dashboard');

  // Widgets
  const [widgets, setWidgets] = React.useState(loadWidgets);
  React.useEffect(() => { saveWidgets(widgets); }, [widgets]);
  // picker: null | { initial?: widget }
  const [picker, setPicker] = React.useState(null);
  const [editMode, setEditMode] = React.useState(false);
  const [dragId, setDragId] = React.useState(null);
  const [dropTargetId, setDropTargetId] = React.useState(null);

  // Merge overrides into live container data
  const containers = liveContainers.map((c) => {
    const o = overrides[c.id];
    if (!o) return c;
    return { ...c, status: o.status, up: o.up ?? c.up, cpu: ['stopped','starting','stopping'].includes(o.status) ? 0 : c.cpu, ram: o.status === 'stopped' ? 0 : c.ram };
  });

  // Histories. metrics keyed by `${metric}@${scope}` for sparkline widgets.
  const histRef = React.useRef({ rx: [], tx: [], perContainer: {}, metrics: {} });
  React.useEffect(() => {
    const rx = hosts.reduce((s, h) => s + h.net.rx, 0);
    const tx = hosts.reduce((s, h) => s + h.net.tx, 0);
    histRef.current.rx = [...histRef.current.rx, rx].slice(-40);
    histRef.current.tx = [...histRef.current.tx, tx].slice(-40);
    // per-container cpu/ram hist for drawer chart
    containers.forEach((c) => {
      const ex = histRef.current.perContainer[c.id] || { cpu: [], ram: [] };
      ex.cpu = [...ex.cpu, c.cpu].slice(-30);
      ex.ram = [...ex.ram, c.ram].slice(-30);
      histRef.current.perContainer[c.id] = ex;
    });
    // per-widget-metric history (sparkline widgets)
    widgets.forEach((w) => {
      if (w.type !== 'sparkline') return;
      const key = `${w.metric}@${w.scope}`;
      const m = resolveMetric(w.metric, w.scope, { hosts, containers });
      const arr = histRef.current.metrics[key] || [];
      const next = typeof m.value === 'number' ? m.value : 0;
      histRef.current.metrics[key] = [...arr, next].slice(-40);
    });
  }, [tick]);

  // ── Toast helper ──
  const toast = React.useCallback((msg) => {
    const id = Math.random().toString(36).slice(2, 8);
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 2600);
  }, []);

  // ── Action handler ──
  const onAction = React.useCallback((id, action) => {
    const c = liveContainers.find((x) => x.id === id);
    if (!c) return;
    if (action === 'start') {
      setOverrides((o) => ({ ...o, [id]: { status: 'starting', up: '—' } }));
      toast(`Starting ${c.name}…`);
      setTimeout(() => {
        setOverrides((o) => ({ ...o, [id]: { status: 'running', up: '0s', since: Date.now() } }));
        toast(`${c.name} is running`);
      }, 1400);
    } else if (action === 'stop') {
      setOverrides((o) => ({ ...o, [id]: { status: 'stopping', up: c.up } }));
      toast(`Stopping ${c.name}…`);
      setTimeout(() => {
        setOverrides((o) => ({ ...o, [id]: { status: 'stopped', up: '—' } }));
        toast(`${c.name} stopped`);
      }, 900);
    } else if (action === 'restart') {
      setOverrides((o) => ({ ...o, [id]: { status: 'restarting', up: '—' } }));
      toast(`Restarting ${c.name}…`);
      setTimeout(() => {
        setOverrides((o) => ({ ...o, [id]: { status: 'running', up: '0s', since: Date.now() } }));
        toast(`${c.name} restarted`);
      }, 1700);
    }
  }, [liveContainers, toast]);

  // ── Editor handlers ──
  const onSaveContainer = React.useCallback((data) => {
    setContainerDefs((defs) => {
      const exists = defs.some((c) => c.id === data.id);
      if (exists) {
        return defs.map((c) => c.id === data.id ? { ...c, ...data } : c);
      }
      return [...defs, data];
    });
    // Also reset any override (so the new status from the form sticks)
    setOverrides((o) => {
      const n = { ...o };
      delete n[data.id];
      return n;
    });
    toast(editor?.mode === 'new' ? `Added ${data.name}` : `Saved ${data.name}`);
    setEditor(null);
  }, [editor, toast]);

  const onDeleteContainer = React.useCallback((id) => {
    const c = containerDefs.find((x) => x.id === id);
    setContainerDefs((defs) => defs.filter((x) => x.id !== id));
    setOverrides((o) => {
      const n = { ...o };
      delete n[id];
      return n;
    });
    if (drawerId === id) setDrawerId(null);
    setEditor(null);
    toast(`Removed ${c?.name || id}`);
  }, [containerDefs, drawerId, toast]);

  const onResetAll = React.useCallback(() => {
    if (!window.confirm('Reset all workloads and overrides back to the defaults? Your edits will be lost.')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    setContainerDefs(CONTAINERS.map((c) => ({ ...c })));
    setOverrides({});
    toast('Reset to defaults');
  }, [toast]);

  // ── Host handlers ──
  const onSaveHost = React.useCallback((data) => {
    setHostDefs((defs) => {
      const exists = defs.some((h) => h.id === data.id);
      if (exists) return defs.map((h) => h.id === data.id ? { ...h, ...data } : h);
      return [...defs, data];
    });
    toast(hostEditor?.mode === 'new' ? `Added host ${data.name}` : `Saved ${data.name}`);
    setHostEditor(null);
  }, [hostEditor, toast]);

  const onDeleteHost = React.useCallback((id) => {
    const h = hostDefs.find((x) => x.id === id);
    setHostDefs((defs) => defs.filter((x) => x.id !== id));
    if (filter === id) setFilter('all');
    setHostEditor(null);
    toast(`Removed host ${h?.name || id}`);
  }, [hostDefs, filter, toast]);

  const onResetHosts = React.useCallback(() => {
    if (!window.confirm('Reset hosts back to the defaults?')) return;
    try { localStorage.removeItem(HOSTS_KEY); } catch (e) {}
    setHostDefs(HOSTS.map((h) => ({ ...h })));
    toast('Hosts reset');
  }, [toast]);

  // ── Widget handlers ──
  const onSaveWidget = React.useCallback((data) => {
    setWidgets((ws) => {
      const idx = data.id ? ws.findIndex((w) => w.id === data.id) : -1;
      if (idx >= 0) {
        const next = [...ws];
        next[idx] = { ...next[idx], ...data };
        return next;
      }
      return [...ws, { ...data, id: data.id || newWidgetId() }];
    });
    toast(data.id ? 'Widget updated' : 'Widget added');
    setPicker(null);
  }, [toast]);

  const onRemoveWidget = React.useCallback((id) => {
    setWidgets((ws) => ws.filter((w) => w.id !== id));
    toast('Widget removed');
  }, [toast]);

  const onResetWidgets = React.useCallback(() => {
    if (!window.confirm('Reset the widget layout back to the defaults?')) return;
    try { localStorage.removeItem(WIDGETS_KEY); } catch (e) {}
    setWidgets(DEFAULT_WIDGETS.map((w) => ({ ...w })));
    toast('Widgets reset');
  }, [toast]);

  // ── Drag handlers ──
  const startDrag = (id) => (e) => {
    setDragId(id);
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); } catch (_) {}
  };
  const endDrag = () => { setDragId(null); setDropTargetId(null); };
  const overDrop = (id) => (e) => {
    if (!dragId || dragId === id) return;
    e.preventDefault();
    try { e.dataTransfer.dropEffect = 'move'; } catch (_) {}
    if (dropTargetId !== id) setDropTargetId(id);
  };
  const leaveDrop = (id) => () => {
    if (dropTargetId === id) setDropTargetId(null);
  };
  const onDrop = (overId) => (e) => {
    e.preventDefault();
    const src = dragId;
    setDragId(null);
    setDropTargetId(null);
    if (!src || src === overId) return;
    setWidgets((ws) => {
      const srcIdx = ws.findIndex((w) => w.id === src);
      const dstIdx = ws.findIndex((w) => w.id === overId);
      if (srcIdx < 0 || dstIdx < 0) return ws;
      const next = [...ws];
      const [moved] = next.splice(srcIdx, 1);
      next.splice(dstIdx, 0, moved);
      return next;
    });
  };

  // ── Filtering ──
  const visible = containers.filter((c) => {
    if (filter !== 'all' && filter !== 'issues' && c.host !== filter) return false;
    if (filter === 'issues' && c.status === 'running') return false;
    if (!t.showStopped && c.status === 'stopped' && filter !== 'issues') return false;
    if (search && !(`${c.name} ${c.image}`).toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // ── Totals ──
  const totalRunning = containers.filter((c) => c.status === 'running').length;
  const totalIssues = containers.filter((c) => c.status === 'stopped' || c.status === 'degraded').length;
  const cpuAvg = hosts.reduce((s, h) => s + h.cpu.used, 0) / hosts.length;
  const ramUsed = hosts.reduce((s, h) => s + h.ram.used, 0);
  const ramTotal = hosts.reduce((s, h) => s + h.ram.total, 0);
  const ramPct = (ramUsed / ramTotal) * 100;
  const netRx = hosts.reduce((s, h) => s + h.net.rx, 0);
  const netTx = hosts.reduce((s, h) => s + h.net.tx, 0);

  const drawerContainer = drawerId ? containers.find((c) => c.id === drawerId) : null;
  const drawerHost = drawerContainer ? hosts.find((h) => h.id === drawerContainer.host) : null;
  const drawerHist = drawerContainer ? (histRef.current.perContainer[drawerContainer.id] || { cpu: [], ram: [] }) : { cpu: [], ram: [] };

  // ── Render groups ──
  const groups = t.groupByHost
    ? hosts.map((h) => ({ host: h, rows: visible.filter((c) => c.host === h.id) })).filter((g) => g.rows.length)
    : null;

  return (
    <div
      className={`app ${bgSrc ? 'has-bg' : ''} ${t.useGradient ? 'has-gradient' : ''} ${t.useBoxGradient ? 'has-box-gradient' : ''} bg-${t.bgStyle || 'dim'} box-${t.boxStyle || 'solid'}`}
      style={buildVars({ ...t, backgroundImage: bgSrc })}
      data-mobile-tab={mobileTab}
    >
      <style dangerouslySetInnerHTML={{ __html: APP_CSS + WIDGET_CSS }} />

      <header className="topbar">
        <div className="logo">
          <LogoMark name={dashboardName} src={logoSrc} onUpload={setLogoSrc} onClear={() => setLogoSrc(null)} />
          <div>
            <div><EditableName value={dashboardName} onChange={setDashboardName} /></div>
            <div className="logo-sub">Homelab · {hosts.length} hosts · {containers.length} workloads</div>
          </div>
        </div>
        <input
          type="text"
          className="topbar-search"
          placeholder="Search containers…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            background: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--text)',
            padding: '8px 12px', borderRadius: 8, font: 'inherit', fontSize: 13, width: 240, outline: 'none',
            marginLeft: 'auto',
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
          onBlur={(e) => e.target.style.borderColor = 'var(--line)'}
        />
        <div className="live-pill" style={{ marginLeft: 0 }}><span className="dot" /> Live · {tick}s</div>
        <button
          className={`mode-toggle ${editMode ? 'on' : ''}`}
          onClick={() => setEditMode((v) => !v)}
          title={editMode ? 'Exit edit mode' : 'Edit dashboard (add hosts, workloads, widgets, rearrange)'}
        >
          {editMode ? '✓ Done' : '✎ Edit'}
        </button>
        <MenuBar items={[{
          id: 'settings',
          label: <span className="settings-gear" aria-label="Settings">⚙</span>,
          align: 'right',
          wide: true,
          hideChev: true,
          children: [
            { kind: 'section', label: 'Surface' },
            { kind: 'radio',
              value: t.theme,
              options: [
                { value: 'midnight', label: 'Midnight' },
                { value: 'graphite', label: 'Graphite' },
                { value: 'paper',    label: 'Paper' },
              ],
              onChange: (v) => setTweak('theme', v),
            },
            { kind: 'section', label: 'Accent' },
            { kind: 'swatches',
              value: t.accent,
              options: ['#60a5fa', '#34d17a', '#fbbf24', '#a78bfa'],
              onChange: (v) => setTweak('accent', v),
            },
            { kind: 'color', label: 'Primary',
              value: t.accent,
              onChange: (v) => setTweak('accent', v),
            },
            { kind: 'color', label: 'Secondary', sub: 'leave blank to auto-pair',
              value: t.accent2,
              onChange: (v) => setTweak('accent2', v),
              onClear: () => setTweak('accent2', ''),
            },
            { kind: 'section', label: 'Background' },
            { kind: 'image', label: 'Choose image…',
              value: bgSrc,
              accept: 'image/png,image/jpeg,image/webp,image/svg+xml',
              read: (file) => readImageFile(file, 1600),
              onChange: setBgSrc,
            },
            { kind: 'radio',
              value: t.bgStyle,
              options: [
                { value: 'clean', label: 'Clean' },
                { value: 'dim',   label: 'Dim' },
                { value: 'blur',  label: 'Blur' },
                { value: 'tint',  label: 'Tint' },
              ],
              onChange: (v) => setTweak('bgStyle', v),
            },
            { kind: 'section', label: 'Page gradient' },
            { kind: 'toggle', label: 'Use page gradient', value: t.useGradient,
              onChange: (v) => setTweak('useGradient', v) },
            ...(t.useGradient ? [{
              kind: 'gradient',
              from: t.gradientFrom,
              to: t.gradientTo,
              angle: t.gradientAngle,
              presets: [
                { label: 'Aurora',  from: '#34d399', to: '#a855f7', angle: '135deg' },
                { label: 'Sunset',  from: '#fb923c', to: '#be185d', angle: '135deg' },
                { label: 'Ocean',   from: '#0ea5e9', to: '#1e3a8a', angle: '180deg' },
                { label: 'Cyber',   from: '#ec4899', to: '#06b6d4', angle: '90deg'  },
                { label: 'Forest',  from: '#10b981', to: '#064e3b', angle: '180deg' },
                { label: 'Inferno', from: '#ef4444', to: '#fbbf24', angle: '135deg' },
              ],
              onChange: (patch) => {
                const next = {};
                if (patch.from)  next.gradientFrom = patch.from;
                if (patch.to)    next.gradientTo = patch.to;
                if (patch.angle) next.gradientAngle = patch.angle;
                setTweak(next);
              },
            }] : []),
            { kind: 'section', label: 'Box gradient' },
            { kind: 'toggle', label: 'Use box gradient', value: t.useBoxGradient,
              onChange: (v) => setTweak('useBoxGradient', v) },
            ...(t.useBoxGradient ? [{
              kind: 'gradient',
              from: t.boxGradientFrom,
              to: t.boxGradientTo,
              angle: t.boxGradientAngle,
              presets: [
                { label: 'Obsidian',   from: '#1a1a1a', to: '#0a0a0a', angle: '135deg' },
                { label: 'Midnight',   from: '#1e293b', to: '#0f172a', angle: '135deg' },
                { label: 'Slate',      from: '#334155', to: '#1e293b', angle: '135deg' },
                { label: 'Deep sea',   from: '#0c2340', to: '#01101f', angle: '180deg' },
                { label: 'Plum',       from: '#2a1146', to: '#0f0420', angle: '135deg' },
                { label: 'Pine',       from: '#0f3b2e', to: '#04140f', angle: '135deg' },
                { label: 'Carbon',     from: '#2c2c34', to: '#15151a', angle: '180deg' },
                { label: 'Indigo',     from: '#1e1b4b', to: '#0c0a2e', angle: '135deg' },
                { label: 'Ember',      from: '#3d0f12', to: '#160405', angle: '135deg' },
                { label: 'Mocha',      from: '#3a2e26', to: '#1a1410', angle: '135deg' },
                { label: 'Forest',     from: '#1a2e1e', to: '#0a160e', angle: '135deg' },
                { label: 'Steel',      from: '#374151', to: '#111827', angle: '180deg' },
              ],
              onChange: (patch) => {
                const next = {};
                if (patch.from)  next.boxGradientFrom = patch.from;
                if (patch.to)    next.boxGradientTo = patch.to;
                if (patch.angle) next.boxGradientAngle = patch.angle;
                setTweak(next);
              },
            }] : []),
            { kind: 'section', label: 'Boxes' },
            { kind: 'radio',
              value: t.boxStyle,
              options: [
                { value: 'solid', label: 'Solid' },
                { value: 'glass', label: 'Glass' },
              ],
              onChange: (v) => setTweak('boxStyle', v),
            },
            { kind: 'color', label: 'Box color', sub: 'leave blank for theme default',
              value: t.panelColor || '#14161c',
              onChange: (v) => setTweak('panelColor', v),
              onClear: () => setTweak('panelColor', ''),
            },
            { kind: 'section', label: 'Density' },
            { kind: 'radio',
              value: t.density,
              options: [
                { value: 'compact', label: 'Compact' },
                { value: 'regular', label: 'Regular' },
                { value: 'comfy',   label: 'Comfy' },
              ],
              onChange: (v) => setTweak('density', v),
            },
            { kind: 'divider' },
            { kind: 'section', label: 'Layout' },
            { kind: 'toggle', label: 'Group by host', value: t.groupByHost,
              onChange: (v) => setTweak('groupByHost', v) },
            { kind: 'toggle', label: 'Show stopped',  value: t.showStopped,
              onChange: (v) => setTweak('showStopped', v) },
            { kind: 'divider' },
            { kind: 'section', label: 'Add' },
            { kind: 'action', label: 'Add host…',     icon: '+', onClick: () => setHostEditor({ mode: 'new' }) },
            { kind: 'action', label: 'Add workload…', icon: '+', onClick: () => setEditor({ mode: 'new' }) },
            { kind: 'action', label: 'Add widget…',   icon: '+', onClick: () => setPicker({}) },
            { kind: 'divider' },
            { kind: 'section', label: 'Reset' },
            { kind: 'action', label: 'Reset widget layout', danger: true, onClick: onResetWidgets },
            { kind: 'action', label: 'Reset workloads',     danger: true, onClick: onResetAll },
            { kind: 'action', label: 'Reset hosts',         danger: true, onClick: onResetHosts },
          ],
        }]} />
      </header>

      <div className="body">
        <div className="mobile-dashboard">
        {/* Hosts */}
        <div className={`hosts ${editMode ? 'edit-mode' : ''}`}>
          {hosts.map((h) => (
            <HostCard
              key={h.id}
              host={h}
              runningCount={containers.filter((c) => c.host === h.id && c.status === 'running').length}
              active={filter === h.id}
              onClick={() => setFilter((f) => f === h.id ? 'all' : h.id)}
              onEdit={editMode ? () => setHostEditor({ mode: 'edit', initial: hostDefs.find((x) => x.id === h.id) || h }) : null}
            />
          ))}
          {editMode && (
            <button
              className="host-add"
              onClick={() => setHostEditor({ mode: 'new' })}
              title="Add a host (Docker / Proxmox / LXC)"
            >
              <span className="plus">+</span>
              <span>Add host</span>
            </button>
          )}
        </div>

        {/* Stats hero — customizable widget grid */}
        <div className="containers-head" style={{ marginTop: 2 }}>
          <h2><EditableName value={sectionNames.overview} onChange={(v) => setSectionName('overview', v)} /><span className="count">{widgets.length} widgets</span></h2>
          {editMode && (
            <div className="tabs">
              <button
                className="tab"
                style={{ borderStyle: 'dashed', color: 'var(--accent)', borderColor: 'var(--accent)' }}
                onClick={() => setPicker({})}
              >
                + Add widget
              </button>
              <span style={{ fontSize: 11.5, color: 'var(--dim)', alignSelf: 'center', marginLeft: 4 }}>drag to rearrange</span>
            </div>
          )}
        </div>

        <div className="widget-grid">
          {widgets.map((w) => (
            <Widget
              key={w.id}
              widget={w}
              hosts={hosts}
              containers={containers}
              history={histRef.current.metrics[`${w.metric}@${w.scope}`] || []}
              editing={editMode}
              dragging={dragId === w.id}
              dropTarget={dropTargetId === w.id}
              onDragStart={startDrag(w.id)}
              onDragEnd={endDrag}
              onDragOver={overDrop(w.id)}
              onDragLeave={leaveDrop(w.id)}
              onDrop={onDrop(w.id)}
              onRemove={() => onRemoveWidget(w.id)}
              onEdit={() => setPicker({ initial: w })}
            />
          ))}
          {editMode && (
            <button
              className="w-add"
              style={{ gridColumn: 'span 3' }}
              onClick={() => setPicker({})}
              title="Add a widget"
            >
              <span className="plus">+</span>
              <span>Add widget</span>
            </button>
          )}
        </div>

        </div>{/* /mobile-dashboard */}

        <div className="mobile-workloads">
        {/* Mobile search */}
        <div className="mobile-search-bar">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="8.5" cy="8.5" r="5"/><path d="M13 13l3.5 3.5" strokeLinecap="round"/></svg>
          <input
            type="text"
            placeholder="Search containers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--dim)', cursor: 'pointer', padding: 0, fontSize: 16, lineHeight: 1 }}>×</button>
          )}
        </div>

        {/* Containers */}
        <div className="containers-head">
          <h2><EditableName value={sectionNames.workloads} onChange={(v) => setSectionName('workloads', v)} /><span className="count">{visible.length} of {containers.length}</span></h2>
          <div className="tabs">
            <button className={`tab ${filter==='all'?'on':''}`} onClick={() => setFilter('all')}>All</button>
            {hosts.map((h) => (
              <button key={h.id} className={`tab ${filter===h.id?'on':''}`} onClick={() => setFilter(h.id)}>
                {h.name}<span className="badge">{containers.filter((c) => c.host === h.id).length}</span>
              </button>
            ))}
            <button className={`tab ${filter==='issues'?'on':''}`} onClick={() => setFilter('issues')}>
              Issues{totalIssues > 0 && <span className="badge" style={{ background: 'var(--red)', color: 'white' }}>{totalIssues}</span>}
            </button>
            {editMode && (
              <button
                className="tab"
                style={{ borderStyle: 'dashed', color: 'var(--accent)', borderColor: 'var(--accent)', marginLeft: 6 }}
                onClick={() => setEditor({ mode: 'new' })}
                title="Add a new container or VM to the dashboard"
              >
                + Add workload
              </button>
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="empty-state">
            <h3>{containers.length === 0 ? 'No workloads yet' : 'Nothing here'}</h3>
            <p>{containers.length === 0 ? 'Add your first container or VM to start monitoring.' : search ? `No containers match "${search}".` : 'No workloads match the current filter.'}</p>
            <button className="btn primary" style={{ marginTop: 14 }} onClick={() => setEditor({ mode: 'new' })}>
              + Add workload
            </button>
          </div>
        ) : t.groupByHost ? (
          groups.map(({ host, rows }) => (
            <div key={host.id}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '6px 0 10px' }}>
                <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.02em' }}>{host.name}</div>
                <div className={`host-kind ${host.kind.toLowerCase()}`} style={{ alignSelf: 'center' }}>{host.kind}</div>
                <div style={{ fontSize: 11.5, color: 'var(--dim)' }}>{rows.length} workloads</div>
                <div style={{ flex: 1, height: 1, background: 'var(--line)', margin: '0 4px' }} />
              </div>
              <div className="grid">
                {rows.map((c) => (
                  <ContainerCard
                    key={c.id}
                    container={c}
                    host={host}
                    onOpenDetail={setDrawerId}
                    onAction={onAction}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="grid">
            {visible.map((c) => (
              <ContainerCard
                key={c.id}
                container={c}
                host={hosts.find((h) => h.id === c.host)}
                onOpenDetail={setDrawerId}
                onAction={onAction}
              />
            ))}
          </div>
        )}

        </div>{/* /mobile-workloads */}

        <div style={{ height: 24 }} />
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="mobile-tabbar">
        <button className={`mobile-tabbar-btn ${mobileTab === 'dashboard' ? 'active' : ''}`} onClick={() => setMobileTab('dashboard')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          Dashboard
        </button>
        <button className={`mobile-tabbar-btn ${mobileTab === 'workloads' ? 'active' : ''}`} onClick={() => setMobileTab('workloads')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3" opacity="0"/>
            <path d="M3 9h4m0 0a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2m-10 0v6m0 0a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2m0-6v6"/>
          </svg>
          {sectionNames.workloads}
        </button>
      </nav>

      {/* Drawer */}
      {drawerContainer && (
        <Drawer
          container={drawerContainer}
          host={drawerHost}
          cpuHist={drawerHist.cpu}
          ramHist={drawerHist.ram}
          onClose={() => setDrawerId(null)}
          onAction={onAction}
          onEdit={() => setEditor({ mode: 'edit', initial: containerDefs.find((c) => c.id === drawerContainer.id) || drawerContainer })}
          onDelete={() => onDeleteContainer(drawerContainer.id)}
        />
      )}

      {/* Editor */}
      {editor && (
        <ContainerEditor
          mode={editor.mode}
          initial={editor.initial}
          hosts={hosts}
          existingIds={containerDefs.map((c) => c.id)}
          onSave={onSaveContainer}
          onDelete={editor.mode === 'edit' ? onDeleteContainer : null}
          onClose={() => setEditor(null)}
        />
      )}

      {/* Widget picker */}
      {picker && (
        <WidgetPicker
          initial={picker.initial}
          hosts={hosts}
          containers={containers}
          onSave={onSaveWidget}
          onClose={() => setPicker(null)}
        />
      )}

      {/* Host editor */}
      {hostEditor && (
        <HostEditor
          mode={hostEditor.mode}
          initial={hostEditor.initial}
          existingIds={hostDefs.map((h) => h.id)}
          onSave={onSaveHost}
          onDelete={hostEditor.mode === 'edit' ? onDeleteHost : null}
          onClose={() => setHostEditor(null)}
        />
      )}

      {/* Toasts */}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast"><span className="dot" />{t.msg}</div>
        ))}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
