// V2 — components (Donut, NetStrip, MiniChart, HostCard, ContainerCard, Drawer)

function Donut({ value, size = 60, stroke = 6, color = '#60a5fa', track = 'var(--line2)' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <svg width={size} height={size}>
      <circle cx={size/2} cy={size/2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      <circle
        cx={size/2} cy={size/2} r={r}
        stroke={color} strokeWidth={stroke} fill="none"
        strokeDasharray={`${dash} ${c}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
      <text x="50%" y="52%" dominantBaseline="middle" textAnchor="middle" fontSize={size * 0.22} fontWeight="600" fill="currentColor">
        {value.toFixed(0)}<tspan fontSize={size * 0.15} fillOpacity="0.55">%</tspan>
      </text>
    </svg>
  );
}

function NetStrip({ rxHist, txHist, height = 56 }) {
  const w = 320, h = height;
  const all = [...rxHist, ...txHist, 1];
  const max = Math.max(...all);
  const mkPts = (hist) => hist.map((v, i) => `${(i / Math.max(1, hist.length - 1)) * w},${h - (v / max) * (h - 4) - 2}`).join(' ');
  const ptsRx = mkPts(rxHist), ptsTx = mkPts(txHist);
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="rxg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4ade80" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#4ade80" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="txg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {rxHist.length > 1 && <polyline fill="url(#rxg)" stroke="#4ade80" strokeWidth="1.4" points={`0,${h} ${ptsRx} ${w},${h}`} />}
      {txHist.length > 1 && <polyline fill="url(#txg)" stroke="var(--accent)" strokeWidth="1.4" points={`0,${h} ${ptsTx} ${w},${h}`} />}
    </svg>
  );
}

function MiniChart({ hist, color = 'var(--accent)', height = 60, max }) {
  const w = 500, h = height;
  const mx = max != null ? max : Math.max(...hist, 1);
  const pts = hist.map((v, i) => `${(i / Math.max(1, hist.length - 1)) * w},${h - (v / mx) * (h - 4) - 2}`).join(' ');
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="miniG" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {hist.length > 1 && <polyline fill="url(#miniG)" stroke={color} strokeWidth="1.5" points={`0,${h} ${pts} ${w},${h}`} />}
    </svg>
  );
}

function HostCard({ host, runningCount, active, onClick, onEdit }) {
  const ramPct = (host.ram.used / host.ram.total) * 100;
  return (
    <div className={`host ${active ? 'active' : ''}`} onClick={onClick}>
      <div className="host-top">
        <div className="host-name"><span className="pip" />{host.name}</div>
        <div className={`host-kind ${host.kind.toLowerCase()}`}>{host.kind}</div>
      </div>
      <div className="host-meta">{host.role} · {host.ip} · up {host.uptime}</div>
      <div className="host-stats">
        <div className={`gauge ${host.cpu.used > 75 ? 'warn' : ''}`}>
          <div className="lbl"><span>CPU</span><span className="v">{host.cpu.used.toFixed(0)}%</span></div>
          <div className="track"><div className="fill" style={{ width: `${host.cpu.used}%` }} /></div>
        </div>
        <div className={`gauge ${ramPct > 80 ? 'warn' : ''}`}>
          <div className="lbl"><span>RAM</span><span className="v">{host.ram.used.toFixed(1)}/{host.ram.total}</span></div>
          <div className="track"><div className="fill" style={{ width: `${ramPct}%` }} /></div>
        </div>
        {host.gpu.used != null ? (
          <div className="gauge">
            <div className="lbl"><span>GPU · {host.gpu.temp}°</span><span className="v">{host.gpu.used.toFixed(0)}%</span></div>
            <div className="track"><div className="fill" style={{ width: `${host.gpu.used}%` }} /></div>
          </div>
        ) : (
          <div className="gauge">
            <div className="lbl"><span>Disk</span><span className="v">{((host.disk.used/host.disk.total)*100).toFixed(0)}%</span></div>
            <div className="track"><div className="fill" style={{ width: `${(host.disk.used/host.disk.total)*100}%` }} /></div>
          </div>
        )}
      </div>
      <div className="host-foot">
        <span><strong>{runningCount}</strong>running</span>
        <span><strong>↓ {host.net.rx.toFixed(0)}</strong>Mbps</span>
        <span><strong>↑ {host.net.tx.toFixed(0)}</strong>Mbps</span>
      </div>
      {onEdit && (
        <button
          className="host-edit"
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          title="Edit host"
        >✎</button>
      )}
    </div>
  );
}

function ContainerCard({ container, host, onOpenDetail, onAction }) {
  const status = container.status;
  const isStopped = status === 'stopped';
  const isBusy = status === 'starting' || status === 'restarting' || status === 'stopping';

  const handleOpenUI = (e) => {
    e.stopPropagation();
    if (!isStopped) window.open(container.url, '_blank');
  };
  const handleCardClick = (e) => {
    // Primary: open web UI. Modifier or stopped → open detail drawer.
    if (e.metaKey || e.ctrlKey || e.altKey || isStopped) {
      onOpenDetail(container.id);
      return;
    }
    if (!isBusy) window.open(container.url, '_blank');
  };
  const handleAction = (e, action) => {
    e.stopPropagation();
    e.preventDefault();
    onAction(container.id, action);
  };

  const ramPct = Math.min(100, (container.ram / 2048) * 100);
  const cpuPct = Math.min(100, container.cpu * 2);

  return (
    <div
      className={`card ${isStopped ? 'stopped' : ''} ${isBusy ? 'busy' : ''}`}
      onClick={handleCardClick}
      title={isStopped ? `${container.name} · stopped — click for details` : `${container.name} · click to open ${container.url} (⌘-click for details)`}
    >
      <div className="card-top">
        <span className={`dot ${status}`} />
        <span className="name">{container.name}</span>
        {container.kind === 'vm' && <span className="kind-tag vm" title="Virtual machine">VM</span>}
        {container.kind === 'lxc' && <span className="kind-tag lxc" title="LXC container">LXC</span>}
        <span className="host-tag">{host.name}</span>
      </div>
      <div className="image">{container.image}</div>
      <div className="meters">
        <div className="meter cpu">
          <div className="lbl">CPU</div>
          <div className="num">{container.cpu.toFixed(1)}<small>%</small></div>
          <div className="bar"><div className="fill" style={{ width: `${cpuPct}%` }} /></div>
        </div>
        <div className="meter ram">
          <div className="lbl">RAM</div>
          <div className="num">
            {container.ram >= 1024 ? (container.ram/1024).toFixed(2) : container.ram.toFixed(0)}
            <small>{container.ram >= 1024 ? ' GB' : ' MB'}</small>
          </div>
          <div className="bar"><div className="fill" style={{ width: `${ramPct}%` }} /></div>
        </div>
      </div>
      <div className="foot">
        <span>↑ {container.up}</span>
        <span className="open">{isStopped ? 'Details ↗' : 'Open UI ↗'}</span>
      </div>
      <div className="actions">
        <button title="Details / logs" onClick={(e) => { e.stopPropagation(); onOpenDetail(container.id); }}>☰</button>
        {!isStopped && <button title="Restart" onClick={(e) => handleAction(e, 'restart')}>↻</button>}
        {isStopped
          ? <button title="Start" onClick={(e) => handleAction(e, 'start')}>▶</button>
          : <button className="danger" title="Stop" onClick={(e) => handleAction(e, 'stop')}>■</button>}
      </div>
    </div>
  );
}

Object.assign(window, { Donut, NetStrip, MiniChart, HostCard, ContainerCard });
