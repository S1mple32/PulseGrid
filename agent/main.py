import os, time, asyncio
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import docker as dockerlib
from proxmoxer import ProxmoxAPI

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Clients ───────────────────────────────────────────────────────────────────

def get_docker():
    return dockerlib.from_env()

def get_proxmox():
    raw = os.environ.get("PROXMOX_HOST", "")
    host, port = (raw.rsplit(":", 1) if ":" in raw else (raw, "8006"))
    port = int(port)
    verify_ssl = os.environ.get("PROXMOX_VERIFY_SSL", "false").lower() == "true"
    token_id     = os.environ.get("PROXMOX_TOKEN_ID")
    token_secret = os.environ.get("PROXMOX_TOKEN_SECRET")
    if token_id and token_secret:
        user, token_name = token_id.split("!", 1)
        return ProxmoxAPI(host, port=port, user=user,
                          token_name=token_name, token_value=token_secret,
                          verify_ssl=verify_ssl)
    return ProxmoxAPI(host, port=port,
                      user=os.environ.get("PROXMOX_USER", "root@pam"),
                      password=os.environ["PROXMOX_PASSWORD"],
                      verify_ssl=verify_ssl)

# ── Helpers ───────────────────────────────────────────────────────────────────

def fmt_uptime(seconds: int) -> str:
    d = seconds // 86400
    h = (seconds % 86400) // 3600
    m = (seconds % 3600) // 60
    if d > 0:
        return f"{d}d {h:02d}h"
    return f"{h}h {m:02d}m"

def bytes_to_gb(b: int) -> float:
    return round(b / 1024 ** 3, 1)

def docker_cpu_pct(stats: dict) -> float:
    try:
        cd = stats["cpu_stats"]["cpu_usage"]["total_usage"] - stats["precpu_stats"]["cpu_usage"]["total_usage"]
        sd = stats["cpu_stats"]["system_cpu_usage"] - stats["precpu_stats"]["system_cpu_usage"]
        cpus = stats["cpu_stats"].get("online_cpus") or len(stats["cpu_stats"]["cpu_usage"].get("percpu_usage", [1]))
        return round((cd / sd) * cpus * 100, 1) if sd > 0 else 0.0
    except (KeyError, ZeroDivisionError):
        return 0.0

def docker_ram_mb(stats: dict) -> float:
    try:
        usage = stats["memory_stats"]["usage"]
        cache = stats["memory_stats"].get("stats", {}).get("cache", 0)
        return round((usage - cache) / 1024 ** 2, 1)
    except KeyError:
        return 0.0

def docker_container_uptime(c) -> str:
    started = c.attrs.get("State", {}).get("StartedAt", "")
    if not started or c.status != "running":
        return "—"
    import datetime
    try:
        # parse ISO 8601 with timezone
        from datetime import timezone
        t = datetime.datetime.fromisoformat(started.replace("Z", "+00:00"))
        delta = int((datetime.datetime.now(timezone.utc) - t).total_seconds())
        return fmt_uptime(delta)
    except Exception:
        return "—"

# ── /api/hosts ────────────────────────────────────────────────────────────────

@app.get("/api/hosts")
def get_hosts():
    hosts = []

    # ── Proxmox nodes
    try:
        px = get_proxmox()
        for node in px.nodes.get():
            s = px.nodes(node["node"]).status.get()
            cpuinfo = s.get("cpuinfo", {})
            mem = s.get("memory", {})
            disk = s.get("rootfs", {})
            uptime = s.get("uptime", 0)

            # network — sum all interfaces from netin/netout if present
            net_rx = round(s.get("netin", 0) / 1e6, 1)   # bytes → Mbps approx
            net_tx = round(s.get("netout", 0) / 1e6, 1)

            hosts.append({
                "id":   node["node"].lower(),
                "name": node["node"].capitalize(),
                "kind": "Proxmox",
                "role": "Proxmox node",
                "ip":   node.get("ip", ""),
                "cpu": {
                    "used":  round(s.get("cpu", 0) * 100, 1),
                    "cores": cpuinfo.get("cpus", 1),
                    "model": cpuinfo.get("model", ""),
                },
                "ram": {
                    "used":  bytes_to_gb(mem.get("used", 0)),
                    "total": bytes_to_gb(mem.get("total", 1)),
                    "unit":  "GB",
                },
                "gpu":  {"used": None, "model": "—", "temp": None},
                "net":  {"rx": net_rx, "tx": net_tx, "unit": "Mbps"},
                "disk": {
                    "used":  bytes_to_gb(disk.get("used", 0)),
                    "total": bytes_to_gb(disk.get("total", 1)),
                    "unit":  "GB",
                },
                "uptime": fmt_uptime(uptime),
            })
    except Exception as e:
        print(f"[proxmox] hosts error: {e}")

    # ── Docker host (the machine running this agent)
    try:
        import psutil
        d = get_docker()
        info = d.info()
        vm = psutil.virtual_memory()
        du = psutil.disk_usage("/")
        net_io = psutil.net_io_counters()
        cpu_pct = psutil.cpu_percent(interval=0.2)
        boot_uptime = int(time.time() - psutil.boot_time())

        hosts.append({
            "id":   "docker-host",
            "name": info.get("Name", "Docker Host"),
            "kind": "Docker",
            "role": "Docker host",
            "ip":   "",
            "cpu": {
                "used":  cpu_pct,
                "cores": psutil.cpu_count(logical=False) or 1,
                "model": "",
            },
            "ram": {
                "used":  round(vm.used / 1024 ** 3, 1),
                "total": round(vm.total / 1024 ** 3, 1),
                "unit":  "GB",
            },
            "gpu":  {"used": None, "model": "—", "temp": None},
            "net": {
                "rx": round(net_io.bytes_recv / 1e6, 1),
                "tx": round(net_io.bytes_sent / 1e6, 1),
                "unit": "MB total",
            },
            "disk": {
                "used":  round(du.used / 1024 ** 3, 1),
                "total": round(du.total / 1024 ** 3, 1),
                "unit":  "GB",
            },
            "uptime": fmt_uptime(boot_uptime),
        })
    except Exception as e:
        print(f"[docker] host error: {e}")

    return hosts

# ── /api/containers ───────────────────────────────────────────────────────────

@app.get("/api/containers")
def get_containers():
    workloads = []

    # ── Docker containers
    try:
        d = get_docker()
        for c in d.containers.list(all=True):
            running = c.status == "running"
            cpu, ram = 0.0, 0.0
            if running:
                stats = c.stats(stream=False)
                cpu = docker_cpu_pct(stats)
                ram = docker_ram_mb(stats)
            image = ""
            if c.image.tags:
                image = c.image.tags[0]
            workloads.append({
                "id":     c.name,
                "host":   "docker-host",
                "name":   c.name,
                "kind":   "container",
                "image":  image,
                "status": "running" if running else "stopped",
                "up":     docker_container_uptime(c),
                "cpu":    cpu,
                "ram":    ram,
                "url":    "",
            })
    except Exception as e:
        print(f"[docker] containers error: {e}")

    # ── Proxmox VMs + LXCs
    try:
        px = get_proxmox()
        for node in px.nodes.get():
            n = node["node"]

            # VMs
            for vm in px.nodes(n).qemu.get():
                vmid = vm["vmid"]
                s = px.nodes(n).qemu(vmid).status.current.get()
                uptime = s.get("uptime", 0)
                status = s.get("status", "stopped")
                workloads.append({
                    "id":     f"vm-{vmid}",
                    "host":   n.lower(),
                    "name":   vm.get("name", f"vm-{vmid}"),
                    "kind":   "vm",
                    "image":  f"VMID {vmid}",
                    "status": status,
                    "up":     fmt_uptime(uptime) if uptime else "—",
                    "cpu":    round(s.get("cpu", 0) * 100, 1),
                    "ram":    round(s.get("mem", 0) / 1024 ** 2, 1),
                    "url":    "",
                })

            # LXCs
            for lxc in px.nodes(n).lxc.get():
                vmid = lxc["vmid"]
                s = px.nodes(n).lxc(vmid).status.current.get()
                uptime = s.get("uptime", 0)
                status = s.get("status", "stopped")
                workloads.append({
                    "id":     f"lxc-{vmid}",
                    "host":   n.lower(),
                    "name":   lxc.get("name", f"lxc-{vmid}"),
                    "kind":   "lxc",
                    "image":  f"LXC {vmid}",
                    "status": status,
                    "up":     fmt_uptime(uptime) if uptime else "—",
                    "cpu":    round(s.get("cpu", 0) * 100, 1),
                    "ram":    round(s.get("mem", 0) / 1024 ** 2, 1),
                    "url":    "",
                })
    except Exception as e:
        print(f"[proxmox] containers error: {e}")

    return workloads

# ── /api/containers/:id/logs ──────────────────────────────────────────────────

@app.get("/api/containers/{container_id}/logs")
def get_logs(container_id: str, tail: int = 200):
    try:
        d = get_docker()
        c = d.containers.get(container_id)
        raw = c.logs(tail=tail, timestamps=True).decode("utf-8", errors="replace")
        lines = []
        for line in raw.strip().splitlines():
            if " " in line:
                ts, msg = line.split(" ", 1)
                lines.append({"ts": ts[11:19], "msg": msg})
            else:
                lines.append({"ts": "", "msg": line})
        return {"lines": lines}
    except dockerlib.errors.NotFound:
        raise HTTPException(404, "container not found")
    except Exception as e:
        raise HTTPException(500, str(e))

# ── /api/containers/:id/start|stop|restart ────────────────────────────────────

@app.post("/api/containers/{container_id}/start")
def start_container(container_id: str):
    return _container_action(container_id, "start")

@app.post("/api/containers/{container_id}/stop")
def stop_container(container_id: str):
    return _container_action(container_id, "stop")

@app.post("/api/containers/{container_id}/restart")
def restart_container(container_id: str):
    return _container_action(container_id, "restart")

def _container_action(container_id: str, action: str):
    # Docker containers
    try:
        d = get_docker()
        c = d.containers.get(container_id)
        getattr(c, action)()
        return {"ok": True}
    except dockerlib.errors.NotFound:
        pass
    except Exception as e:
        raise HTTPException(500, str(e))

    # Proxmox VMs / LXCs — id format: "vm-<vmid>" or "lxc-<vmid>"
    try:
        px = get_proxmox()
        kind, vmid = container_id.split("-", 1)
        vmid = int(vmid)
        for node in px.nodes.get():
            n = node["node"]
            try:
                if kind == "vm":
                    getattr(px.nodes(n).qemu(vmid).status, action).post()
                elif kind == "lxc":
                    getattr(px.nodes(n).lxc(vmid).status, action).post()
                return {"ok": True}
            except Exception:
                continue
    except Exception as e:
        raise HTTPException(500, str(e))

    raise HTTPException(404, "workload not found")
