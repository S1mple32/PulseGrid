// V2 — full prototype
// Bento Stack dashboard with working container actions, logs drawer,
// and theme/density tweaks.

const PALETTES = {
  midnight: { bg: '#0a0b0e', panel: '#14161c', panel2: '#1a1d25', line: '#23262f', line2: '#2e323d', text: '#e7e9ee', dim: '#8a8f9c', dim2: '#5b6070' },
  graphite: { bg: '#0f0f10', panel: '#191919', panel2: '#1f1f20', line: '#262626', line2: '#323232', text: '#f4f4f5', dim: '#9b9ba1', dim2: '#5c5c63' },
  paper:    { bg: '#f7f5f1', panel: '#ffffff', panel2: '#f0ede5', line: '#e6e2d8', line2: '#d4cfc1', text: '#1c1d20', dim: '#74767e', dim2: '#a8a9af' },
};

const ACCENTS = {
  '#60a5fa': { primary: '#60a5fa', secondary: '#a78bfa' }, // blue
  '#34d17a': { primary: '#34d17a', secondary: '#60a5fa' }, // green
  '#fbbf24': { primary: '#fbbf24', secondary: '#f97316' }, // amber
  '#a78bfa': { primary: '#a78bfa', secondary: '#ec4899' }, // violet
};

const STATUS = {
  green: '#4ade80',
  red:   '#f43f5e',
  amber: '#fbbf24',
};

function buildVars(t) {
  const pal = PALETTES[t.theme] || PALETTES.midnight;
  const preset = ACCENTS[t.accent];
  const primary = t.accent || (preset && preset.primary) || '#60a5fa';
  const secondary = (t.accent2 && t.accent2.trim()) || (preset && preset.secondary) || primary;
  const acc = { primary, secondary };
  const isLight = t.theme === 'paper';
  const density = { compact: { row: 10, gap: 10, pad: 16 }, regular: { row: 14, gap: 14, pad: 22 }, comfy: { row: 18, gap: 18, pad: 28 } }[t.density] || { row: 14, gap: 14, pad: 22 };
  const vars = {
    '--bg': pal.bg,
    '--panel': (t.panelColor && t.panelColor.trim()) ? t.panelColor : pal.panel,
    '--panel2': pal.panel2,
    '--line': pal.line,
    '--line2': pal.line2,
    '--text': pal.text,
    '--dim': pal.dim,
    '--dim2': pal.dim2,
    '--accent': acc.primary,
    '--accent2': acc.secondary,
    '--green': STATUS.green,
    '--red': STATUS.red,
    '--amber': STATUS.amber,
    '--shadow': isLight ? '0 6px 24px rgba(20,22,28,0.06)' : '0 6px 24px rgba(0,0,0,0.4)',
    '--row-pad-y': `${density.row}px`,
    '--card-gap': `${density.gap}px`,
    '--body-pad': `${density.pad}px`,
    colorScheme: isLight ? 'light' : 'dark',
  };
  if (t.backgroundImage) {
    vars['--bg-image'] = `url("${t.backgroundImage}")`;
  } else {
    vars['--bg-image'] = 'none';
  }
  if (t.useGradient && t.gradientFrom && t.gradientTo) {
    vars['--bg-gradient'] = `linear-gradient(${t.gradientAngle || '135deg'}, ${t.gradientFrom}, ${t.gradientTo})`;
  } else {
    vars['--bg-gradient'] = 'none';
  }
  if (t.useBoxGradient && t.boxGradientFrom && t.boxGradientTo) {
    vars['--box-gradient'] = `linear-gradient(${t.boxGradientAngle || '135deg'}, ${t.boxGradientFrom}, ${t.boxGradientTo})`;
  } else {
    vars['--box-gradient'] = 'none';
  }
  return vars;
}

// ── App-level CSS (uses CSS vars from buildVars) ────────────────────────
const APP_CSS = `
.app { font-family: 'Inter', system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); width: 100%; min-height: 100vh; font-size: 13px; position: relative; isolation: isolate; }

/* ── Background image layers ──────────────────────────────────────────── */
.app.has-bg::before {
  content: '';
  position: fixed;
  inset: 0;
  background-image: var(--bg-image);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  z-index: -2;
  pointer-events: none;
}
.app.has-bg.bg-blur::before { filter: blur(28px) saturate(1.08); transform: scale(1.06); }
.app.has-bg.bg-dim::after {
  content: '';
  position: fixed;
  inset: 0;
  background: linear-gradient(to bottom,
    color-mix(in oklab, var(--bg) 78%, transparent),
    color-mix(in oklab, var(--bg) 92%, transparent));
  z-index: -1;
  pointer-events: none;
}
.app.has-bg.bg-tint::after {
  content: '';
  position: fixed;
  inset: 0;
  background: linear-gradient(135deg,
    color-mix(in oklab, var(--accent) 28%, transparent),
    color-mix(in oklab, var(--bg) 70%, transparent));
  z-index: -1;
  pointer-events: none;
}

/* ── Gradient background (separate from image) ────────────────────────── */
.app.has-gradient { background: var(--bg-gradient); }
.app.has-gradient:not(.has-bg)::before { display: none; }
.app.has-bg.has-gradient::before { mix-blend-mode: normal; }
.app.has-bg.has-gradient::after {
  content: '';
  position: fixed;
  inset: 0;
  background: var(--bg-gradient);
  opacity: 0.45;
  z-index: -1;
  pointer-events: none;
  mix-blend-mode: overlay;
}

/* ── Box gradient — paint a gradient across host / card / widget faces ── */
.app.has-box-gradient .host,
.app.has-box-gradient .card,
.app.has-box-gradient .w {
  background: var(--box-gradient) !important;
  border-color: color-mix(in oklab, white 12%, transparent);
}
.app.has-box-gradient.box-glass .host,
.app.has-box-gradient.box-glass .card,
.app.has-box-gradient.box-glass .w {
  background: var(--box-gradient) !important;
  opacity: 0.92;
}

/* ── Glass boxes — translucent panels with backdrop blur ──────────────── */
.app.has-bg.box-glass .host,
.app.has-bg.box-glass .card,
.app.has-bg.box-glass .w {
  background: color-mix(in oklab, var(--panel) 32%, transparent) !important;
  backdrop-filter: blur(22px) saturate(1.2);
  -webkit-backdrop-filter: blur(22px) saturate(1.2);
  border-color: color-mix(in oklab, var(--line2) 70%, transparent);
}
.app.has-bg.box-glass .card:hover,
.app.has-bg.box-glass .host:hover,
.app.has-bg.box-glass .w:hover {
  background: color-mix(in oklab, var(--panel) 45%, transparent) !important;
}
.app.has-bg.box-glass .topbar {
  background: color-mix(in oklab, var(--bg) 55%, transparent);
  backdrop-filter: blur(22px) saturate(1.15);
  -webkit-backdrop-filter: blur(22px) saturate(1.15);
}
.app.has-bg.box-glass .menubar-pop,
.app.has-bg.box-glass .live-pill,
.app.has-bg.box-glass .mode-toggle {
  background: color-mix(in oklab, var(--panel) 60%, transparent);
  backdrop-filter: blur(18px) saturate(1.1);
  -webkit-backdrop-filter: blur(18px) saturate(1.1);
}
.app.has-bg.box-glass .drawer {
  background: color-mix(in oklab, var(--bg) 55%, transparent);
  backdrop-filter: blur(28px) saturate(1.15);
  -webkit-backdrop-filter: blur(28px) saturate(1.15);
}
.app.has-bg.box-glass { background: transparent; }

.topbar { display: flex; align-items: center; gap: 16px; padding: 16px 28px; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: var(--bg); z-index: 30; }
.logo { font-weight: 700; font-size: 16px; letter-spacing: -0.01em; display: flex; align-items: center; gap: 10px; }
.logo-mark { width: 28px; height: 28px; border-radius: 9px; background: linear-gradient(135deg, var(--accent), var(--accent2)); display: grid; place-items: center; color: white; font-size: 14px; font-weight: 700; box-shadow: 0 4px 12px color-mix(in oklab, var(--accent) 30%, transparent); cursor: pointer; position: relative; overflow: hidden; transition: transform 0.12s, box-shadow 0.12s; }
.logo-mark:hover { transform: scale(1.04); }
.logo-mark:has(img) { background: var(--panel); }
.logo-mark img { width: 100%; height: 100%; object-fit: cover; display: block; }
.logo-mark .logo-clear { position: absolute; top: -4px; right: -4px; width: 16px; height: 16px; border-radius: 50%; background: var(--red); color: white; border: 2px solid var(--bg); cursor: pointer; padding: 0; font-size: 10px; line-height: 1; display: grid; place-items: center; opacity: 0; transition: opacity 0.12s; }
.logo-mark:hover .logo-clear { opacity: 1; }
.logo-mark .logo-err { position: absolute; top: 100%; left: 0; margin-top: 4px; font-size: 10px; color: var(--red); white-space: nowrap; background: var(--panel); padding: 2px 6px; border-radius: 4px; border: 1px solid var(--red); }
.logo-sub { color: var(--dim); font-size: 12px; }
.editable-name { outline: none; border-radius: 4px; padding: 0 3px; margin: 0 -3px; cursor: text; transition: background 0.12s, box-shadow 0.12s; }
.editable-name:hover { background: var(--panel); box-shadow: 0 0 0 1px var(--line2); }
.editable-name:focus { background: var(--panel); box-shadow: 0 0 0 1px var(--accent); }
.live-pill { margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--dim); padding: 6px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--panel); }
.mode-toggle { background: var(--panel); border: 1px solid var(--line); color: var(--text); font: inherit; font-size: 12px; padding: 6px 14px; border-radius: 999px; cursor: pointer; transition: all 0.15s; white-space: nowrap; }
.mode-toggle:hover { border-color: var(--line2); color: var(--accent); }
.mode-toggle.on { background: var(--accent); color: #0a0b0e; border-color: var(--accent); font-weight: 600; }
.mode-toggle.on:hover { color: #0a0b0e; filter: brightness(1.05); }
.settings-gear { display: inline-block; font-size: 16px; line-height: 1; color: var(--dim); transition: color 0.12s, transform 0.3s; }
.menubar-btn:has(.settings-gear) { padding: 6px 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--panel); }
.menubar-btn:has(.settings-gear):hover { border-color: var(--line2); }
.menubar-btn:has(.settings-gear):hover .settings-gear { color: var(--accent); transform: rotate(30deg); }
.menubar-btn.open:has(.settings-gear) { border-color: var(--accent); }
.menubar-btn.open:has(.settings-gear) .settings-gear { color: var(--accent); transform: rotate(60deg); }
.live-pill .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 8px var(--green); animation: pulse 2s ease-in-out infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }
.avatar { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #f59e0b, #ef4444); display: grid; place-items: center; font-size: 12px; font-weight: 700; color: white; }

.body { padding: var(--body-pad); display: flex; flex-direction: column; gap: 20px; max-width: 1600px; margin: 0 auto; }

/* Hosts */
.hosts { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 14px; }
.host { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; cursor: pointer; transition: border-color 0.2s, transform 0.15s; }
.host:hover { border-color: var(--line2); }
.host.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset, var(--shadow); }
.host-top { display: flex; align-items: center; justify-content: space-between; }
.host-name { font-weight: 600; font-size: 14.5px; display: flex; align-items: center; gap: 8px; }
.host-name .pip { width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 6px var(--green); }
.host-kind { font-size: 10px; letter-spacing: 0.12em; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; font-weight: 600; }
.host-kind.docker  { background: color-mix(in oklab, #60a5fa 18%, transparent); color: #60a5fa; }
.host-kind.proxmox { background: color-mix(in oklab, #fbbf24 18%, transparent); color: #fbbf24; }
.host-kind.lxc     { background: color-mix(in oklab, #a78bfa 18%, transparent); color: #a78bfa; }
.host-meta { color: var(--dim); font-size: 11.5px; margin-top: 4px; font-variant-numeric: tabular-nums; }
.host-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px; }
.gauge .lbl { font-size: 10px; color: var(--dim); letter-spacing: 0.06em; text-transform: uppercase; display: flex; justify-content: space-between; gap: 4px; }
.gauge .lbl .v { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
.gauge .track { height: 4px; background: var(--line2); border-radius: 999px; overflow: hidden; position: relative; margin-top: 4px; }
.gauge .fill { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, var(--green), var(--accent)); border-radius: 999px; transition: width 0.7s ease; }
.gauge.warn .fill { background: linear-gradient(90deg, var(--amber), var(--red)); }
.host-foot { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); display: flex; gap: 16px; font-size: 11.5px; color: var(--dim); flex-wrap: wrap; }
.host-foot strong { color: var(--text); margin-right: 4px; font-weight: 600; }
.host { position: relative; }
.host-edit { position: absolute; bottom: 10px; right: 10px; background: var(--panel); border: 1px solid var(--line2); width: 26px; height: 26px; border-radius: 7px; cursor: pointer; padding: 0; display: grid; place-items: center; font-size: 12px; color: var(--text); opacity: 0; transition: all 0.15s; z-index: 2; }
.host:hover .host-edit, .hosts.edit-mode .host-edit { opacity: 1; }
.host-edit:hover { color: var(--accent); border-color: var(--accent); }
.host-add { background: transparent; border: 1.5px dashed var(--line2); border-radius: 14px; padding: 16px; min-height: 132px; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: var(--dim); font: inherit; font-size: 13px; transition: all 0.15s; }
.host-add:hover { border-color: var(--accent); color: var(--accent); background: color-mix(in oklab, var(--accent) 5%, transparent); }
.host-add .plus { font-size: 26px; font-weight: 300; line-height: 1; }

/* Stat hero row */
.stats-row { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 14px; }
.stat-card { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; position: relative; overflow: hidden; }
.stat-card .label { font-size: 11px; color: var(--dim); letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; }
.stat-card .value { font-size: 32px; font-weight: 600; letter-spacing: -0.02em; margin-top: 4px; font-variant-numeric: tabular-nums; }
.stat-card .value small { font-size: 14px; color: var(--dim); font-weight: 500; margin-left: 4px; }
.stat-card .sub { font-size: 11.5px; color: var(--dim); margin-top: 4px; }
.stat-card .donut { position: absolute; right: 14px; top: 14px; }
.stat-card .live-strip { margin-top: 10px; }
.stat-card .legend { display: flex; gap: 14px; font-size: 11px; color: var(--dim); margin-top: 8px; }
.stat-card .legend .item { display: flex; align-items: center; gap: 5px; }
.stat-card .legend .swatch { width: 8px; height: 8px; border-radius: 2px; }

/* Container header */
.containers-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.containers-head h2 { font-size: 17px; font-weight: 600; margin: 0; letter-spacing: -0.01em; }
.containers-head .count { color: var(--dim); margin-left: 8px; font-weight: 500; font-size: 13px; }
.containers-head .tabs { display: flex; gap: 4px; flex-wrap: wrap; }
.tab { font-size: 12px; padding: 6px 12px; border-radius: 999px; background: transparent; border: 1px solid var(--line); color: var(--dim); cursor: pointer; font: inherit; transition: all 0.15s; }
.tab:hover { color: var(--text); border-color: var(--line2); }
.tab.on { background: var(--panel); color: var(--text); border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
.tab .badge { display: inline-block; margin-left: 6px; padding: 0 5px; border-radius: 999px; background: var(--line2); color: var(--text); font-size: 10px; font-variant-numeric: tabular-nums; }

/* Container grid */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--card-gap); }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px 14px 12px; cursor: pointer; transition: border-color 0.2s, transform 0.15s, background 0.2s, box-shadow 0.2s; position: relative; text-decoration: none; color: inherit; display: block; }
.card:hover { border-color: var(--line2); background: var(--panel2); box-shadow: var(--shadow); }
.card.stopped { opacity: 0.65; }
.card.stopped:hover { opacity: 0.85; }
.card.busy { opacity: 0.7; pointer-events: none; }
.card-top { display: flex; align-items: center; gap: 8px; }
.card-top .dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; position: relative; }
.card-top .dot.running { background: var(--green); box-shadow: 0 0 0 2px color-mix(in oklab, var(--green) 22%, transparent); }
.card-top .dot.running::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: var(--green); animation: ping 2.4s ease-out infinite; }
.card-top .dot.stopped { background: var(--red); }
.card-top .dot.degraded { background: var(--amber); box-shadow: 0 0 0 2px color-mix(in oklab, var(--amber) 22%, transparent); }
.card-top .dot.starting { background: var(--amber); animation: spin 1s linear infinite; }
@keyframes ping { 0% { transform: scale(1); opacity: 0.5; } 80%,100% { transform: scale(2.4); opacity: 0; } }
@keyframes spin { to { transform: rotate(360deg); } }
.card-top .name { font-weight: 600; font-size: 14px; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.card-top .host-tag { font-size: 9.5px; color: var(--dim); letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 6px; background: var(--panel2); border: 1px solid var(--line); border-radius: 4px; }
.card-top .kind-tag { font-size: 9.5px; letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; font-weight: 600; }
.card-top .kind-tag.vm { background: color-mix(in oklab, #fbbf24 18%, transparent); color: #fbbf24; }
.card-top .kind-tag.lxc { background: color-mix(in oklab, #a78bfa 18%, transparent); color: #a78bfa; }
.card .image { color: var(--dim); font-size: 11px; margin-top: 4px; font-family: 'JetBrains Mono', ui-monospace, monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card .meters { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.card .meter .lbl { font-size: 10px; color: var(--dim); letter-spacing: 0.06em; text-transform: uppercase; }
.card .meter .num { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 1px; }
.card .meter .num small { font-size: 10px; color: var(--dim); font-weight: 500; }
.card .meter .bar { height: 3px; background: var(--line2); border-radius: 999px; overflow: hidden; margin-top: 4px; }
.card .meter .fill { height: 100%; background: var(--accent); border-radius: 999px; transition: width 0.6s ease; }
.card .meter.ram .fill { background: var(--accent2); }
.card .foot { font-size: 11px; color: var(--dim); margin-top: 10px; font-variant-numeric: tabular-nums; display: flex; justify-content: space-between; align-items: center; }
.card .foot .open { color: var(--accent); font-weight: 600; }
.card .actions { position: absolute; top: 10px; right: 10px; display: flex; gap: 4px; opacity: 0; transition: opacity 0.15s; }
.card:hover .actions { opacity: 1; }
.card .actions button { background: var(--panel); border: 1px solid var(--line2); color: var(--text); width: 26px; height: 26px; border-radius: 7px; cursor: pointer; padding: 0; display: grid; place-items: center; font-size: 12px; transition: all 0.15s; }
.card .actions button:hover { color: var(--accent); border-color: var(--accent); }
.card .actions button.danger:hover { color: var(--red); border-color: var(--red); }

/* Toast */
.toasts { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; gap: 8px; z-index: 50; pointer-events: none; }
.toast { background: var(--panel); border: 1px solid var(--line2); border-radius: 10px; padding: 10px 16px; font-size: 13px; color: var(--text); box-shadow: var(--shadow); animation: slideUp 0.25s ease; display: flex; align-items: center; gap: 10px; }
.toast .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
@keyframes slideUp { from { transform: translateY(8px); opacity: 0; } }

/* Drawer */
.drawer-overlay { position: fixed; inset: 0; background: rgba(8,9,12,0.5); backdrop-filter: blur(3px); z-index: 40; animation: fade 0.2s ease; }
@keyframes fade { from { opacity: 0; } }
.drawer { position: fixed; top: 0; right: 0; height: 100vh; width: 540px; max-width: 90vw; background: var(--bg); border-left: 1px solid var(--line); z-index: 41; display: flex; flex-direction: column; box-shadow: -20px 0 60px rgba(0,0,0,0.4); animation: slideIn 0.25s ease; }
@keyframes slideIn { from { transform: translateX(100%); } }
.drawer-head { padding: 18px 22px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 12px; }
.drawer-head .dot { width: 12px; height: 12px; border-radius: 50%; }
.drawer-head .title { font-size: 18px; font-weight: 600; letter-spacing: -0.01em; }
.drawer-head .image { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--dim); margin-top: 2px; }
.drawer-head .close { margin-left: auto; background: transparent; border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px; color: var(--dim); cursor: pointer; font: inherit; }
.drawer-head .close:hover { color: var(--text); border-color: var(--line2); }

.drawer-tabs { display: flex; padding: 0 22px; border-bottom: 1px solid var(--line); gap: 4px; }
.drawer-tab { background: transparent; border: 0; padding: 12px 0; margin-right: 18px; font: inherit; font-size: 13px; color: var(--dim); cursor: pointer; border-bottom: 2px solid transparent; }
.drawer-tab.on { color: var(--text); border-color: var(--accent); }

.drawer-actions { padding: 14px 22px; border-bottom: 1px solid var(--line); display: flex; gap: 8px; flex-wrap: wrap; }
.btn { font: inherit; font-size: 12px; padding: 8px 14px; border-radius: 8px; border: 1px solid var(--line2); background: var(--panel); color: var(--text); cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.15s; }
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #0a0b0e; font-weight: 600; }
.btn.primary:hover { filter: brightness(1.1); color: #0a0b0e; }
.btn.danger { color: var(--red); border-color: color-mix(in oklab, var(--red) 40%, var(--line2)); }
.btn.danger:hover { background: color-mix(in oklab, var(--red) 15%, transparent); border-color: var(--red); }

.drawer-body { flex: 1; overflow-y: auto; min-height: 0; }
.detail-grid { padding: 18px 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 14px 22px; border-bottom: 1px solid var(--line); }
.detail-grid .k { font-size: 10px; color: var(--dim); letter-spacing: 0.14em; text-transform: uppercase; }
.detail-grid .v { font-size: 13px; color: var(--text); margin-top: 3px; font-variant-numeric: tabular-nums; }
.detail-grid .v.mono { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; }

.metric-chart { padding: 18px 22px; border-bottom: 1px solid var(--line); }
.metric-chart .h { display: flex; justify-content: space-between; align-items: baseline; }
.metric-chart .h h4 { margin: 0; font-size: 13px; font-weight: 600; }
.metric-chart .h .val { font-size: 14px; font-variant-numeric: tabular-nums; color: var(--accent); font-weight: 600; }

/* Logs */
.logs { background: var(--panel); padding: 14px 22px; font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 11.5px; line-height: 1.6; }
.logs .line { color: var(--text); display: flex; gap: 10px; padding: 1px 0; }
.logs .line .ts { color: var(--dim2); flex-shrink: 0; }
.logs .line.warn { color: var(--amber); }
.logs .line.crit { color: var(--red); }
.logs-foot { padding: 10px 22px; border-top: 1px solid var(--line); font-size: 10.5px; color: var(--dim); display: flex; justify-content: space-between; letter-spacing: 0.1em; text-transform: uppercase; background: var(--panel); }
.logs-foot .live { color: var(--green); }
.logs-foot .live::before { content: '●'; margin-right: 4px; animation: pulse 1.5s ease-in-out infinite; }

.empty-state { padding: 60px 24px; text-align: center; color: var(--dim); }
.empty-state h3 { margin: 0 0 6px; color: var(--text); font-weight: 600; font-size: 16px; }

/* ── Mobile bottom tab bar ──────────────────────────────────────────────── */
.mobile-tabbar { display: none; }
.mobile-search-bar { display: none; }

@media (max-width: 768px) {
  /* Bottom nav */
  .mobile-tabbar {
    display: flex;
    position: fixed;
    bottom: 0; left: 0; right: 0;
    height: 62px;
    background: var(--panel);
    border-top: 1px solid var(--line);
    z-index: 35;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .mobile-tabbar-btn {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    background: transparent;
    border: none;
    color: var(--dim);
    font: inherit;
    font-size: 10.5px;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: color 0.15s;
    padding: 0;
  }
  .mobile-tabbar-btn.active { color: var(--accent); }
  .mobile-tabbar-btn svg { width: 22px; height: 22px; }

  /* Body padding so content clears the tab bar */
  .body { padding-bottom: 80px !important; }

  /* Toasts clear the tab bar */
  .toasts { bottom: 76px; }

  /* Topbar — hide search and live pill, keep logo + settings */
  .topbar { padding: 12px 16px; gap: 10px; }
  .topbar-search { display: none !important; }
  .live-pill { display: none !important; }
  .mode-toggle { font-size: 11px; padding: 5px 10px; }
  .logo-sub { display: none; }

  /* Show/hide sections based on active tab */
  .app[data-mobile-tab="dashboard"] .mobile-workloads { display: none; }
  .app[data-mobile-tab="workloads"] .mobile-dashboard { display: none; }

  /* Mobile search bar inside workloads */
  .mobile-search-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 8px 12px;
  }
  .mobile-search-bar { display: flex; }
  .mobile-search-bar input {
    flex: 1;
    background: transparent;
    border: none;
    color: var(--text);
    font: inherit;
    font-size: 13px;
    outline: none;
  }
  .mobile-search-bar input::placeholder { color: var(--dim); }
  .mobile-search-bar svg { color: var(--dim); flex-shrink: 0; width: 15px; height: 15px; }

  /* Single-column host cards */
  .hosts { grid-template-columns: 1fr !important; }

  /* Single-column container grid */
  .grid { grid-template-columns: 1fr !important; }

  /* Wrap filter tabs so they scroll */
  .containers-head { flex-direction: column; align-items: stretch; gap: 8px; }
  .containers-head .tabs { overflow-x: auto; flex-wrap: nowrap; padding-bottom: 2px; -webkit-overflow-scrolling: touch; }
  .containers-head .tabs::-webkit-scrollbar { display: none; }

  /* Widget grid: single column, all widgets full width */
  .widget-grid { grid-template-columns: 1fr !important; gap: 10px !important; }
  .widget-grid .w { grid-column: 1 / -1 !important; min-height: unset !important; }

  /* Drawer full-screen on mobile */
  .drawer { width: 100vw; max-width: 100vw; border-left: none; }

  /* ── Settings/menubar popup — pin to viewport, above tab bar ── */
  .menubar-pop {
    position: fixed !important;
    top: auto !important;
    bottom: 70px !important;
    left: 8px !important;
    right: 8px !important;
    width: auto !important;
    min-width: unset !important;
    max-width: calc(100vw - 16px) !important;
    max-height: 72vh !important;
    border-radius: 14px !important;
  }
  /* override .right alignment — same position on mobile */
  .menubar-pop.right { right: 8px !important; left: 8px !important; }

  /* ── Editor modals — compact centered dialog ── */
  .ed-modal {
    width: calc(100vw - 32px) !important;
    max-width: 360px !important;
    max-height: 82vh !important;
    border-radius: 16px !important;
  }
  .ed-body { padding: 12px 14px !important; gap: 10px !important; }
  .ed-head { padding: 12px 14px 10px !important; }
  .ed-foot { padding: 10px 14px !important; }
  /* KIND and HOST pickers — scrollable row so nothing clips */
  .ed-status-grid, .ed-host-grid {
    display: flex !important;
    overflow-x: auto !important;
    gap: 6px !important;
    padding-bottom: 2px !important;
    scrollbar-width: none !important;
    -webkit-overflow-scrolling: touch;
  }
  .ed-status-grid::-webkit-scrollbar, .ed-host-grid::-webkit-scrollbar { display: none; }
  .ed-status-grid > *, .ed-host-grid > * {
    flex-shrink: 0 !important;
    min-width: 100px !important;
  }

  /* ── Widget picker — compact centered, single-column body ── */
  .pk-modal {
    width: calc(100vw - 32px) !important;
    max-width: 360px !important;
    max-height: 82vh !important;
    border-radius: 16px !important;
  }
  .pk-body { grid-template-columns: 1fr !important; padding: 12px 14px !important; gap: 14px !important; }
  .pk-head { padding: 12px 14px 10px !important; }

  /* ── Filter tabs — horizontal scroll, never wrap ── */
  .containers-head .tabs {
    overflow-x: auto !important;
    flex-wrap: nowrap !important;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 4px;
    /* fade-out hint at right edge so user knows to scroll */
    -webkit-mask-image: linear-gradient(to right, black 85%, transparent 100%);
    mask-image: linear-gradient(to right, black 85%, transparent 100%);
  }
  .containers-head .tabs::-webkit-scrollbar { display: none; }
}
`;

window.PALETTES = PALETTES;
window.ACCENTS = ACCENTS;
window.STATUS = STATUS;
window.buildVars = buildVars;
window.APP_CSS = APP_CSS;
