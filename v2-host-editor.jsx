// V2 — host editor modal (add / edit / delete hosts)
// Hosts are physical/virtual machines that run workloads. Fields capture
// the minimum needed for the dashboard to render gauges.

function HostEditor({ mode, initial, existingIds, onSave, onDelete, onClose }) {
  const isNew = mode === 'new';
  const [form, setForm] = React.useState(() => initial || {
    id: '',
    name: '',
    kind: 'Docker',
    role: '',
    ip: '',
    cpu: { used: 25, cores: 4, model: '' },
    ram: { used: 4, total: 16, unit: 'GB' },
    gpu: { used: null, model: '', temp: null },
    net: { rx: 50, tx: 25, unit: 'Mbps' },
    disk: { used: 100, total: 1000, unit: 'GB' },
    uptime: '0d 0h',
  });
  const [err, setErr] = React.useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setNested = (parent, key, v) => setForm((f) => ({ ...f, [parent]: { ...f[parent], [key]: v } }));
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const submit = (e) => {
    e?.preventDefault();
    if (!form.name.trim()) { setErr('Name is required'); return; }
    if (!form.ip.trim()) { setErr('IP address is required'); return; }
    if (!form.cpu.cores || form.cpu.cores < 1) { setErr('CPU cores must be ≥ 1'); return; }
    if (!form.ram.total || form.ram.total < 1) { setErr('RAM total must be ≥ 1 GB'); return; }
    const id = form.id || slugify(form.name);
    if (isNew && existingIds.includes(id)) { setErr(`A host with id "${id}" already exists`); return; }
    onSave({
      ...form,
      id,
      name: form.name.trim(),
      ip: form.ip.trim(),
      role: form.role.trim(),
      // clamp CPU used to a safe % so the gauges render reasonably until real data arrives
      cpu: { ...form.cpu, used: Math.max(0, Math.min(100, Number(form.cpu.used) || 0)) },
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
      <form className="ed-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ width: 520 }}>
        <div className="ed-head">
          <h3>{isNew ? 'Add host' : `Edit ${initial?.name || ''}`}</h3>
          <span className="badge">{isNew ? 'NEW' : 'EDIT'} · HOST</span>
          <button type="button" className="close" onClick={onClose}>Esc ✕</button>
        </div>

        <div className="ed-body">
          <div className="ed-field">
            <label className="lbl">Kind</label>
            <div className="ed-status-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {['Docker', 'Proxmox', 'LXC'].map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`ed-status-pick ${form.kind === k ? 'on' : ''}`}
                  onClick={() => set('kind', k)}
                  style={{ justifyContent: 'center' }}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="ed-field">
              <label className="lbl">Name</label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. olympus, atlas, hermes"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
              />
            </div>
            <div className="ed-field">
              <label className="lbl">IP address</label>
              <input
                type="text"
                placeholder="10.0.0.12"
                value={form.ip}
                onChange={(e) => set('ip', e.target.value)}
                style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
              />
            </div>
          </div>

          <div className="ed-field">
            <label className="lbl">Role (optional)</label>
            <input
              type="text"
              placeholder="e.g. Primary NUC, Virtualization host"
              value={form.role}
              onChange={(e) => set('role', e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="ed-field">
              <label className="lbl">CPU cores</label>
              <input
                type="number" min="1" max="256"
                value={form.cpu.cores}
                onChange={(e) => setNested('cpu', 'cores', Number(e.target.value))}
              />
            </div>
            <div className="ed-field">
              <label className="lbl">CPU model (optional)</label>
              <input
                type="text"
                placeholder="i7-12700, Ryzen 7 5700G"
                value={form.cpu.model}
                onChange={(e) => setNested('cpu', 'model', e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="ed-field">
              <label className="lbl">RAM total (GB)</label>
              <input
                type="number" min="1" max="2048"
                value={form.ram.total}
                onChange={(e) => setNested('ram', 'total', Number(e.target.value))}
              />
            </div>
            <div className="ed-field">
              <label className="lbl">Disk total (GB)</label>
              <input
                type="number" min="1" max="100000"
                value={form.disk.total}
                onChange={(e) => setNested('disk', 'total', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="ed-field">
            <label className="lbl">GPU (optional)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px', gap: 8 }}>
              <input
                type="text"
                placeholder="Intel UHD 770, NVIDIA RTX 3060"
                value={form.gpu.model || ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((f) => ({ ...f, gpu: { ...f.gpu, model: v, used: v ? (f.gpu.used ?? 0) : null } }));
                }}
              />
              <input
                type="number" min="0" max="120"
                placeholder="°C"
                value={form.gpu.temp ?? ''}
                onChange={(e) => setNested('gpu', 'temp', e.target.value === '' ? null : Number(e.target.value))}
                title="Temperature"
              />
            </div>
            <div className="hint">Leave blank if the host has no discrete GPU you care about.</div>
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
                  if (window.confirm(`Remove ${initial?.name} from the dashboard? Workloads on this host will be hidden until reassigned.`)) {
                    onDelete(initial.id);
                  }
                }}
              >
                Delete
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary">{isNew ? 'Add host' : 'Save changes'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

window.HostEditor = HostEditor;
