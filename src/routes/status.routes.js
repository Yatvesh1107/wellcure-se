const os = require("os");
const router = require("express").Router();

const startTime = Date.now();

router.get("/metrics", (req, res) => {
  const cpus = os.cpus();
  const cpuUsage = cpus.map((cpu) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
    const idle = cpu.times.idle;
    return { model: cpu.model.trim(), usage: Number(((1 - idle / total) * 100).toFixed(1)) };
  });

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  res.json({
    success: true,
    data: {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      uptime: os.uptime(),
      processUptime: process.uptime(),
      cpuCount: cpus.length,
      cpuModel: cpus[0]?.model?.trim() || "N/A",
      cpuUsage: Number((cpuUsage.reduce((a, b) => a + b.usage, 0) / cpus.length).toFixed(1)),
      cpuCores: cpuUsage,
      memory: {
        total: totalMem,
        free: freeMem,
        used: usedMem,
        usagePercent: Number(((usedMem / totalMem) * 100).toFixed(1)),
      },
      loadAverage: os.loadavg(),
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || "development",
      serverTime: new Date().toISOString(),
      serverStart: new Date(startTime).toISOString(),
    },
  });
});

router.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Server Status - DR SHIIVANAND</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: 'Inter', sans-serif; background: #f0f2f5; color: #1a1a2e; }
.topbar { background: linear-gradient(135deg, #398C89 0%, #2D6B68 100%); padding: 20px 32px; display: flex; align-items: center; justify-content: space-between; }
.topbar h1 { color: #fff; font-size: 20px; font-weight: 700; letter-spacing: -0.3px; display: flex; align-items: center; gap: 12px; }
.topbar h1 .dot { width: 10px; height: 10px; border-radius: 50%; background: #4ade80; display: inline-block; animation: pulse 2s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
.topbar .time { color: rgba(255,255,255,0.75); font-size: 13px; font-weight: 500; }
.container { max-width: 1400px; margin: 0 auto; padding: 24px; }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-bottom: 24px; }
.stat-card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e8ecf1; transition: all 0.2s; }
.stat-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
.stat-card .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; color: #8896ab; margin-bottom: 6px; }
.stat-card .value { font-size: 28px; font-weight: 800; color: #1a1a2e; letter-spacing: -0.5px; }
.stat-card .sub { font-size: 12px; color: #8896ab; margin-top: 4px; font-weight: 500; }
.stat-card .icon-wrap { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; font-size: 18px; }
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
@media (max-width: 900px) { .charts-row { grid-template-columns: 1fr; } }
.chart-card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e8ecf1; }
.chart-card h3 { font-size: 13px; font-weight: 600; color: #8896ab; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 16px; }
.bar-container { display: flex; flex-direction: column; gap: 10px; }
.bar-row { display: flex; align-items: center; gap: 12px; }
.bar-row .core-label { font-size: 12px; font-weight: 600; color: #4a5568; width: 20px; text-align: right; }
.bar-track { flex: 1; height: 24px; background: #f0f2f5; border-radius: 12px; overflow: hidden; position: relative; }
.bar-fill { height: 100%; border-radius: 12px; transition: width 1s ease; background: linear-gradient(90deg, #4ade80, #398C89); }
.bar-fill.warn { background: linear-gradient(90deg, #fbbf24, #f59e0b); }
.bar-fill.crit { background: linear-gradient(90deg, #f87171, #ef4444); }
.bar-row .pct { font-size: 12px; font-weight: 700; color: #4a5568; width: 44px; text-align: right; }
.mem-bar { height: 32px; border-radius: 16px; background: #f0f2f5; overflow: hidden; position: relative; margin-top: 8px; }
.mem-bar-fill { height: 100%; border-radius: 16px; transition: width 1s ease; background: linear-gradient(90deg, #398C89, #2D6B68); }
.mem-labels { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; font-weight: 500; color: #64748b; }
.load-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; text-align: center; }
.load-item { background: #f8fafc; border-radius: 12px; padding: 14px; }
.load-item .val { font-size: 24px; font-weight: 800; color: #1a1a2e; }
.load-item .lbl { font-size: 11px; font-weight: 600; color: #8896ab; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px; }
.info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #e8ecf1; }
.info-item { padding: 8px 0; }
.info-item .ilbl { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; color: #8896ab; }
.info-item .ival { font-size: 14px; font-weight: 600; color: #1a1a2e; margin-top: 3px; }
.tag { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
.tag-green { background: #dcfce7; color: #166534; }
.tag-blue { background: #dbeafe; color: #1e40af; }
</style>
</head>
<body>
<div class="topbar">
  <h1><span class="dot"></span> DR SHIIVANAND · Server Monitor</h1>
  <span class="time" id="clock">--</span>
</div>
<div class="container">
  <div class="stats-grid" id="statsGrid"></div>
  <div class="charts-row">
    <div class="chart-card">
      <h3>CPU Cores</h3>
      <div class="bar-container" id="cpuCores"></div>
    </div>
    <div class="chart-card">
      <h3>Memory</h3>
      <div class="mem-bar" id="memBar"><div class="mem-bar-fill" id="memBarFill" style="width:0%"></div></div>
      <div class="mem-labels"><span id="memUsed">0 GB used</span><span id="memFree">0 GB free</span></div>
      <div style="margin-top:20px"><h3 style="margin-bottom:12px">Load Average</h3>
      <div class="load-grid" id="loadGrid"></div></div>
    </div>
  </div>
  <div class="info-grid" id="infoGrid"></div>
</div>
<script>
function updateClock() { document.getElementById('clock').textContent = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }); }
setInterval(updateClock, 1000); updateClock();

function fmtSize(bytes) { if (bytes === 0) return '0 B'; const k = 1024; const s = ['B','KB','MB','GB','TB']; const i = Math.floor(Math.log(bytes) / Math.log(k)); return (bytes / Math.pow(k, i)).toFixed(i >= 2 ? 1 : 0) + ' ' + s[i]; }
function fmtUptime(s) { const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60); return d+'d '+h+'h '+m+'m'; }

async function fetchData() {
  try {
    const r = await fetch('/server-status/metrics');
    const d = await r.json();
    if (!d.success) return;
    const data = d.data;

    document.getElementById('statsGrid').innerHTML = [
      { label: 'Uptime', value: fmtUptime(data.uptime), sub: 'Server running', icon: '⏱', bg: '#eef2ff', c: '#4f46e5' },
      { label: 'CPU Usage', value: data.cpuUsage + '%', sub: data.cpuCount + ' cores', icon: '⚡', bg: '#fef3c7', c: '#d97706' },
      { label: 'Memory', value: data.memory.usagePercent + '%', sub: fmtSize(data.memory.used) + ' / ' + fmtSize(data.memory.total), icon: '💾', bg: '#fce7f3', c: '#db2777' },
      { label: 'Process Uptime', value: fmtUptime(data.processUptime), sub: 'Node ' + data.nodeVersion, icon: '⚙️', bg: '#dcfce7', c: '#16a34a' },
      { label: 'Load (1m)', value: data.loadAverage[0].toFixed(2), sub: data.platform + ' ' + data.arch, icon: '📊', bg: '#ede9fe', c: '#7c3aed' },
      { label: 'Load (5m)', value: data.loadAverage[1].toFixed(2), sub: data.hostname, icon: '📈', bg: '#e0f2fe', c: '#0284c7' },
    ].map(s => '<div class="stat-card"><div class="icon-wrap" style="background:'+s.bg+';color:'+s.c+'">'+s.icon+'</div><div class="label">'+s.label+'</div><div class="value">'+s.value+'</div><div class="sub">'+s.sub+'</div></div>').join('');

    document.getElementById('cpuCores').innerHTML = data.cpuCores.map((c, i) => {
      const cls = c.usage > 80 ? 'crit' : c.usage > 50 ? 'warn' : '';
      return '<div class="bar-row"><span class="core-label">'+(i+1)+'</span><div class="bar-track"><div class="bar-fill '+cls+'" style="width:'+c.usage+'%"></div></div><span class="pct">'+c.usage+'%</span></div>';
    }).join('');

    const mp = data.memory.usagePercent;
    document.getElementById('memBarFill').style.width = mp + '%';
    document.getElementById('memBarFill').style.background = mp > 80 ? 'linear-gradient(90deg,#f87171,#ef4444)' : mp > 50 ? 'linear-gradient(90deg,#fbbf24,#f59e0b)' : 'linear-gradient(90deg,#398C89,#2D6B68)';
    document.getElementById('memUsed').textContent = fmtSize(data.memory.used) + ' used';
    document.getElementById('memFree').textContent = fmtSize(data.memory.free) + ' free';

    document.getElementById('loadGrid').innerHTML = ['1m','5m','15m'].map((k, i) => '<div class="load-item"><div class="val">'+data.loadAverage[i].toFixed(2)+'</div><div class="lbl">'+k+'</div></div>').join('');

    document.getElementById('infoGrid').innerHTML = [
      { label: 'Hostname', value: data.hostname },
      { label: 'Platform', value: '<span class="tag tag-blue">'+data.platform+' '+data.arch+'</span>' },
      { label: 'CPU Model', value: data.cpuModel },
      { label: 'Node Version', value: '<span class="tag tag-green">'+data.nodeVersion+'</span>' },
      { label: 'Environment', value: '<span class="tag '+ (data.environment === 'production' ? 'tag-green' : 'tag-blue') +'">'+data.environment+'</span>' },
      { label: 'Server Started', value: new Date(data.serverStart).toLocaleString('en-IN') },
    ].map(i => '<div class="info-item"><div class="ilbl">'+i.label+'</div><div class="ival">'+i.value+'</div></div>').join('');
  } catch(e) { console.error(e); }
}
fetchData();
setInterval(fetchData, 5000);
</script>
</body>
</html>`);
});

module.exports = router;
