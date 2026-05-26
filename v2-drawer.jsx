// V2 — Drawer (container detail with logs)

function Drawer({ container, host, onClose, onAction, onEdit, onDelete, cpuHist, ramHist }) {
  const [tab, setTab] = React.useState('overview');
  const [logs, setLogs] = React.useState(() => randomLogs(container.id, 24));
  const logsEndRef = React.useRef(null);
  const [autoscroll, setAutoscroll] = React.useState(true);

  // Reset logs when switching containers
  React.useEffect(() => {
    setLogs(randomLogs(container.id, 24));
  }, [container.id]);

  // Append a new log line every ~2s while drawer is open
  React.useEffect(() => {
    if (container.status !== 'running' && container.status !== 'degraded') return;
    const id = setInterval(() => {
      setLogs((prev) => [...prev.slice(-80), randomLogs(container.id, 1)[0]]);
    }, 2200);
    return () => clearInterval(id);
  }, [container.id, container.status]);

  React.useEffect(() => {
    if (autoscroll && tab === 'logs' && logsEndRef.current) {
      logsEndRef.current.scrollTop = logsEndRef.current.scrollHeight;
    }
  }, [logs, tab, autoscroll]);

  // Esc to close
  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const stopProp = (e) => e.stopPropagation();

  const statusColor = container.status === 'running'
    ? 'var(--green)'
    : container.status === 'degraded'
      ? 'var(--amber)'
      : container.status === 'starting' || container.status === 'restarting' || container.status === 'stopping'
        ? 'var(--amber)'
        : 'var(--red)';

  const portMatch = (container.url.match(/:(\d+)/) || [])[1];
  const ramPct = host && container.status === 'running'
    ? ((container.ram / 1024) / host.ram.total) * 100
    : 0;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer" onClick={stopProp}>
        <div className="drawer-head">
          <span className="dot" style={{ background: statusColor, boxShadow: container.status === 'running' ? `0 0 8px ${statusColor}` : 'none' }} />
          <div>
            <div className="title">{container.name}</div>
            <div className="image">{container.image}</div>
          </div>
          <button className="close" onClick={onClose} title="Close (Esc)">Esc ✕</button>
        </div>

        <div className="drawer-tabs">
          {[
            ['overview', 'Overview'],
            ['logs', 'Logs'],
            ['env', 'Env / Ports'],
          ].map(([k, l]) => (
            <button key={k} className={`drawer-tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        <div className="drawer-actions">
          <button className="btn primary" onClick={() => window.open(container.url, '_blank')}>
            Open Web UI ↗
          </button>
          {container.status === 'running' || container.status === 'degraded' ? (
            <>
              <button className="btn" onClick={() => onAction(container.id, 'restart')}>↻ Restart</button>
              <button className="btn danger" onClick={() => onAction(container.id, 'stop')}>■ Stop</button>
            </>
          ) : container.status === 'stopped' ? (
            <button className="btn" onClick={() => onAction(container.id, 'start')}>▶ Start</button>
          ) : (
            <button className="btn" disabled style={{ opacity: 0.6 }}>{container.status}…</button>
          )}
          <div style={{ flex: 1 }} />
          {onEdit && <button className="btn" onClick={onEdit} title="Edit name, image, URL, host">✎ Edit</button>}
        </div>

        <div className="drawer-body">
          {tab === 'overview' && (
            <>
              <div className="detail-grid">
                <div>
                  <div className="k">Status</div>
                  <div className="v" style={{ color: statusColor, textTransform: 'capitalize' }}>{container.status}</div>
                </div>
                <div>
                  <div className="k">Uptime</div>
                  <div className="v">{container.up}</div>
                </div>
                <div>
                  <div className="k">Host</div>
                  <div className="v">{host?.name} <span style={{ color: 'var(--dim)' }}>· {host?.kind}</span></div>
                </div>
                <div>
                  <div className="k">Address</div>
                  <div className="v mono">{container.url.replace(/^https?:\/\//, '')}</div>
                </div>
                <div>
                  <div className="k">CPU</div>
                  <div className="v">{container.cpu.toFixed(2)}%</div>
                </div>
                <div>
                  <div className="k">RAM</div>
                  <div className="v">{container.ram >= 1024 ? `${(container.ram/1024).toFixed(2)} GB` : `${container.ram.toFixed(0)} MB`} <span style={{ color: 'var(--dim)' }}>({ramPct.toFixed(1)}% of host)</span></div>
                </div>
              </div>

              <div className="metric-chart">
                <div className="h"><h4>CPU · last 60s</h4><span className="val">{container.cpu.toFixed(1)}%</span></div>
                <MiniChart hist={cpuHist} color="var(--accent)" height={70} max={Math.max(50, ...cpuHist) * 1.1} />
              </div>
              <div className="metric-chart">
                <div className="h"><h4>Memory · last 60s</h4><span className="val">{fmtMB(container.ram)}</span></div>
                <MiniChart hist={ramHist} color="var(--accent2)" height={70} />
              </div>
            </>
          )}

          {tab === 'logs' && (
            <>
              <div className="logs" ref={logsEndRef} style={{ maxHeight: 'calc(100vh - 280px)', overflowY: 'auto' }}>
                {logs.map((l, i) => {
                  const cls = /\[warn\]|warn:/i.test(l.msg) ? 'warn' : /\[err\]|down|fail|crit/i.test(l.msg) ? 'crit' : '';
                  return (
                    <div key={i} className={`line ${cls}`}>
                      <span className="ts">{l.ts}</span>
                      <span>{l.msg}</span>
                    </div>
                  );
                })}
                {!logs.length && (
                  <div style={{ color: 'var(--dim)', padding: 14, fontStyle: 'italic' }}>No log output (container stopped).</div>
                )}
              </div>
              <div className="logs-foot">
                <span>{container.name} · stdout</span>
                <span>
                  <label style={{ marginRight: 14, cursor: 'pointer', textTransform: 'none', letterSpacing: 0 }}>
                    <input type="checkbox" checked={autoscroll} onChange={(e) => setAutoscroll(e.target.checked)} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Follow
                  </label>
                  {container.status === 'running' || container.status === 'degraded'
                    ? <span className="live">TAILING</span>
                    : <span style={{ color: 'var(--dim2)' }}>○ STOPPED</span>}
                </span>
              </div>
            </>
          )}

          {tab === 'env' && (
            <div style={{ padding: '18px 22px' }}>
              <div className="detail-grid" style={{ padding: 0, border: 0 }}>
                <div><div className="k">Bound port</div><div className="v mono">{portMatch || '—'} → {portMatch || '—'}/tcp</div></div>
                <div><div className="k">Restart policy</div><div className="v">unless-stopped</div></div>
                <div><div className="k">Network</div><div className="v mono">bridge · 172.18.0.{Math.floor(2 + Math.random()*30)}</div></div>
                <div><div className="k">Created</div><div className="v">{new Date(Date.now() - 86400e3 * 12).toLocaleDateString()}</div></div>
              </div>
              <div style={{ marginTop: 22 }}>
                <div className="k" style={{ fontSize: 10, color: 'var(--dim)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8 }}>Environment</div>
                <div className="logs" style={{ borderRadius: 10, border: '1px solid var(--line)' }}>
                  {[
                    'TZ=Europe/Berlin',
                    'PUID=1000',
                    'PGID=1000',
                    `${container.name.toUpperCase().replace(/-/g, '_')}_PORT=${portMatch || '8080'}`,
                    'LOG_LEVEL=info',
                  ].map((e, i) => (
                    <div key={i} className="line">
                      <span>{e}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 22 }}>
                <div className="k" style={{ fontSize: 10, color: 'var(--dim)', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 8 }}>Volumes</div>
                <div className="logs" style={{ borderRadius: 10, border: '1px solid var(--line)' }}>
                  <div className="line"><span>/opt/{container.name}/config:/config</span></div>
                  <div className="line"><span>/mnt/data/{container.name}:/data</span></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

window.Drawer = Drawer;
