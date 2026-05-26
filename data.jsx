// Shared homelab data + helpers
// Three hosts: a Docker host (Olympus), Proxmox host with VMs (Atlas),
// and a Pi running LXC containers (Hermes)

const HOSTS = [
  {
    id: 'olympus',
    name: 'Olympus',
    kind: 'Docker',
    role: 'Primary NUC',
    ip: '10.0.0.12',
    cpu: { used: 38, cores: 8, model: 'i7-12700' },
    ram: { used: 18.4, total: 32, unit: 'GB' },
    gpu: { used: 41, model: 'Intel UHD 770', temp: 52 },
    net: { rx: 142.3, tx: 56.1, unit: 'Mbps' },
    disk: { used: 612, total: 2000, unit: 'GB' },
    uptime: '47d 12h',
  },
  {
    id: 'atlas',
    name: 'Atlas',
    kind: 'Proxmox',
    role: 'Virtualization host',
    ip: '10.0.0.20',
    cpu: { used: 62, cores: 16, model: 'Ryzen 7 5700G' },
    ram: { used: 41.2, total: 64, unit: 'GB' },
    gpu: { used: null, model: '—', temp: null },
    net: { rx: 88.7, tx: 210.4, unit: 'Mbps' },
    disk: { used: 1840, total: 4000, unit: 'GB' },
    uptime: '112d 03h',
  },
  {
    id: 'hermes',
    name: 'Hermes',
    kind: 'LXC',
    role: 'Pi 5 / edge',
    ip: '10.0.0.30',
    cpu: { used: 14, cores: 4, model: 'BCM2712' },
    ram: { used: 2.1, total: 8, unit: 'GB' },
    gpu: { used: null, model: '—', temp: 48 },
    net: { rx: 12.4, tx: 8.2, unit: 'Mbps' },
    disk: { used: 78, total: 256, unit: 'GB' },
    uptime: '9d 18h',
  },
];

const CONTAINERS = [
  // Olympus — Docker
  { id: 'plex', host: 'olympus', name: 'plex', image: 'plexinc/pms-docker:latest', status: 'running', up: '12d 4h', cpu: 22.4, ram: 1840, url: 'http://10.0.0.12:32400/web' },
  { id: 'jellyfin', host: 'olympus', name: 'jellyfin', image: 'jellyfin/jellyfin:10.9', status: 'running', up: '12d 4h', cpu: 8.1, ram: 920, url: 'http://10.0.0.12:8096' },
  { id: 'sonarr', host: 'olympus', name: 'sonarr', image: 'lscr.io/linuxserver/sonarr:latest', status: 'running', up: '8d 11h', cpu: 1.2, ram: 312, url: 'http://10.0.0.12:8989' },
  { id: 'radarr', host: 'olympus', name: 'radarr', image: 'lscr.io/linuxserver/radarr:latest', status: 'running', up: '8d 11h', cpu: 0.8, ram: 286, url: 'http://10.0.0.12:7878' },
  { id: 'prowlarr', host: 'olympus', name: 'prowlarr', image: 'lscr.io/linuxserver/prowlarr', status: 'running', up: '8d 10h', cpu: 0.4, ram: 142, url: 'http://10.0.0.12:9696' },
  { id: 'qbit', host: 'olympus', name: 'qbittorrent', image: 'lscr.io/linuxserver/qbittorrent', status: 'running', up: '8d 10h', cpu: 3.6, ram: 410, url: 'http://10.0.0.12:8080' },
  { id: 'overseerr', host: 'olympus', name: 'overseerr', image: 'sctx/overseerr:latest', status: 'stopped', up: '—', cpu: 0, ram: 0, url: 'http://10.0.0.12:5055' },

  // Atlas — Proxmox VMs / containers
  { id: 'homeassistant', host: 'atlas', name: 'home-assistant', image: 'homeassistant/home-assistant:2026.5', kind: 'vm', status: 'running', up: '34d 6h', cpu: 6.4, ram: 1240, url: 'http://10.0.0.21:8123' },
  { id: 'nextcloud', host: 'atlas', name: 'nextcloud', image: 'nextcloud:29-apache', kind: 'vm', status: 'running', up: '34d 6h', cpu: 4.2, ram: 1610, url: 'http://10.0.0.22' },
  { id: 'vaultwarden', host: 'atlas', name: 'vaultwarden', image: 'vaultwarden/server:1.30', status: 'running', up: '21d 2h', cpu: 0.3, ram: 84, url: 'http://10.0.0.23:8080' },
  { id: 'frigate', host: 'atlas', name: 'frigate', image: 'ghcr.io/blakeblackshear/frigate:0.14', status: 'degraded', up: '2h 14m', cpu: 48.2, ram: 2840, url: 'http://10.0.0.24:5000' },
  { id: 'grafana', host: 'atlas', name: 'grafana', image: 'grafana/grafana:11.1', status: 'running', up: '21d 2h', cpu: 1.8, ram: 286, url: 'http://10.0.0.25:3000' },

  // Hermes — Pi LXC
  { id: 'pihole', host: 'hermes', name: 'pi-hole', image: 'pihole/pihole:2026.05', status: 'running', up: '9d 18h', cpu: 2.1, ram: 142, url: 'http://10.0.0.30/admin' },
  { id: 'uptimekuma', host: 'hermes', name: 'uptime-kuma', image: 'louislam/uptime-kuma:1', status: 'running', up: '9d 18h', cpu: 0.6, ram: 96, url: 'http://10.0.0.30:3001' },
  { id: 'nodered', host: 'hermes', name: 'node-red', image: 'nodered/node-red:3.1', status: 'stopped', up: '—', cpu: 0, ram: 0, url: 'http://10.0.0.30:1880' },
  { id: 'portainer', host: 'hermes', name: 'portainer', image: 'portainer/portainer-ce:2.20', status: 'running', up: '9d 18h', cpu: 0.4, ram: 64, url: 'http://10.0.0.30:9000' },
];

// Log line generator — realistic-ish chatter
const LOG_LIBRARY = {
  plex: [
    'Library scan complete (Movies: 1,284 items)',
    'Transcoder: started session 8a2f1c (h264 → h264, 1080p)',
    'DLNA: client discovered Samsung TV (10.0.0.84)',
    'Database: BACKUP-1 created (412 MB)',
  ],
  jellyfin: [
    'User "ada" signed in from 10.0.0.41',
    'Playback started: Andor S02E04',
    'Library scan: 0 new items',
  ],
  sonarr: [
    'Searched indexers for: The Bear S03E10 (0 results)',
    'Imported: Severance.S02E08.1080p.WEB-DL.mkv',
    'RSS sync complete (12 indexers)',
  ],
  radarr: [
    'Quality upgrade available: Dune (2021) → 2160p',
    'Cutoff met: Oppenheimer (2023)',
    'RSS sync complete',
  ],
  qbit: [
    '[i] Torrent added: ubuntu-24.04.3-desktop-amd64.iso',
    '[i] Completed: opensuse-tumbleweed-x86_64.iso',
    '[w] Tracker: announce failure (timeout)',
  ],
  homeassistant: [
    'Automation triggered: "Sunset lights on"',
    'Z-Wave: node 14 (kitchen sensor) reporting',
    'HACS: 3 integration updates available',
  ],
  nextcloud: [
    'Background job: file scan complete',
    'User "marek" shared "Q2-budget.xlsx"',
    'OCC: cron run finished in 4.2s',
  ],
  vaultwarden: [
    'User authenticated (2FA accepted)',
    'Vault sync from device "iPhone-15"',
  ],
  frigate: [
    '[warn] Detector inference slow (148ms, target 80ms)',
    'Object detected: person (driveway, 0.91)',
    '[warn] GPU memory pressure rising',
    'Recording segment saved (00:30, 14.2 MB)',
  ],
  grafana: [
    'Datasource "Prometheus" healthy',
    'Alert rule "high_cpu" evaluated (OK)',
  ],
  pihole: [
    'Blocked: doubleclick.net (10.0.0.84)',
    'Blocked: ads.example.com (10.0.0.41)',
    'Gravity update complete (1,284,932 domains)',
    'Query: home.assistant.local → 10.0.0.21',
  ],
  uptimekuma: [
    'Monitor "Plex" — UP (142ms)',
    'Monitor "Vaultwarden" — UP (38ms)',
    'Monitor "Overseerr" — DOWN (timeout)',
  ],
  portainer: [
    'Endpoint snapshot updated (olympus)',
    'User "admin" signed in',
  ],
  overseerr: ['Container stopped by user'],
  nodered: ['Container stopped by user'],
  prowlarr: ['Indexer sync complete', 'Notifier: tested'],
};

function randomLogs(id, count = 16) {
  const lib = LOG_LIBRARY[id] || ['Heartbeat OK', 'Idle'];
  const now = new Date();
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = new Date(now.getTime() - i * 1000 * (15 + Math.floor(Math.random() * 90)));
    const ts = t.toTimeString().slice(0, 8);
    const msg = lib[Math.floor(Math.random() * lib.length)];
    out.push({ ts, msg });
  }
  return out.reverse();
}

// Detect whether we have a real agent available.
// Falls back to simulated data if /api/hosts returns an error.
const _API_BASE = '/api';
let _useSimulated = null; // null = unknown, true/false after first probe

async function _probe() {
  if (_useSimulated !== null) return;
  try {
    const r = await fetch(`${_API_BASE}/hosts`, { signal: AbortSignal.timeout(2000) });
    _useSimulated = !r.ok;
  } catch {
    _useSimulated = true;
  }
}

function useLiveData(seed = 0, customContainers = null, customHosts = null) {
  const [tick, setTick] = React.useState(0);
  const [liveHosts, setLiveHosts] = React.useState(null);
  const [liveContainers, setLiveContainers] = React.useState(null);
  const [simulated, setSimulated] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    async function poll() {
      await _probe();
      if (cancelled) return;
      setSimulated(_useSimulated);
      if (!_useSimulated) {
        try {
          const [h, c] = await Promise.all([
            fetch(`${_API_BASE}/hosts`).then(r => r.json()),
            fetch(`${_API_BASE}/containers`).then(r => r.json()),
          ]);
          if (!cancelled) { setLiveHosts(h); setLiveContainers(c); }
        } catch (e) {
          console.warn('[hearth] API fetch failed, staying on last data', e);
        }
      }
      setTick(t => t + 1);
    }
    poll();
    const id = setInterval(poll, 2000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // Simulated path — jitter so numbers move
  const jitter = (base, amount = 0.08) => {
    if (base == null) return null;
    const wave = Math.sin((tick + seed) * 0.7 + base) * amount + (Math.random() - 0.5) * amount * 0.4;
    return Math.max(0, base * (1 + wave));
  };

  if (!simulated && liveHosts && liveContainers) {
    return { hosts: liveHosts, containers: liveContainers, tick };
  }

  const hostBase = customHosts || HOSTS;
  const hosts = hostBase.map((h) => ({
    ...h,
    cpu: { ...h.cpu, used: jitter(h.cpu.used, 0.12) },
    ram: { ...h.ram, used: jitter(h.ram.used, 0.04) },
    gpu: h.gpu.used == null ? h.gpu : { ...h.gpu, used: jitter(h.gpu.used, 0.18) },
    net: { ...h.net, rx: jitter(h.net.rx, 0.25), tx: jitter(h.net.tx, 0.25) },
  }));
  const base = customContainers || CONTAINERS;
  const containers = base.map((c) => ({
    ...c,
    cpu: c.status === 'running' ? jitter(c.cpu, 0.25) : 0,
    ram: c.status === 'running' ? jitter(c.ram, 0.05) : 0,
  }));
  return { hosts, containers, tick };
}

// Format helpers
const fmtPct = (n) => (n == null ? '—' : `${n.toFixed(0)}%`);
const fmtPct1 = (n) => (n == null ? '—' : `${n.toFixed(1)}%`);
const fmtMB = (n) => (n >= 1024 ? `${(n / 1024).toFixed(2)} GB` : `${n.toFixed(0)} MB`);
const fmtMbps = (n) => `${n.toFixed(1)}`;

Object.assign(window, {
  HOSTS, CONTAINERS, LOG_LIBRARY, randomLogs, useLiveData,
  fmtPct, fmtPct1, fmtMB, fmtMbps,
});
