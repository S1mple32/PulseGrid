// V2 — container editor modal (add new / edit existing)

const EDITOR_CSS = `
.ed-overlay { position: fixed; inset: 0; background: rgba(8,9,12,0.6); backdrop-filter: blur(3px); z-index: 50; display: grid; place-items: center; animation: fade 0.2s ease; }
.ed-modal { background: var(--bg); border: 1px solid var(--line); border-radius: 16px; width: 460px; max-width: 92vw; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(0,0,0,0.5); animation: popIn 0.2s ease; }
@keyframes popIn { from { transform: scale(0.96); opacity: 0; } }
.ed-head { padding: 18px 22px 14px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 10px; }
.ed-head h3 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.ed-head .badge { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; background: var(--panel2); color: var(--dim); }
.ed-head .close { margin-left: auto; background: transparent; border: 1px solid var(--line); border-radius: 8px; padding: 5px 10px; color: var(--dim); cursor: pointer; font: inherit; font-size: 11px; }
.ed-head .close:hover { color: var(--text); border-color: var(--line2); }
.ed-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 14px; }
.ed-field { display: flex; flex-direction: column; gap: 5px; }
.ed-field .lbl { font-size: 11px; color: var(--dim); letter-spacing: 0.06em; text-transform: uppercase; font-weight: 500; }
.ed-field .hint { font-size: 11px; color: var(--dim2); margin-top: 2px; }
.ed-field input, .ed-field select { background: var(--panel); border: 1px solid var(--line); color: var(--text); padding: 9px 12px; border-radius: 8px; font: inherit; font-size: 13px; outline: none; transition: border-color 0.15s; }
.ed-field input:focus, .ed-field select:focus { border-color: var(--accent); }
.ed-field input::placeholder { color: var(--dim2); }
.ed-host-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ed-host-pick { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 10px 8px; cursor: pointer; font: inherit; color: var(--text); text-align: left; transition: all 0.15s; display: flex; flex-direction: column; gap: 2px; }
.ed-host-pick:hover { border-color: var(--line2); }
.ed-host-pick.on { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 12%, var(--panel)); }
.ed-host-pick .n { font-weight: 600; font-size: 13px; }
.ed-host-pick .k { font-size: 10px; color: var(--dim); letter-spacing: 0.08em; text-transform: uppercase; }
.ed-status-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ed-status-pick { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 9px 12px; cursor: pointer; font: inherit; color: var(--text); display: flex; align-items: center; gap: 8px; transition: all 0.15s; }
.ed-status-pick:hover { border-color: var(--line2); }
.ed-status-pick.on { border-color: var(--accent); }
.ed-status-pick .dot { width: 9px; height: 9px; border-radius: 50%; }
.ed-status-pick .dot.running { background: var(--green); box-shadow: 0 0 6px var(--green); }
.ed-status-pick .dot.stopped { background: var(--red); }
.ed-foot { padding: 14px 22px; border-top: 1px solid var(--line); display: flex; gap: 8px; justify-content: space-between; align-items: center; }
.ed-foot .err { color: var(--red); font-size: 12px; }
.ed-foot .right { display: flex; gap: 8px; margin-left: auto; }
`;

function ContainerEditor({ mode, initial, hosts, existingIds, onSave, onDelete, onClose }) {
  const isNew = mode === 'new';
  const [form, setForm] = React.useState(() => initial || {
    id: '',
    name: '',
    image: '',
    kind: 'container',
    host: hosts[0]?.id || 'olympus',
    url: '',
    status: 'running',
    up: '0s',
    cpu: 1.0,
    ram: 128,
  });
  const [err, setErr] = React.useState(null);

  // Default kind based on host's kind
  React.useEffect(() => {
    if (isNew && !initial) {
      const h = hosts.find((x) => x.id === form.host);
      if (h) {
        const k = h.kind === 'Docker' ? 'container' : h.kind === 'Proxmox' ? 'vm' : 'lxc';
        if (k !== form.kind) setForm((f) => ({ ...f, kind: k }));
      }
    }
  }, [form.host]); // eslint-disable-line

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Auto-suggest URL when host changes (if URL is empty or matches old host IP)
  const inferUrl = (hostId) => {
    const h = hosts.find((x) => x.id === hostId);
    return h ? `http://${h.ip}` : '';
  };

  const kindMeta = {
    container: { label: 'Container', sub: 'Docker container', imageLabel: 'Image', imageHint: 'e.g. plexinc/pms-docker:latest', imagePlaceholder: 'image:tag' },
    vm:        { label: 'VM',        sub: 'Proxmox / KVM VM',  imageLabel: 'Template / OS', imageHint: 'e.g. ubuntu-24.04, Home Assistant OS, Windows Server', imagePlaceholder: 'template or distro' },
    lxc:       { label: 'LXC',       sub: 'LXC / system container', imageLabel: 'Source', imageHint: 'e.g. debian/12, alpine/3.20', imagePlaceholder: 'distro/version' },
  };
  const km = kindMeta[form.kind];

  const submit = (e) => {
    e?.preventDefault();
    if (!form.name.trim()) { setErr('Name is required'); return; }
    if (!form.image.trim()) { setErr(`${km.imageLabel} is required`); return; }
    if (!form.url.trim()) { setErr('Web UI URL is required'); return; }
    try { new URL(form.url); } catch { setErr('URL must be a valid http:// or https:// address'); return; }
    const id = form.id || slugify(form.name);
    if (isNew && existingIds.includes(id)) { setErr(`A workload with id "${id}" already exists`); return; }
    onSave({
      ...form,
      id,
      name: form.name.trim(),
      image: form.image.trim(),
      url: form.url.trim(),
    });
  };

  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form]);

  return (
    <div className="ed-overlay" onClick={onClose}>
      <style dangerouslySetInnerHTML={{ __html: EDITOR_CSS }} />
      <form className="ed-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="ed-head">
          <h3>{isNew ? 'Add workload' : `Edit ${initial?.name || ''}`}</h3>
          <span className="badge">{isNew ? 'NEW' : 'EDIT'} · {km.label}</span>
          <button type="button" className="close" onClick={onClose}>Esc ✕</button>
        </div>

        <div className="ed-body">
          <div className="ed-field">
            <label className="lbl">Kind</label>
            <div className="ed-status-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {[
                { k: 'container', l: 'Container', s: 'Docker' },
                { k: 'vm',        l: 'VM',        s: 'Proxmox / KVM' },
                { k: 'lxc',       l: 'LXC',       s: 'System container' },
              ].map((o) => (
                <button
                  key={o.k}
                  type="button"
                  className={`ed-status-pick ${form.kind === o.k ? 'on' : ''}`}
                  onClick={() => set('kind', o.k)}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}
                >
                  <span style={{ fontWeight: 600 }}>{o.l}</span>
                  <span style={{ fontSize: 10, color: 'var(--dim)' }}>{o.s}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ed-field">
            <label className="lbl">Name</label>
            <input
              type="text"
              autoFocus
              placeholder="e.g. plex, sonarr, home-assistant"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>

          <div className="ed-field">
            <label className="lbl">{km.imageLabel}</label>
            <input
              type="text"
              placeholder={km.imagePlaceholder}
              value={form.image}
              onChange={(e) => set('image', e.target.value)}
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
            />
            <div className="hint">{km.imageHint}</div>
          </div>

          <div className="ed-field">
            <label className="lbl">Host</label>
            <div className="ed-host-grid">
              {hosts.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`ed-host-pick ${form.host === h.id ? 'on' : ''}`}
                  onClick={() => {
                    set('host', h.id);
                    if (!form.url || form.url === inferUrl(form.host)) {
                      set('url', inferUrl(h.id));
                    }
                  }}
                >
                  <span className="n">{h.name}</span>
                  <span className="k">{h.kind} · {h.ip}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ed-field">
            <label className="lbl">Web UI URL</label>
            <input
              type="text"
              placeholder="http://10.0.0.12:32400/web"
              value={form.url}
              onChange={(e) => set('url', e.target.value)}
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
            />
            <div className="hint">Where clicking the card should take you.</div>
          </div>

          <div className="ed-field">
            <label className="lbl">Initial status</label>
            <div className="ed-status-grid">
              <button
                type="button"
                className={`ed-status-pick ${form.status === 'running' ? 'on' : ''}`}
                onClick={() => set('status', 'running')}
              >
                <span className="dot running" /> Running
              </button>
              <button
                type="button"
                className={`ed-status-pick ${form.status === 'stopped' ? 'on' : ''}`}
                onClick={() => set('status', 'stopped')}
              >
                <span className="dot stopped" /> Stopped
              </button>
            </div>
          </div>
        </div>

        <div className="ed-foot">
          {err && <span className="err">{err}</span>}
          <div className="right">
            {!isNew && onDelete && (
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  if (window.confirm(`Remove ${initial?.name} from the dashboard? (Container is not actually deleted on the host.)`)) {
                    onDelete(initial.id);
                  }
                }}
              >
                Delete
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary">{isNew ? 'Add workload' : 'Save changes'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

window.ContainerEditor = ContainerEditor;
