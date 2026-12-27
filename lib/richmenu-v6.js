// Kartu menu v6 (.setmenu rich v6): biru muda, cari fitur, kartu profil berbanner, grid kategori 3 kolom.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'
import users from './users.js'
import _m64 from './util.js'
const { greeting } = _m64
import cats from './hm/categories.js'

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function smallImage(buf, width, max) {
  if (!buf) return ''
  let out = buf
  try {
    const s = require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf', `scale='min(${width},iw)':-2`, '-frames:v', '1', '-q:v', '7', '-f', 'image2pipe', '-c:v', 'mjpeg', 'pipe:1'], { input: buf, maxBuffer: 4194304, timeout: 15000 })
    if (s.length) out = s
  } catch {}
  const mime = out[0] === 0xff ? 'image/jpeg' : out[0] === 0x89 ? 'image/png' : ''
  return mime && out.length <= max ? `data:${mime};base64,${out.toString('base64')}` : ''
}

const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', ai: 'M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM18 15v6M15 18h6',
  down: 'M12 3v12M7 11l5 5 5-5M5 21h14', tool: 'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  make: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', img: 'M3 5h18v14H3zM7 17l4-5 3 3 2-2 4 4M8 9h.1', stic: 'M4 4h16v10l-6 6H4zM14 20v-6h6',
  find: 'M10 3a7 7 0 100 14 7 7 0 000-14M15 15l6 6', info: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 11v6M12 7h.1',
  game: 'M6 8h12a4 4 0 014 4v3a3 3 0 01-5 2l-2-2H9l-2 2a3 3 0 01-5-2v-3a4 4 0 014-4zM8 10v4M6 12h4', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
}
const iconFor = (c) => {
  const rules = [[/main|utama/, 'home'], [/^ai/, 'ai'], [/down/, 'down'], [/tool/, 'tool'], [/maker|canvas/, 'make'], [/image|gambar|anime/, 'img'], [/stic|stik/, 'stic'], [/search|cari/, 'find'], [/info/, 'info'], [/game|fun|marvel|rpg/, 'game']]
  const k = rules.find(([r]) => r.test(String(c).toLowerCase()))
  return `<svg viewBox="0 0 24 24"><path d="${P[k ? k[1] : 'grid']}"/></svg>`
}

async function send(ctx, sub) {
  const { sock, m, prefix, isOwner, isPremium } = ctx
  const { collect } = require('./richmenu')
  const { groups, order } = collect(isOwner)
  if (!order.length) return false
  const label = (c) => (cats.canon(c) === String(c).toLowerCase() ? cats.labelOf(c) : String(c)).toUpperCase()
  const data = order.map((c) => [label(c), groups.get(c).map((e) => e.cmd).join(' ')])
  const total = order.reduce((a, c) => a + groups.get(c).length, 0)
  const open = order.findIndex((c) => c.toLowerCase() === String(sub || '').trim().toLowerCase())
  const banner = smallImage(await require('./thumb').getThumb().catch(() => null), 440, 45000)
  let avatar = ''
  try {
    const r = await fetch(await sock.profilePictureUrl(m.sender, 'image'), { signal: AbortSignal.timeout(6000) })
    if (r.ok) avatar = smallImage(Buffer.from(await r.arrayBuffer()), 120, 12000)
  } catch {}
  const name = m.pushName || String(m.sender).split('@')[0]
  const up = Math.floor(process.uptime())
  const uptime = up < 60 ? `${up} segundos` : up < 3600 ? `${Math.floor(up / 60)} minutos` : `${Math.floor(up / 3600)} horas ${Math.floor((up % 3600) / 60)} minutos`
  const clock = new Date().toLocaleTimeString('es-ES', { timeZone: config.get('timezone') || 'Asia/Jakarta', hour12: false }).replace(/\./g, ':')
  const json = JSON.stringify(data).replace(/</g, '\\u003c')

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box;margin:0;font-family:system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
.w{max-width:480px;margin:0 auto;padding:16px;border-radius:30px;border:1px solid #e3c766;background:linear-gradient(#b4e4ff,#63c6ff);color:#075070}
input{width:100%;padding:16px 20px;border-radius:30px;border:1px solid #fff;background:#dbf3ff;color:#075070;font-size:15px;outline:none}
.pf{margin:16px 0;padding:18px;border-radius:26px;border:1px solid #e3c766;color:#fff;background:linear-gradient(rgba(5,50,80,.45),rgba(5,50,80,.6))${banner ? `,url(${banner}) center/cover` : ',#2a7fb0'};text-shadow:0 1px 4px #000}
.u{display:flex;gap:14px;align-items:center}.a{flex:none;width:76px;height:76px;border-radius:50%;border:3px solid #d9b441;overflow:hidden;display:grid;place-items:center;font-size:30px;font-weight:700;background:#2a7fb0}.a img{width:100%;height:100%;object-fit:cover}
.u b{display:block;font-size:23px;letter-spacing:3px;word-break:break-word}.u small{font-size:13px}
.ch{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:16px}.ch span{padding:9px 16px;border-radius:30px;border:1px solid #e3c766;background:#d4f0ff;font-size:14px;font-weight:700}
.g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.k{padding:22px 4px;border-radius:24px;border:2px solid #dcf8ff;background:#a2ebff;text-align:center;box-shadow:0 8px 16px rgba(0,70,120,.18)}
.k svg{width:34px;height:34px;fill:none;stroke:#cfa62b;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.k b{display:block;margin-top:14px;font-size:14px;letter-spacing:.5px;word-break:break-word}.k small{font-size:12px}
.l{display:none}.h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:700}
button{border:1px solid #e3c766;border-radius:20px;background:#d4f0ff;color:#075070;padding:8px 16px;font-weight:700}
.i{display:block;width:100%;text-align:left;margin-bottom:8px;padding:13px 16px;word-break:break-all}
#t{text-align:center;font-size:12px;margin-top:12px;min-height:16px}
</style></head><body><div class="w">
<input id="q" placeholder="Buscar función..." autocomplete="off">
<div class="pf"><div class="u"><div class="a">${avatar ? `<img src="${avatar}" alt="">` : esc([...name][0] || '?')}</div><div><small>${esc(greeting(config.get('timezone')))},</small><b>${esc(name)}</b><small>${isOwner ? 'Owner' : isPremium ? 'Premium' : 'Miembro'} - ${m.isGroup ? 'Grupo' : 'Privado'}</small></div></div></div>
<div class="ch"><span>${uptime}</span><span>${clock} hora local</span><span>${total} funciones</span><span>${users.list().length} usuarios</span></div>
<div class="g" id="g">${data.map(([n, c], i) => `<div class="k" data-c="${i}">${iconFor(order[i])}<b>${esc(n)}</b><small>${c.split(' ').length} funciones</small></div>`).join('')}</div>
<div class="l" id="l"></div><div id="t">Toca una categoría, luego toca una función para ejecutarla</div></div>
<script>
(function(){var D=${json},P=${JSON.stringify(String(prefix)).replace(/</g, '\\u003c')},d=document,g=d.getElementById('g'),l=d.getElementById('l'),t=d.getElementById('t'),q=d.getElementById('q');
function el(tag,cls,txt){var e=d.createElement(tag);e.className=cls;e.textContent=txt;return e}
function show(title,list){l.innerHTML='';var h=el('div','h','');h.appendChild(el('span','',title));h.appendChild(el('button','b','Volver'));l.appendChild(h);
list.slice(0,60).forEach(function(c){l.appendChild(el('button','i',P+c))});
if(list.length>60){var more=el('button','i','Mostrar todos ('+list.length+')');more.onclick=function(e){e.stopPropagation();more.remove();list.slice(60).forEach(function(c){l.appendChild(el('button','i',P+c))})};l.appendChild(more)}
g.style.display='none';l.style.display='block'}
function home(){q.value='';l.style.display='none';g.style.display='grid'}
function open(i){show(D[i][0],D[i][1].split(' '))}
function copy(s){var a=d.createElement('textarea');a.value=s;d.body.appendChild(a);a.select();var ok=false;try{ok=d.execCommand('copy')}catch(e){}a.remove();t.textContent=ok?'Copiado, pega y envía: '+s:'Escribe: '+s}
d.addEventListener('click',function(e){var k=e.target.closest('.k');if(k){open(+k.getAttribute('data-c'));return}
if(e.target.closest('.b')){home();return}var i=e.target.closest('.i');if(!i)return;var c=i.textContent;
if(typeof window.sendPrompt==='function'){window.sendPrompt(c);t.textContent='Ejecutado: '+c}else copy(c)});
q.oninput=function(){var v=q.value.trim().toLowerCase();if(!v){l.style.display='none';g.style.display='grid';return}var r=[];D.forEach(function(x){x[1].split(' ').forEach(function(c){if(c.indexOf(v)>-1&&r.indexOf(c)<0)r.push(c)})});show(r.length+' resultados',r)};
${open >= 0 ? `open(${open});` : ''}})();
</script></body></html>`
  await require('./rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, 'Menú Rich')
  console.log(`[RICHV6] terkirim ${Math.round(Buffer.byteLength(html) / 1024)} KB`)
  return true
}

const _exports = { send }

export default _exports
export { _exports as 'module.exports' }
