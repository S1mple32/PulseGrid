# PulseGrid

A real-time homelab dashboard built with React. Monitor Docker containers, Proxmox VMs, and LXC containers from a single dark-mode UI — with live metrics, log tailing, and full start/stop/restart control.

![Desktop](docs/desktop.png)

---

## Features

- **Live metrics** — CPU, RAM, GPU, disk, network throughput per host, polling every 2 s
- **Multi-host** — Docker, Proxmox VMs, and LXC containers in one view
- **Widget grid** — customisable overview widgets (network throughput, CPU donut, memory, top CPU/RAM, uptime…)
- **Workloads panel** — filter by host, status, or keyword; click any container to tail logs and send start/stop/restart commands
- **Mobile-first** — bottom tab bar (Dashboard ↔ Workloads), all metrics readable on 375 px screens
- **Graceful fallback** — if the agent isn't reachable the UI runs on realistic simulated data automatically

---

## Mobile

<p align="center">
  <img src="docs/mobile-dashboard.png" width="320" alt="Mobile – Dashboard tab" />
  &nbsp;&nbsp;
  <img src="docs/mobile-workloads.png" width="320" alt="Mobile – Workloads tab" />
</p>

---

## Architecture

```
Browser
  └── React + Babel (no build step)
        ├── data.jsx          — live/simulated data hook
        ├── v2-app.jsx        — shell, routing, tab bar
        ├── v2-widgets.jsx    — widget components
        ├── v2-drawer.jsx     — container detail / logs
        └── v2-styles.jsx     — all CSS-in-JS

nginx (port 80)
  ├── /          → static dashboard files
  └── /api/*     → hearth-agent:8787

hearth-agent (FastAPI, port 8787)
  ├── GET  /api/hosts                    — psutil metrics for Docker host
  ├── GET  /api/containers               — Docker + Proxmox container list
  ├── GET  /api/containers/:id/logs      — last N log lines
  └── POST /api/containers/:id/{start|stop|restart}
```

---

## Quick Start

### Prerequisites

- Docker + Docker Compose v2
- Network access to your Proxmox host

### 1 — Clone & configure

```bash
git clone https://github.com/YOUR_USERNAME/PulseGrid.git
cd PulseGrid
cp .env.example .env
```

Edit `.env`:

```env
PROXMOX_HOST=10.0.0.20:8006
PROXMOX_TOKEN_ID=root@pam!hearth
PROXMOX_TOKEN_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
PROXMOX_VERIFY_SSL=false
```

> **Tip:** Create the API token in Proxmox at  
> Datacenter → Permissions → API Tokens → Add

### 2 — Start

```bash
docker compose -f docker/compose.yml up -d
```

Open **http://localhost** (or your server IP) in a browser.

---

## Proxmox API Token

```
Datacenter → Permissions → API Tokens → Add
  User:       root@pam
  Token ID:   hearth
  Privilege separation: ✓ (recommended)
```

Grant the token **PVEAuditor** + **PVEDatastoreUser** roles at the datacenter level for read access, plus **PVEAdmin** if you want start/stop control.

---

## Username / Password auth (alternative)

In `.env`, replace the token vars:

```env
PROXMOX_USER=root@pam
PROXMOX_PASSWORD=your-password
```

---

## Docker in LXC

If your Docker host runs inside a Proxmox LXC container, enable **nesting**:

```
Proxmox → CT Options → Features → Nesting: ✓
```

The agent mounts `/var/run/docker.sock` directly — no extra config needed.

---

## File layout

```
PulseGrid/
├── Homelab Dashboard.html   — entry point (loads JSX via Babel CDN)
├── data.jsx                 — HOSTS / CONTAINERS data + useLiveData hook
├── v2-app.jsx               — main app component
├── v2-styles.jsx            — APP_CSS string (all styles)
├── v2-widgets.jsx           — widget components
├── v2-drawer.jsx            — container detail drawer + logs
├── v2-editor.jsx            — add/edit workload modal
├── v2-menubar.jsx           — top bar + settings popup
├── v2-components.jsx        — shared UI primitives
├── agent/
│   ├── main.py              — FastAPI agent
│   ├── Dockerfile
│   └── requirements.txt
├── docker/
│   └── compose.yml
├── .env.example
└── docs/
    ├── desktop.png
    ├── mobile-dashboard.png
    └── mobile-workloads.png
```

---

## License

MIT
