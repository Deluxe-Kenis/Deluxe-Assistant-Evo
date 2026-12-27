// cr: haimiya md saca
// info/ping — kartu RICH HTML: RAM / Disk / CPU (geser atau ketuk tab), tema Polos.
// Ide & tampilan dasar: PutraMods Officiall (Lulli-bot) — ditulis ulang untuk Haimiya MD:
//  • dikirim lewat lib/richsend (jalur yang sama dengan menu & plugin rich lain)
//  • grafik tren memakai sampel asli (bot mencatat tiap 15 dtk), bukan angka acak
//  • gaya mengikuti tema Polos (datar, satu aksen, gerak halus); gagal kirim → balasan teks biasa
const os = require('os')
const fs = require('fs')
const { execFileSync } = require('child_process')

const lazy = (p) => { try { return require(p) } catch { return null } }

// ───────────── util ─────────────
const clamp = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo }
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
function size(n) {
  let i = 0, v = Math.max(0, Number(n) || 0)
  while (v >= 1024 && i < UNITS.length - 1) { v /= 1024; i++ }
  const num = (i === 0 || v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2))
  return { num, unit: UNITS[i], full: `${num} ${UNITS[i]}` }
}
const pad2 = (n) => String(n).padStart(2, '0')
function runtime(sec) {
  sec = Math.max(0, Math.floor(sec || 0))
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  return d > 0 ? `${d}d ${h}h ${pad2(m)}m ${pad2(s)}s` : `${h}h ${pad2(m)}m ${pad2(s)}s`
}
const status = (p) => (p >= 90 ? { cls: 'crit', label: 'Kritis' } : p >= 75 ? { cls: 'warn', label: 'Waspada' } : { cls: 'ok', label: 'Normal' })

// ───────────── pengukuran ─────────────
function readRam() {
  const total = os.totalmem() || 1
  let free = os.freemem(), cache = 0, swapTotal = 0, swapFree = 0
  try {
    if (fs.existsSync('/proc/meminfo')) {
      const t = fs.readFileSync('/proc/meminfo', 'utf8')
      const g = (k) => { const m = t.match(new RegExp('^' + k + ':\\s+(\\d+)', 'm')); return m ? Number(m[1]) * 1024 : null }
      const mf = g('MemFree'), av = g('MemAvailable')
      const c = (g('Buffers') || 0) + (g('Cached') || 0) + (g('SReclaimable') || 0)
      if (mf != null) free = mf
      if (c > 0) cache = c
      else if (av != null && av > free) cache = av - free
      swapTotal = g('SwapTotal') || 0
      swapFree = g('SwapFree') || 0
    }
  } catch {}
  let used = Math.max(0, total - free - cache)
  if (used + cache + free > total) cache = Math.max(0, total - used - free)
  const percent = +clamp((used / total) * 100, 0, 100).toFixed(1)
  const cachePercent = +clamp((cache / total) * 100, 0, Math.max(0, 100 - percent)).toFixed(1)
  return { total, used, cache, free, percent, cachePercent, swap: swapTotal > 0 ? `${size(Math.max(0, swapTotal - swapFree)).full} / ${size(swapTotal).full}` : 'mati' }
}

function readDisk() {
  const out = (total, used, reserved, free) => ({
    total, used, reserved, free,
    percent: total ? +clamp((used / total) * 100, 0, 100).toFixed(1) : 0,
    reservedPercent: total ? +clamp((reserved / total) * 100, 0, 100).toFixed(1) : 0
  })
  try {
    if (typeof fs.statfsSync === 'function') {
      const s = fs.statfsSync(process.platform === 'win32' ? 'C:' : '/')
      const total = Number(s.blocks) * Number(s.bsize), avail = Number(s.bavail) * Number(s.bsize), free = Number(s.bfree) * Number(s.bsize)
      if (total > 0) return out(total, Math.max(0, total - free), Math.max(0, free - avail), Math.max(0, avail))
    }
  } catch {}
  try {
    const rows = execFileSync('df', ['-kP', '/'], { timeout: 3000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n')
    const c = rows[rows.length - 1].trim().split(/\s+/)
    const total = Number(c[1]) * 1024, used = Number(c[2]) * 1024, avail = Number(c[3]) * 1024
    if (total > 0) return out(total, used, Math.max(0, total - used - avail), avail)
  } catch {}
  return out(0, 0, 0, 0)
}

// CPU % asli = selisih waktu sibuk antar sampel (bukan sekadar load average)
const cpuTimes = () => {
  let idle = 0, total = 0
  for (const c of os.cpus() || []) { for (const k in c.times) total += c.times[k]; idle += c.times.idle }
  return { idle, total }
}
const G = (global.__hmPing = global.__hmPing || { hist: { ram: [], disk: [], cpu: [] }, prev: cpuTimes(), last: { ram: 0, disk: 0, cpu: 0 }, at: 0, timer: null })
const MAX_HIST = 24

function sample() {
  const now = cpuTimes()
  const dIdle = now.idle - G.prev.idle, dTotal = now.total - G.prev.total
  let cpu
  if (dTotal > 0) cpu = clamp((1 - dIdle / dTotal) * 100, 0, 100)
  else cpu = clamp((os.loadavg()[0] / (os.cpus().length || 1)) * 100, 0, 100)
  G.prev = now
  G.last = { ram: readRam().percent, disk: readDisk().percent, cpu: +cpu.toFixed(1) }
  G.at = Date.now()
  for (const k of ['ram', 'disk', 'cpu']) {
    G.hist[k].push(G.last[k])
    if (G.hist[k].length > MAX_HIST) G.hist[k].shift()
  }
}
if (!G.timer) {
  sample()
  G.timer = setInterval(sample, 15000)
  if (G.timer.unref) G.timer.unref()
}

function collect(botName, latency) {
  if (Date.now() - G.at > 3000) sample()
  const cpus = os.cpus() || []
  const cores = cpus.length || 1
  const load = os.loadavg()
  const ram = readRam(), disk = readDisk()
  const cpuPct = G.last.cpu
  const mem = process.memoryUsage()
  return {
    botName: String(botName || 'Haimiya MD'),
    latency,
    cpu: {
      percent: cpuPct, cores, load1: load[0].toFixed(2), load5: load[1].toFixed(2), load15: load[2].toFixed(2),
      model: ((cpus[0] && cpus[0].model) || 'Server CPU').replace(/\(R\)|\(TM\)|CPU|@.*$/gi, ' ').replace(/\s+/g, ' ').trim(),
      idle: +Math.max(0, 100 - cpuPct).toFixed(1)
    },
    ram: { ...ram, usedS: size(ram.used), cacheS: size(ram.cache), freeS: size(ram.free), totalS: size(ram.total), heap: size(mem.heapUsed).full, rss: size(mem.rss).full },
    disk: { ...disk, usedS: size(disk.used), reservedS: size(disk.reserved), freeS: size(disk.free), totalS: size(disk.total) },
    runtimeName: typeof Bun !== 'undefined' ? `Bun ${Bun.version || ''}` : `Node ${process.version}`,
    osType: `${os.type()} ${os.release()}`, arch: os.arch(), hostname: os.hostname(),
    botUpSec: Math.floor(process.uptime()),
    hist: { ram: [...G.hist.ram], disk: [...G.hist.disk], cpu: [...G.hist.cpu] },
    at: Date.now()
  }
}

// ───────────── tampilan (tema Polos) ─────────────
const ACCENT = (() => { try { return require('../../haimiya/lib/theme').RICH.polos.accent[0] } catch { return '#5b8def' } })()

const CSS = `
:root{--bg:#0e1013;--sf:#15181d;--sf2:#1b1f26;--ln:#272c35;--ink:#e9ebef;--mut:#8a909c;--dim:#5d6470;--ac:${ACCENT};--ok:#4fc08d;--warn:#e2a24b;--crit:#e5534b}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
html,body{width:100%;background:transparent;color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}
body{padding:4px}
.card{width:100%;max-width:410px;margin:0 auto;background:var(--bg);border:1px solid #23272f;border-radius:16px;padding:16px 16px 14px;overflow:hidden;animation:cardin .5s cubic-bezier(.2,.7,.2,1) both}
.hdr{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-bottom:13px;border-bottom:1px solid #20242c}
.hdrL{min-width:0;flex:1}
.bt{font-size:15px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:11px;font-weight:500;color:var(--mut)}
.hdrR{display:flex;gap:16px;flex:none}
.hm i{display:block;font-style:normal;font-size:10.5px;font-weight:500;color:var(--mut);margin-bottom:3px}
.hm b{display:flex;align-items:center;gap:5px;font-size:13.5px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.live{width:7px;height:7px;border-radius:50%;background:var(--ok);animation:ping 2s ease-out infinite}
.vp{position:relative;width:100%;overflow:hidden;padding-top:14px;touch-action:pan-y}
.track{display:flex;width:300%;transition:transform .34s cubic-bezier(.22,1,.36,1)}
.page{width:33.3333%;flex-shrink:0;padding:0 2px}
.ptop{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.pt{font-size:19px;font-weight:700;color:#fff}
.ps{margin-top:2px;font-size:11.5px;color:var(--mut);font-weight:500;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:8px;font-size:11.5px;font-weight:600;background:var(--sf);border:1px solid var(--ln)}
.pill i{width:7px;height:7px;border-radius:50%}
.pill.ok{color:#8fd9b8}.pill.ok i{background:var(--ok)}
.pill.warn{color:#efc47f}.pill.warn i{background:var(--warn)}
.pill.crit{color:#f08c85}.pill.crit i{background:var(--crit)}
.arcw{position:relative;width:270px;height:148px;margin:8px auto 6px;display:flex;align-items:flex-end;justify-content:center}
.arcs{width:270px;height:148px;overflow:visible;display:block}
.trk{fill:none;stroke:#232832;stroke-width:14;stroke-linecap:round}
.fill{fill:none;stroke-width:14;stroke-linecap:round;stroke-dasharray:326.73;stroke-dashoffset:326.73;transition:stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1),stroke .3s}
.fill.ok{stroke:var(--ok)}.fill.warn{stroke:var(--warn)}.fill.crit{stroke:var(--crit)}
.tick{stroke:#3a404b;stroke-width:1.6}
.tip{fill:#fff;transition:cx 1s cubic-bezier(.2,.7,.2,1),cy 1s cubic-bezier(.2,.7,.2,1)}
.arcc{position:absolute;left:0;right:0;bottom:6px;text-align:center;pointer-events:none}
.pr{display:inline-flex;align-items:baseline;justify-content:center;line-height:1}
.pn{font-size:50px;font-weight:600;color:var(--ink);letter-spacing:-1.5px;font-variant-numeric:tabular-nums}
.ps2{font-size:18px;font-weight:500;color:var(--mut);margin-left:3px}
.as{margin-top:5px;font-size:12px;font-weight:500;color:var(--mut)}
.seg{margin-top:10px}
.bar{position:relative;height:10px;border-radius:5px;background:#232832;overflow:hidden;display:flex}
.p1{height:100%;transition:width 1s cubic-bezier(.2,.7,.2,1)}
.p1.ok{background:var(--ok)}.p1.warn{background:var(--warn)}.p1.crit{background:var(--crit)}
.p2{height:100%;background:#34476e;transition:width 1s cubic-bezier(.2,.7,.2,1)}
.mk{position:absolute;top:0;bottom:0;width:2px;background:var(--bg);z-index:2}
.m75{left:75%}.m90{left:90%}
.sc{position:relative;height:14px;margin-top:4px;font-size:9.5px;font-weight:600;color:var(--dim)}
.sc span{position:absolute;transform:translateX(-50%)}
.s75{left:75%}.s90{left:90%}
.leg{display:flex;align-items:center;gap:14px;margin-top:6px;font-size:11px;color:var(--mut);flex-wrap:wrap}
.li{display:inline-flex;align-items:center;gap:5px}
.sq{width:8px;height:8px;border-radius:2px}
.sq.ok{background:var(--ok)}.sq.warn{background:var(--warn)}.sq.crit{background:var(--crit)}.sq.sec{background:#34476e}.sq.free{background:#2c313b}
.li b{color:var(--ink);font-weight:600}
.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:12px}
.box{border-radius:12px;background:var(--sf);border:1px solid var(--ln);padding:11px 11px 10px;min-width:0}
.box i{display:block;font-style:normal;font-size:10.5px;font-weight:500;color:var(--mut);margin-bottom:5px}
.bv{display:flex;align-items:baseline;gap:3px;white-space:nowrap}
.bv b{font-size:17px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}
.bv span{font-size:11px;font-weight:600;color:var(--mut)}
.tw{margin-top:13px}
.th{display:flex;align-items:center;justify-content:space-between;font-size:11px;margin-bottom:6px}
.th span{color:var(--mut);font-weight:500}.th b{color:#a7adb8;font-weight:600;font-variant-numeric:tabular-nums}
.tc{height:52px;border-radius:10px;background:var(--sf);border:1px solid var(--ln);overflow:hidden}
.tc svg{width:100%;height:100%;display:block;overflow:visible}
.meta{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:10px;font-size:10.5px;color:var(--mut);white-space:nowrap;overflow:hidden}
.meta b{color:#d5d9e0;font-weight:600}
.hint{text-align:center;margin-top:14px;font-size:10.5px;font-weight:500;color:var(--dim)}
.tabs{margin-top:10px;padding:4px;border-radius:12px;background:#12151a;border:1px solid #23272f;display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px}
.tab{position:relative;height:36px;border-radius:8px;border:0;background:transparent;color:var(--mut);font-size:12.5px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;transition:background .15s,color .15s,transform .12s}
.tab:active{transform:scale(.96)}
.tab.on{background:#1f2430;color:var(--ink)}
.tab::after{content:'';position:absolute;left:30%;right:30%;bottom:3px;height:2px;border-radius:2px;background:var(--ac);transform:scaleX(0);transition:transform .22s cubic-bezier(.2,.7,.2,1)}
.tab.on::after{transform:scaleX(1)}
.td{width:7px;height:7px;border-radius:50%}
.td.ok{background:var(--ok)}.td.warn{background:var(--warn)}.td.crit{background:var(--crit)}
.hdr,.page .ptop,.page .arcw,.page .seg,.page .leg,.page .grid,.page .tw,.page .meta{animation:rise .45s cubic-bezier(.2,.7,.2,1) both}
.page .arcw{animation-delay:.06s}.page .seg{animation-delay:.12s}.page .leg{animation-delay:.16s}.page .grid{animation-delay:.2s}.page .tw{animation-delay:.26s}.page .meta{animation-delay:.3s}
@keyframes cardin{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}
@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(79,192,141,.5)}80%,100%{box-shadow:0 0 0 7px rgba(79,192,141,0)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`.replace(/\s*\n\s*/g, '')

const SCRIPT = `
(function(){
var D=__DATA__,ARC=326.73,CX=160,CY=132,R=104,cur=0,$=function(i){return document.getElementById(i)};
function cl(v,a,b){v=+v;if(!isFinite(v))v=a;return Math.max(a,Math.min(b,v))}
function st(p){return p>=90?{c:'crit',l:'Kritis',s:'#e5534b',f:'rgba(229,83,75,.14)'}:p>=75?{c:'warn',l:'Waspada',s:'#e2a24b',f:'rgba(226,162,75,.14)'}:{c:'ok',l:'Normal',s:'#4fc08d',f:'rgba(79,192,141,.14)'}}
function setTab(i){cur=cl(i,0,2);$('track').style.transform='translateX(-'+(cur*33.3333)+'%)';for(var k=0;k<3;k++){var b=$('tab'+k);if(b)b.classList.toggle('on',k===cur)}}
for(var t=0;t<3;t++)(function(i){var b=$('tab'+i);if(b)b.addEventListener('click',function(){setTab(i)})})(t);
var vp=$('vp'),sx=0,sy=0,tr=false;
if(vp){vp.addEventListener('pointerdown',function(e){sx=e.clientX;sy=e.clientY;tr=true});
vp.addEventListener('pointerup',function(e){if(!tr)return;tr=false;var dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)){if(dx<0&&cur<2)setTab(cur+1);else if(dx>0&&cur>0)setTab(cur-1)}});
vp.addEventListener('pointercancel',function(){tr=false})}
function gauge(k,p){p=cl(p,0,100);var s=st(p),a=$('arc-'+k),d=$('dot-'+k);
if(a){a.style.strokeDashoffset=String(ARC*(1-p/100));a.setAttribute('class','fill '+s.c)}
if(d){var th=Math.PI*(1-p/100);d.setAttribute('cx',(CX+R*Math.cos(th)).toFixed(1));d.setAttribute('cy',(CY-R*Math.sin(th)).toFixed(1))}}
function trend(k,arr){var ar=$('tA-'+k),ln=$('tL-'+k),dt=$('tD-'+k);if(!ar||!ln)return;
if(arr.length<2)arr=[arr[0]||0,arr[0]||0];
var s=st(arr[arr.length-1]),W=336,H=52,pts=[];
for(var i=0;i<arr.length;i++)pts.push([i/(arr.length-1)*W,H-6-cl(arr[i],0,100)/100*(H-14)]);
var d='M '+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
for(var j=1;j<pts.length;j++)d+=' L '+pts[j][0].toFixed(1)+' '+pts[j][1].toFixed(1);
ln.setAttribute('d',d);ln.setAttribute('stroke',s.s);ar.setAttribute('d',d+' L '+W+' '+H+' L 0 '+H+' Z');ar.setAttribute('fill',s.f);
var l=pts[pts.length-1];dt.setAttribute('cx',l[0].toFixed(1));dt.setAttribute('cy',l[1].toFixed(1));dt.setAttribute('fill',s.s)}
function rt(sec){sec=Math.max(0,Math.floor(sec||0));var d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=sec%60,p=function(n){return String(n).padStart(2,'0')};return(d>0?d+'d ':'')+h+'h '+p(m)+'m '+p(s)+'s'}
function clock(){var e=Math.floor((Date.now()-D.at)/1000),r=$('runtime');if(r)r.textContent=rt(D.botUpSec+e)}
['ram','disk','cpu'].forEach(function(k){trend(k,D.hist[k]||[D[k]])});
setTimeout(function(){gauge('ram',D.ram);gauge('disk',D.disk);gauge('cpu',D.cpu)},120);
clock();setInterval(clock,1000);
})();
`.replace(/\n/g, '')

function page(i, key, o) {
  const s = status(o.pct)
  const peak = Math.round(Math.max(o.pct, ...(o.hist || [0])))
  return `<div class="page"><div class="ptop"><div><div class="pt">${o.title}</div><div class="ps">${esc(o.sub)}</div></div><div class="pill ${s.cls}"><i></i>${s.label}</div></div>
<div class="arcw"><svg class="arcs" viewBox="0 0 320 156"><path class="trk" d="M 56 132 A 104 104 0 0 1 264 132"/><path class="fill ${s.cls}" id="arc-${key}" d="M 56 132 A 104 104 0 0 1 264 132"/><line class="tick" x1="227.9" y1="64.1" x2="239.2" y2="52.8"/><line class="tick" x1="251.3" y1="102.3" x2="266.5" y2="97.4"/><circle class="tip" id="dot-${key}" cx="56" cy="132" r="4"/></svg>
<div class="arcc"><div class="pr"><span class="pn">${Math.round(o.pct)}</span><span class="ps2">%</span></div><div class="as">${esc(o.arcSub)}</div></div></div>
<div class="seg"><div class="bar"><div class="p1 ${s.cls}" style="width:${o.pct}%"></div><div class="p2" style="width:${o.sec || 0}%"></div><div class="mk m75"></div><div class="mk m90"></div></div><div class="sc"><span class="s75">75</span><span class="s90">90</span></div></div>
<div class="leg">${o.legend.map((l) => `<span class="li"><span class="sq ${l[0] === 'main' ? s.cls : l[0]}"></span>${esc(l[1])} <b>${esc(l[2])}</b></span>`).join('')}</div>
<div class="grid">${o.boxes.map((b) => `<div class="box"><i>${esc(b[0])}</i><div class="bv"><b>${esc(b[1])}</b><span>${esc(b[2])}</span></div></div>`).join('')}</div>
<div class="tw"><div class="th"><span>${o.trendTitle}</span><b>puncak ${peak}%</b></div><div class="tc"><svg viewBox="0 0 340 52" preserveAspectRatio="none"><line x1="0" y1="13" x2="340" y2="13" stroke="rgba(255,255,255,.04)"/><line x1="0" y1="26" x2="340" y2="26" stroke="rgba(255,255,255,.04)"/><line x1="0" y1="39" x2="340" y2="39" stroke="rgba(255,255,255,.04)"/><path id="tA-${key}" d="" fill="rgba(79,192,141,.14)"/><path id="tL-${key}" d="" fill="none" stroke="#4fc08d" stroke-width="2" stroke-linejoin="round"/><circle id="tD-${key}" cx="336" cy="26" r="3" fill="#4fc08d"/></svg></div></div>
<div class="meta">${o.meta.map((m) => `<span>${esc(m[0])} <b>${esc(m[1])}</b></span>`).join('')}</div></div>`
}

function buildHtml(d) {
  const sr = status(d.ram.percent), sd = status(d.disk.percent), sc = status(d.cpu.percent)
  const pages = [
    page(0, 'ram', {
      title: 'RAM', sub: 'Memori server', pct: d.ram.percent, sec: d.ram.cachePercent, hist: d.hist.ram,
      arcSub: `${d.ram.usedS.full} dari ${d.ram.totalS.full}`, trendTitle: 'Tren memori',
      legend: [['main', 'Pakai', d.ram.usedS.full], ['sec', 'Cache', d.ram.cacheS.full], ['free', 'Bebas', d.ram.freeS.full]],
      boxes: [['Terpakai', d.ram.usedS.num, d.ram.usedS.unit], ['Bebas', d.ram.freeS.num, d.ram.freeS.unit], ['Total', d.ram.totalS.num, d.ram.totalS.unit]],
      meta: [['Swap', d.ram.swap], ['Heap bot', d.ram.heap], ['RSS bot', d.ram.rss]]
    }),
    page(1, 'disk', {
      title: 'Disk', sub: 'Penyimpanan server', pct: d.disk.percent, sec: d.disk.reservedPercent, hist: d.hist.disk,
      arcSub: `${d.disk.usedS.full} dari ${d.disk.totalS.full}`, trendTitle: 'Tren penyimpanan',
      legend: [['main', 'Pakai', d.disk.usedS.full], ['sec', 'Sistem', d.disk.reservedS.full], ['free', 'Bebas', d.disk.freeS.full]],
      boxes: [['Terpakai', d.disk.usedS.num, d.disk.usedS.unit], ['Bebas', d.disk.freeS.num, d.disk.freeS.unit], ['Total', d.disk.totalS.num, d.disk.totalS.unit]],
      meta: [['Mount', '/'], ['OS', d.osType], ['Host', d.hostname]]
    }),
    page(2, 'cpu', {
      title: 'CPU', sub: d.cpu.model, pct: d.cpu.percent, sec: 0, hist: d.hist.cpu,
      arcSub: `Load ${d.cpu.load1} dari ${d.cpu.cores} core`, trendTitle: 'Tren prosesor',
      legend: [['main', 'Pakai', `${d.cpu.percent}%`], ['sec', 'Load 5m', d.cpu.load5], ['free', 'Idle', `${d.cpu.idle}%`]],
      boxes: [['Beban', String(d.cpu.percent), '%'], ['Total core', String(d.cpu.cores), 'vCPU'], ['Load avg', d.cpu.load1, '1m']],
      meta: [['Engine', d.runtimeName], ['Arch', d.arch], ['Load 15m', d.cpu.load15]]
    })
  ].join('')
  const data = JSON.stringify({ ram: d.ram.percent, disk: d.disk.percent, cpu: d.cpu.percent, hist: d.hist, botUpSec: d.botUpSec, at: d.at }).replace(/</g, '\\u003c')
  const ping = d.latency == null ? '—' : `${d.latency} ms`
  return `<meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style>
<div class="card"><div class="hdr"><div class="hdrL"><div class="bt">${esc(d.botName)}</div><div class="sub">Snapshot server</div></div>
<div class="hdrR"><div class="hm"><i>Ping</i><b><span class="live"></span>${esc(ping)}</b></div><div class="hm"><i>Runtime</i><b id="runtime">${esc(runtime(d.botUpSec))}</b></div></div></div>
<div class="vp" id="vp"><div class="track" id="track">${pages}</div></div>
<div class="hint">Geser untuk pindah halaman</div>
<div class="tabs"><button class="tab on" id="tab0"><span class="td ${sr.cls}"></span>RAM</button><button class="tab" id="tab1"><span class="td ${sd.cls}"></span>Disk</button><button class="tab" id="tab2"><span class="td ${sc.cls}"></span>CPU</button></div></div>
<script>${SCRIPT.replace('__DATA__', () => data)}<\/script>`
}

// ───────────── plugin ─────────────
const mb = (n) => `${(n / 1024 / 1024).toFixed(0)} MB`
const grade = (ms) => (ms < 300 ? '🟢 Sangat cepat' : ms < 800 ? '🟡 Normal' : ms < 2000 ? '🟠 Agak lambat' : '🔴 Lambat')

module.exports = {
  name: 'ping',
  command: ['ping', 'pinglive'],
  category: 'info',
  desc: 'Cek bot aktif + kartu RAM / Disk / CPU (rich HTML)',
  buildHtml,
  collect,
  run: async ({ sock, from, reply, config, msg, settings, plugins }) => {
    const sent = Number(msg?.messageTimestamp?.low ?? msg?.messageTimestamp ?? 0) * 1000
    const latency = sent && Date.now() - sent > -5000 ? Math.max(0, Date.now() - sent) : null
    const react = (t) => sock && from && msg?.key ? sock.sendMessage(from, { react: { text: t, key: msg.key } }).catch(() => {}) : null
    await react('📡')
    try {
      const rs = lazy('../../lib/richsend')
      if (!rs || typeof rs.sendHtml !== 'function') throw new Error('richsend tidak tersedia')
      const data = collect(config?.botName || global.botname || 'Haimiya MD', latency)
      await rs.sendHtml(sock, from, buildHtml(data), { label: `Ping ${latency == null ? '' : latency + ' ms'}`.trim(), quoted: msg })
      await react('✅')
    } catch (e) {
      console.error('[ping]', e && e.message)
      await react('❌')
      const fmt = require('../../haimiya/lib/fmt')
      const formatUptime = (lazy('../../lib/utils') || {}).formatUptime || runtime
      const mem = process.memoryUsage(), load = os.loadavg()[0], cores = os.cpus().length || 1
      await reply(
        fmt.card({
          icon: '🏓', title: 'Pong!',
          rows: [
            ['Status', `${config?.botName || 'Bot'} aktif`, '🟢'],
            ['Respons', latency === null ? 'internal' : `${latency} ms`, '⚡'],
            ['Kualitas', latency === null ? '🟢 Normal' : grade(latency), '📶'],
            ['Uptime', formatUptime(process.uptime()), '⏳'],
            ['Mode', settings?.mode || 'public', '⚙️'],
            ['Fitur', `${plugins?.length || 0} plugin`, '🧩']
          ],
          sections: [{ head: 'Server', rows: [['Beban CPU', `${load.toFixed(2)} (${cores} core)`, '🧠'], ['RAM bot', mb(mem.rss), '💾'], ['RAM server', `${mb(os.totalmem() - os.freemem())} / ${mb(os.totalmem())}`, '🖥️']] }]
        })
      )
    }
  }
}
