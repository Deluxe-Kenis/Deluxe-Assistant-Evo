// cr: haimiya md saca — player HTML "airich" dari Haimiya AI MD (play2HtmlHelper.js), disesuaikan untuk Haimiya
// Dipakai plugins/downloader/play2airich.js. Tanpa emoji / glyph khusus (richui.scrub mengganti emoji di luar <script>).
'use strict'

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// lyrics = hasil livemedia.getLyrics -> { mode: 'sync'|'plain'|'none', lines: [{t, s}] }
function lyricRowsOf(lyrics) {
  if (!lyrics || !Array.isArray(lyrics.lines)) return []
  if (lyrics.mode === 'sync') return lyrics.lines.filter((l) => l.s).map((l) => ({ t: Math.round(l.t * 100) / 100, x: l.s }))
  if (lyrics.mode === 'plain') return lyrics.lines.filter((l) => l.s).map((l) => ({ t: null, x: l.s }))
  return []
}

const jsonForScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

function buildPlay2HtmlPlayer({ title = 'Music Player', artist = 'Haimiya Music', duration = 180, durationText = '', thumbnail = '', audio = null, mime = 'audio/mpeg', lyrics = null }) {
  const totalSec = Math.max(1, Math.floor(Number(duration) || 180))
  const durStr = durationText || fmtTime(totalSec)
  const rows = lyricRowsOf(lyrics)
  const synced = rows.length > 0 && rows[0].t !== null
  const lyricJson = jsonForScript(rows)
  const audioUri = audio && Buffer.isBuffer(audio) ? `data:${mime};base64,${audio.toString('base64')}` : ''
  const bars = Array.from({ length: 36 }, (_, i) => `<i style="--h:${10 + ((i * 19 + 7) % 28)}px"></i>`).join('')

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<style>
*{-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;box-sizing:border-box}
body{margin:0;padding:8px 6px;background:#090a10;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#f0f2f5;display:flex;justify-content:center}
.shell{width:100%;max-width:460px;margin:auto}
.card{background:#111420;border:1px solid rgba(192,132,252,.25);border-radius:20px;overflow:hidden;box-shadow:0 12px 36px rgba(0,0,0,.65)}
.top-bar{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08);font-size:10px;font-weight:800;letter-spacing:1.8px;color:#c084fc;text-transform:uppercase}
.status-pill{padding:3px 8px;border-radius:20px;background:rgba(192,132,252,.12);color:#c084fc;font-size:9px;font-weight:700}
.hero{padding:16px}
.cover-box{width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#181b2a;position:relative;display:flex;align-items:center;justify-content:center}
.cover-box img{width:100%;height:100%;object-fit:cover;display:block}
.cover-placeholder{font-size:18px;font-weight:800;letter-spacing:3px;color:#4c5375}
.track-tag{display:inline-block;margin-top:14px;padding:4px 8px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#a5b4fc;font-size:9px;letter-spacing:1px;font-weight:700}
.track-title{font-size:19px;font-weight:800;line-height:1.25;margin:8px 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track-artist{font-size:13px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wave{height:36px;display:flex;align-items:center;justify-content:center;gap:3px;margin:14px 0}
.wave i{display:block;width:3px;border-radius:4px;background:#c084fc;height:var(--h);opacity:.75}
.controls{display:flex;align-items:center;justify-content:center;gap:20px;margin-top:10px}
.btn{border:1px solid rgba(255,255,255,.12);background:#1a1d2e;color:#fff;border-radius:50%;width:46px;height:46px;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.btn.main{width:62px;height:62px;background:#c084fc;color:#090a10;border:0;font-size:12px;font-weight:900;letter-spacing:.5px;box-shadow:0 0 0 6px rgba(192,132,252,.22)}
.timeline{margin-top:14px}
.range{width:100%;height:4px;accent-color:#c084fc;cursor:pointer}
.times{display:flex;justify-content:space-between;color:#64748b;font-size:10px;font-weight:700;margin-top:4px}
.lyrics-card{margin-top:12px;padding:14px;border:1px solid rgba(255,255,255,.08);border-radius:16px;background:#111420}
.lyrics-head{display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:800;letter-spacing:1.5px;color:#c084fc}
.lyrics-box{height:190px;overflow-y:auto;margin-top:10px;text-align:center;padding:30px 6px;scrollbar-width:none}
.lyrics-box::-webkit-scrollbar{display:none}
.ly{font-size:13.5px;line-height:1.55;color:#475569;padding:6px 4px;border-radius:8px;transition:all .2s ease;font-weight:500}
.ly.active{font-size:16.5px;color:#f1f5f9;font-weight:800;background:rgba(192,132,252,.12)}
.ly.empty{color:#64748b;font-size:12px;padding:35px 10px}
.foot{padding:10px;text-align:center;color:#475569;font-size:9px;letter-spacing:1.5px;font-weight:700}
</style>
</head>
<body>
<div class="shell">
  <div class="card">
    <div class="top-bar">
      <span>HAIMIYA MUSIC / HTML</span>
      <span class="status-pill" id="stPill">READY</span>
    </div>
    <div class="hero">
      <div class="cover-box">
        ${thumbnail ? `<img src="${esc(thumbnail)}" alt="Cover">` : '<div class="cover-placeholder">MUSIC</div>'}
      </div>
      <div class="track-tag">YOUTUBE AIRICH PLAYER</div>
      <div class="track-title">${esc(title)}</div>
      <div class="track-artist">${esc(artist)} - ${esc(durStr)}</div>
      <div class="wave">${bars}</div>
      <div class="controls">
        <button class="btn" id="bBack" title="Mundur 10 detik">-10</button>
        <button class="btn main" id="bPlay" title="Putar / Jeda">PLAY</button>
        <button class="btn" id="bFwd" title="Maju 10 detik">+10</button>
      </div>
      <div class="timeline">
        <input class="range" id="seek" type="range" min="0" max="100" value="0">
        <div class="times"><span id="now">0:00</span><span id="dur">${esc(durStr)}</span></div>
      </div>
    </div>
  </div>

  <div class="lyrics-card">
    <div class="lyrics-head">
      <span>LIVE LYRICS</span>
      <span style="opacity:.6">${synced ? 'SYNCED LRC' : rows.length ? 'TEXT MODE' : 'NO LYRICS'}</span>
    </div>
    <div class="lyrics-box" id="lyBox"></div>
  </div>
  <div class="foot">HAIMIYA MD</div>
</div>

<script>
(function(){
  var audioUri = ${JSON.stringify(audioUri)};
  var L = ${lyricJson};
  var $ = function(id){ return document.getElementById(id); };
  var bPlay = $('bPlay'), bBack = $('bBack'), bFwd = $('bFwd'), seek = $('seek'), now = $('now'), stPill = $('stPill'), box = $('lyBox');
  var audio = null, rows = [];

  function fmt(s){
    s = Math.max(0, Math.floor(s || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  if (L.length === 0) {
    box.innerHTML = '<div class="ly empty">Lirik tidak tersedia untuk lagu ini.<br>Audio tetap bisa diputar lewat player di atas.</div>';
  } else {
    for (var i = 0; i < L.length; i++) {
      var d = document.createElement('div');
      d.className = 'ly';
      d.textContent = L[i].x;
      box.appendChild(d);
      rows.push(d);
    }
  }

  if (audioUri) { try { audio = new Audio(audioUri); } catch(e) {} }
  if (!audio) { stPill.textContent = 'NO AUDIO'; bPlay.textContent = '!'; return; }

  bPlay.onclick = function(){
    if (audio.paused) {
      audio.play().then(function(){ bPlay.textContent = 'JEDA'; stPill.textContent = 'PLAYING'; })
        .catch(function(){ bPlay.textContent = 'PLAY'; stPill.textContent = 'ERROR'; });
    } else {
      audio.pause(); bPlay.textContent = 'PLAY'; stPill.textContent = 'PAUSED';
    }
  };
  bBack.onclick = function(){ audio.currentTime = Math.max(0, audio.currentTime - 10); };
  bFwd.onclick = function(){ audio.currentTime = Math.min(audio.duration || ${totalSec}, audio.currentTime + 10); };
  seek.oninput = function(){ if (audio.duration) audio.currentTime = (Number(seek.value) / 100) * audio.duration; };

  audio.ontimeupdate = function(){
    var cur = audio.currentTime || 0, dur = audio.duration || ${totalSec};
    seek.value = (cur / dur) * 100;
    now.textContent = fmt(cur);
    var activeIdx = -1;
    for (var j = 0; j < L.length; j++) { if (L[j].t !== null && L[j].t <= cur) activeIdx = j; }
    for (var k = 0; k < rows.length; k++) rows[k].classList.toggle('active', k === activeIdx);
    if (activeIdx >= 0 && rows[activeIdx]) rows[activeIdx].scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  audio.onended = function(){ bPlay.textContent = 'PLAY'; stPill.textContent = 'ENDED'; seek.value = 0; now.textContent = '0:00'; };
})();
</script>
</body>
</html>`
}

module.exports = { buildPlay2HtmlPlayer, lyricRowsOf, fmtTime }
