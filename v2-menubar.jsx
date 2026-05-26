// V2 — menu bar (View / Layout / Data dropdowns)
// Replaces the floating Tweaks panel as the primary surface for theming
// and data actions. Click a menu to open it; click outside or press Esc
// to close. Items can be radios (single-pick), toggles, color swatches,
// buttons, or dividers.

const MENU_CSS = `
.menubar { display: flex; gap: 2px; align-items: center; }
.menubar-btn { background: transparent; border: 1px solid transparent; color: var(--dim); font: inherit; font-size: 13px; padding: 6px 12px; border-radius: 8px; cursor: pointer; transition: all 0.12s; display: inline-flex; align-items: center; gap: 4px; }
.menubar-btn:hover { background: var(--panel); color: var(--text); }
.menubar-btn.open { background: var(--panel); color: var(--text); border-color: var(--line2); }
.menubar-btn .chev { font-size: 9px; color: var(--dim2); }

.menubar-pop { position: absolute; top: calc(100% + 4px); left: 0; min-width: 240px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; box-shadow: 0 20px 50px rgba(0,0,0,0.4); padding: 6px; z-index: 60; animation: menuFade 0.12s ease; max-height: calc(100vh - 80px); overflow-y: auto; }
.menubar-pop.right { left: auto; right: 0; }
.menubar-pop.wide { min-width: 320px; }
@keyframes menuFade { from { opacity: 0; transform: translateY(-4px); } }

.menu-section { padding: 8px 10px 4px; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--dim); font-weight: 600; }
.menu-divider { height: 1px; background: var(--line); margin: 4px 6px; }

.menu-item { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 7px; cursor: pointer; color: var(--text); font-size: 13px; user-select: none; }
.menu-item:hover { background: var(--panel2); }
.menu-item.danger { color: var(--red); }
.menu-item .label { flex: 1; }
.menu-item .hint { font-size: 11px; color: var(--dim2); }
.menu-item .check { color: var(--accent); font-size: 12px; width: 14px; text-align: center; }

.menu-radio { display: grid; grid-auto-columns: 1fr; grid-auto-flow: column; gap: 4px; padding: 4px 6px 6px; }
.menu-radio button { background: var(--panel2); border: 1px solid var(--line); color: var(--text); padding: 7px 6px; border-radius: 7px; cursor: pointer; font: inherit; font-size: 12px; text-transform: capitalize; transition: all 0.12s; }
.menu-radio button:hover { border-color: var(--line2); }
.menu-radio button.on { background: var(--accent); border-color: var(--accent); color: #0a0b0e; font-weight: 600; }

.menu-swatches { display: flex; gap: 6px; padding: 4px 10px 8px; align-items: center; flex-wrap: wrap; }
.menu-swatch { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; transition: transform 0.12s; position: relative; }
.menu-swatch:hover { transform: scale(1.08); }
.menu-swatch.on { border-color: var(--text); }
.menu-swatch.on::after { content: '✓'; position: absolute; inset: 0; display: grid; place-items: center; color: #0a0b0e; font-size: 12px; font-weight: 700; }

.menu-color-row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 7px; }
.menu-color-row:hover { background: var(--panel2); }
.menu-color-row .label { font-size: 13px; color: var(--text); }
.menu-color-row .sub { display: block; font-size: 11px; color: var(--dim); }
.menu-color-row .picker { display: flex; align-items: center; gap: 6px; }
.menu-color-row .picker input[type="color"] { width: 30px; height: 30px; border-radius: 7px; border: 1px solid var(--line2); cursor: pointer; padding: 0; background: transparent; }
.menu-color-row .picker input[type="color"]::-webkit-color-swatch-wrapper { padding: 2px; }
.menu-color-row .picker input[type="color"]::-webkit-color-swatch { border: none; border-radius: 5px; }
.menu-color-row .hex { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--dim); text-transform: uppercase; }
.menu-color-row .clear { background: transparent; border: 0; color: var(--dim2); font-size: 14px; cursor: pointer; padding: 0 4px; }
.menu-color-row .clear:hover { color: var(--red); }

.menu-image { display: flex; gap: 6px; padding: 6px 10px 8px; align-items: center; }
.menu-image .preview { width: 56px; height: 32px; border-radius: 6px; border: 1px solid var(--line); background-size: cover; background-position: center; flex-shrink: 0; background-color: var(--panel2); display: grid; place-items: center; color: var(--dim2); font-size: 10px; }
.menu-image .btn { font: inherit; font-size: 12px; padding: 6px 10px; border: 1px solid var(--line2); background: var(--panel2); color: var(--text); border-radius: 7px; cursor: pointer; }
.menu-image .btn:hover { border-color: var(--accent); color: var(--accent); }
.menu-image .btn.danger:hover { border-color: var(--red); color: var(--red); }

.menu-gradient { padding: 4px 10px 8px; display: flex; flex-direction: column; gap: 8px; }
.menu-gradient .preview { height: 38px; border-radius: 8px; border: 1px solid var(--line2); }
.menu-gradient .presets { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
.menu-gradient .presets button { height: 28px; border-radius: 6px; border: 1.5px solid transparent; cursor: pointer; padding: 0; transition: transform 0.12s, border-color 0.12s; }
.menu-gradient .presets button:hover { transform: scale(1.04); }
.menu-gradient .presets button.on { border-color: var(--text); }
.menu-gradient .colors { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.menu-gradient .color-block { background: var(--panel2); border: 1px solid var(--line); border-radius: 7px; padding: 6px 8px; display: flex; flex-direction: column; gap: 4px; }
.menu-gradient .color-block .l { font-size: 10px; letter-spacing: 0.08em; color: var(--dim); text-transform: uppercase; }
.menu-gradient .color-block .row { display: flex; align-items: center; gap: 6px; }
.menu-gradient .color-block input[type="color"] { width: 26px; height: 26px; border: 1px solid var(--line2); border-radius: 6px; padding: 0; cursor: pointer; background: transparent; }
.menu-gradient .color-block .hex { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--dim); }
.menu-gradient .angles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.menu-gradient .angles button { background: var(--panel2); border: 1px solid var(--line); color: var(--text); padding: 6px; border-radius: 6px; cursor: pointer; font: inherit; font-size: 14px; transition: all 0.12s; }
.menu-gradient .angles button:hover { border-color: var(--line2); }
.menu-gradient .angles button.on { background: var(--accent); border-color: var(--accent); color: #0a0b0e; font-weight: 600; }
`;

function MenuBar({ items, currentMode = null }) {
  const [open, setOpen] = React.useState(null);
  const barRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) setOpen(null);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="menubar" ref={barRef}>
      <style dangerouslySetInnerHTML={{ __html: MENU_CSS }} />
      {items.map((menu) => (
        <div key={menu.id} style={{ position: 'relative' }}>
          <button
            className={`menubar-btn ${open === menu.id ? 'open' : ''}`}
            onClick={() => setOpen((o) => o === menu.id ? null : menu.id)}
          >
            {menu.label}{!menu.hideChev && <span className="chev">▾</span>}
          </button>
          {open === menu.id && (
            <div className={`menubar-pop ${menu.align === 'right' ? 'right' : ''} ${menu.wide ? 'wide' : ''}`}>
              {menu.children.map((child, i) => renderMenuChild(child, i, () => setOpen(null)))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function renderMenuChild(child, i, close) {
  if (child.kind === 'section') {
    return <div key={i} className="menu-section">{child.label}</div>;
  }
  if (child.kind === 'divider') {
    return <div key={i} className="menu-divider" />;
  }
  if (child.kind === 'radio') {
    return (
      <React.Fragment key={i}>
        {child.label && <div className="menu-section">{child.label}</div>}
        <div className="menu-radio">
          {child.options.map((opt) => (
            <button
              key={opt.value}
              className={child.value === opt.value ? 'on' : ''}
              onClick={() => { child.onChange(opt.value); }}
            >{opt.label}</button>
          ))}
        </div>
      </React.Fragment>
    );
  }
  if (child.kind === 'swatches') {
    return (
      <React.Fragment key={i}>
        {child.label && <div className="menu-section">{child.label}</div>}
        <div className="menu-swatches">
          {child.options.map((c) => (
            <button
              key={c}
              className={`menu-swatch ${child.value === c ? 'on' : ''}`}
              style={{ background: c }}
              onClick={() => { child.onChange(c); }}
              title={c}
            />
          ))}
        </div>
      </React.Fragment>
    );
  }
  if (child.kind === 'toggle') {
    return (
      <div key={i} className="menu-item" onClick={() => child.onChange(!child.value)}>
        <span className="check">{child.value ? '✓' : ''}</span>
        <span className="label">{child.label}</span>
        {child.hint && <span className="hint">{child.hint}</span>}
      </div>
    );
  }
  if (child.kind === 'action') {
    return (
      <div
        key={i}
        className={`menu-item ${child.danger ? 'danger' : ''}`}
        onClick={() => { child.onClick(); close(); }}
      >
        <span className="check">{child.icon || ''}</span>
        <span className="label">{child.label}</span>
        {child.hint && <span className="hint">{child.hint}</span>}
      </div>
    );
  }
  if (child.kind === 'color') {
    return (
      <div key={i} className="menu-color-row">
        <div>
          <span className="label">{child.label}</span>
          {child.sub && <span className="sub">{child.sub}</span>}
        </div>
        <div className="picker">
          <input
            type="color"
            value={child.value || '#888888'}
            onChange={(e) => child.onChange(e.target.value)}
            title="Pick a color"
          />
          <span className="hex">{child.value || '—'}</span>
          {child.value && child.onClear && (
            <button className="clear" onClick={(e) => { e.stopPropagation(); child.onClear(); }} title="Clear">×</button>
          )}
        </div>
      </div>
    );
  }
  if (child.kind === 'image') {
    return <MenuImageRow key={i} child={child} />;
  }
  if (child.kind === 'gradient') {
    return <MenuGradient key={i} child={child} />;
  }
  return null;
}

function MenuGradient({ child }) {
  const { from, to, angle, presets = [], onChange } = child;
  const isPresetActive = (p) => p.from.toLowerCase() === (from || '').toLowerCase() && p.to.toLowerCase() === (to || '').toLowerCase();
  return (
    <div className="menu-gradient">
      <div className="preview" style={{ background: `linear-gradient(${angle || '135deg'}, ${from}, ${to})` }} />
      <div className="presets">
        {presets.map((p, i) => (
          <button
            key={i}
            title={p.label}
            className={isPresetActive(p) ? 'on' : ''}
            style={{ background: `linear-gradient(${p.angle || '135deg'}, ${p.from}, ${p.to})` }}
            onClick={() => onChange({ from: p.from, to: p.to, angle: p.angle || '135deg' })}
          />
        ))}
      </div>
      <div className="colors">
        <div className="color-block">
          <span className="l">From</span>
          <div className="row">
            <input type="color" value={from} onChange={(e) => onChange({ from: e.target.value })} />
            <span className="hex">{from}</span>
          </div>
        </div>
        <div className="color-block">
          <span className="l">To</span>
          <div className="row">
            <input type="color" value={to} onChange={(e) => onChange({ to: e.target.value })} />
            <span className="hex">{to}</span>
          </div>
        </div>
      </div>
      <div className="angles">
        {[
          { a: '180deg', label: '↓' },
          { a: '135deg', label: '↘' },
          { a: '90deg',  label: '→' },
          { a: '45deg',  label: '↗' },
        ].map((o) => (
          <button key={o.a} className={angle === o.a ? 'on' : ''} onClick={() => onChange({ angle: o.a })}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

function MenuImageRow({ child }) {
  const inputRef = React.useRef(null);
  const [busy, setBusy] = React.useState(false);
  const pick = () => inputRef.current?.click();
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const data = await child.read(file);
      child.onChange(data);
    } catch (_) { /* swallow */ }
    setBusy(false);
  };
  return (
    <div className="menu-image">
      <div
        className="preview"
        style={child.value ? { backgroundImage: `url(${child.value})` } : {}}
      >{!child.value && '—'}</div>
      <input
        ref={inputRef}
        type="file"
        accept={child.accept || 'image/*'}
        onChange={onFile}
        style={{ display: 'none' }}
      />
      <button className="btn" onClick={pick} disabled={busy}>{busy ? 'Loading…' : child.value ? 'Replace' : (child.label || 'Choose image…')}</button>
      {child.value && (
        <button className="btn danger" onClick={() => child.onChange(null)}>Remove</button>
      )}
    </div>
  );
}

window.MenuBar = MenuBar;
