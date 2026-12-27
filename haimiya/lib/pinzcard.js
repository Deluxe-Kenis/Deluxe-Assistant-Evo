// cr: haimiya md saca
// Kartu galeri Pinterest (Rich HTML) untuk .pinz — gambar ditanam base64 di HTML (sandbox WA tanpa jaringan).
'use strict'

const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028|\u2029/g, '')

const TPL = String.raw`<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{background:transparent!important}
body{color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;user-select:none;-webkit-user-select:none;padding:2px;overflow-x:hidden}
.card{width:100%;max-width:420px;margin:0 auto;position:relative;padding:10px 12px 12px;border:4px solid rgba(255,255,255,.10);border-radius:26px;background:linear-gradient(165deg,#1a1a22,#0c0c12 55%,#101018);box-shadow:inset 0 0 0 3px rgba(0,0,0,.45),0 8px 24px rgba(0,0,0,.45)}
.topbar{display:flex;gap:8px;padding:2px 2px 8px}
.topbar input{flex:1;min-width:0;height:40px;border-radius:20px;border:2px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);color:#fff;padding:0 15px;font-size:13.5px;outline:none}
.topbar input:focus{border-color:#e60023}
.topbar button{height:40px;min-width:64px;border:0;border-radius:20px;background:linear-gradient(#ff4d5e,#e60023);color:#fff;font-weight:800;font-size:13px;box-shadow:0 3px rgba(120,0,15,.8);cursor:pointer}
.chips{display:flex;gap:6px;overflow-x:auto;padding:0 2px 8px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:0 0 auto;padding:5px 12px;border-radius:14px;background:rgba(255,255,255,.12);color:#fff;font-size:11.5px;border:none;cursor:pointer}
.screen{position:relative;height:480px;border-radius:18px;overflow:hidden;background:#0a0a0e;border:3px solid rgba(0,0,0,.55);box-shadow:inset 0 0 0 2px rgba(255,255,255,.05)}
.gr{position:absolute;inset:0;overflow-y:auto;padding:8px;touch-action:pan-y;overflow-anchor:none}
.round{display:flex;gap:8px;align-items:flex-start;margin-bottom:8px}
.gcol{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.cell{border-radius:12px;overflow:hidden;background:#17171f;cursor:pointer;width:100%}
.cell img{width:100%;display:block}
.cell:active{opacity:.8}
.gnav{position:absolute;right:8px;z-index:5;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(20,20,28,.9);color:#fff;font-size:14px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.5)}
.gnav.up{bottom:52px}
.gnav.dn{bottom:10px}
.gnav:active{transform:scale(.9)}
.fs{position:absolute;inset:0;z-index:20;display:none;flex-direction:column;background:#000}
.fs.on{display:flex}
.fbar{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:8px 10px;background:rgba(0,0,0,.85)}
.fbar .fpos{flex:1;text-align:center;font:bold 11px monospace;letter-spacing:.5px;opacity:.9}
.fbtn{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.1);color:#fff;font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.fbtn:active{transform:scale(.9)}
.fbtn.dl{background:#e60023;border-color:#ff6b76}
.fbtn.lk{background:rgba(255,255,255,.16)}
.fscroll{flex:1;overflow-y:auto;scroll-snap-type:y mandatory;touch-action:pan-y}
.fslide{height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;align-items:center;justify-content:center;padding:6px}
.fslide img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px}
.fnav{position:absolute;right:10px;z-index:6;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(28,28,38,.92);color:#fff;font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.55)}
.fnav.up{bottom:74px}
.fnav.dn{bottom:24px}
.fnav:active{transform:scale(.9)}
.toast{position:absolute;left:50%;bottom:14px;transform:translateX(-50%) translateY(16px);background:rgba(25,25,32,.95);padding:8px 14px;border-radius:12px;font-size:11.5px;opacity:0;transition:all .25s;z-index:30;pointer-events:none;max-width:88%;text-align:center}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
</style>

<div class="card">
  <div class="topbar">
    <input id="q" type="search" placeholder="Cari di Pinterest..." enterkeyhint="search">
    <button id="go">Cari</button>
  </div>
  <div class="chips" id="chips"></div>
  <div class="screen" id="screen">
    <div class="gr" id="grid">
      <div class="round" id="r0">
        <div class="gcol">__COL_A__</div>
        <div class="gcol">__COL_B__</div>
      </div>
    </div>
    <button class="gnav up" id="gup">▲</button>
    <button class="gnav dn" id="gdn">▼</button>

    <div class="fs" id="fs">
      <div class="fbar">
        <button class="fbtn" id="fBack">←</button>
        <div class="fpos" id="fPos">1 / 1</div>
        <button class="fbtn lk" id="fLink" title="Salin link">🔗</button>
        <button class="fbtn dl" id="fDl" title="Salin perintah simpan">⬇️</button>
      </div>
      <div class="fscroll" id="fscroll"></div>
      <button class="fnav up" id="fUp">▲</button>
      <button class="fnav dn" id="fDn">▼</button>
    </div>
    <div class="toast" id="toast"></div>
  </div>
</div>

<script>
(function(){
  var LINKS = __LINKS__;
  var QDEF = __QDEF__;
  var PFX = __PFX__;
  var N = LINKS.length;

  var grid=document.getElementById('grid'), base=document.getElementById('r0'),
      fsEl=document.getElementById('fs'), fscroll=document.getElementById('fscroll'),
      fPos=document.getElementById('fPos'), toastEl=document.getElementById('toast'),
      input=document.getElementById('q');
  var cur=0, toastT=null, tpl=null, inited=false, rounds=1, fT=null;

  input.value=QDEF;

  function toast(t){
    toastEl.textContent=t; toastEl.classList.add('show');
    clearTimeout(toastT); toastT=setTimeout(function(){ toastEl.classList.remove('show'); },3000);
  }

  function copyText(t, okMsg){
    var started=false;
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        started=true;
        navigator.clipboard.writeText(t)
          .then(function(){ toast(okMsg); })
          .catch(function(){ fallback(t, okMsg); });
      }
    }catch(e){}
    if(!started) fallback(t, okMsg);
    function fallback(t2, m2){
      try{
        var ta=document.createElement('textarea');
        ta.value=t2; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        var ok=document.execCommand('copy');
        ta.remove();
        toast(ok?m2:'Gagal menyalin');
      }catch(e){ toast('Gagal menyalin'); }
    }
  }

  function init(){
    if(inited) return;
    inited=true;
    var ch=grid.clientHeight||480;
    var h=base.offsetHeight+8;
    if(h>0 && h<ch*1.6){
      var cols=base.querySelectorAll('.gcol'), reps=Math.ceil(ch*1.6/h);
      for(var c=0;c<cols.length;c++){
        var s=cols[c].innerHTML;
        for(var r=1;r<reps;r++) cols[c].insertAdjacentHTML('beforeend', s);
      }
    }
    tpl=base.cloneNode(true); tpl.removeAttribute('id');
    grid.appendChild(tpl.cloneNode(true)); rounds++;
    grid.addEventListener('scroll', onGrid);
  }
  function onGrid(){
    var st=grid.scrollTop, ch=grid.clientHeight, sh=grid.scrollHeight;
    if(st+ch >= sh-ch*1.5){
      grid.appendChild(tpl.cloneNode(true)); rounds++;
      if(rounds>12){
        var f=grid.firstElementChild;
        var hh=f.offsetHeight+8;
        if(st>hh+ch){ grid.removeChild(f); rounds--; grid.scrollTop=st-hh; }
      }
    }
  }
  var imgs=base.querySelectorAll('img'), left=imgs.length;
  function one(){ left--; if(left<=0) init(); }
  for(var i=0;i<imgs.length;i++){
    (function(im){
      if(im.complete && im.naturalWidth){ one(); }
      else{
        im.addEventListener('load',one);
        im.addEventListener('error',one);
      }
    })(imgs[i]);
  }
  setTimeout(init,1500);
  if(!imgs.length) init();

  grid.addEventListener('click',function(e){
    var t=e.target;
    while(t && t!==grid && !(t.classList && t.classList.contains('cell'))) t=t.parentNode;
    if(t && t!==grid) openFs(parseInt(t.getAttribute('data-i'),10));
  });
  document.getElementById('gup').addEventListener('click',function(){ grid.scrollBy({top:-Math.round(grid.clientHeight*0.8), behavior:'smooth'}); });
  document.getElementById('gdn').addEventListener('click',function(){ grid.scrollBy({top:Math.round(grid.clientHeight*0.8), behavior:'smooth'}); });

  function H(){ return fscroll.clientHeight||400; }
  function mkSlide(k){
    var sl=document.createElement('div'); sl.className='fslide'; sl.setAttribute('data-k',k);
    var s=grid.querySelector('.cell[data-i="'+k+'"] img');
    if(s){ var im=document.createElement('img'); im.src=s.src; im.alt=''; sl.appendChild(im); }
    return sl;
  }
  function jumpTo(idx){
    fscroll.style.scrollSnapType='none';
    fscroll.scrollTop=idx*H();
    setTimeout(function(){ fscroll.style.scrollSnapType=''; },30);
  }
  function updPos(){ fPos.textContent=(cur+1)+' / '+N; }

  function openFs(i){
    if(i<0||i>=N) return;
    cur=i;
    fscroll.innerHTML='';
    fscroll.appendChild(mkSlide(N-1));
    for(var k=0;k<N;k++) fscroll.appendChild(mkSlide(k));
    fscroll.appendChild(mkSlide(0));
    fsEl.classList.add('on');
    requestAnimationFrame(function(){
      jumpTo(i+1); updPos();
    });
  }
  function closeFs(){ fsEl.classList.remove('on'); }
  function fsGo(d){ fscroll.scrollBy({ top:d*H(), behavior:'smooth' }); }

  fscroll.addEventListener('scroll',function(){
    var idx=Math.round(fscroll.scrollTop/H());
    var k=((idx-1)%N+N)%N;
    if(k!==cur){ cur=k; updPos(); }
    clearTimeout(fT);
    fT=setTimeout(function(){
      var i2=Math.round(fscroll.scrollTop/H());
      if(i2<=0){ jumpTo(N); }
      else if(i2>=N+1){ jumpTo(1); }
    },140);
  });

  document.getElementById('fBack').addEventListener('click',closeFs);
  document.getElementById('fUp').addEventListener('click',function(){ fsGo(-1); });
  document.getElementById('fDn').addEventListener('click',function(){ fsGo(1); });
  document.getElementById('fLink').addEventListener('click',function(){
    var u=LINKS[cur]; if(!u){ toast('Tidak ada gambar'); return; }
    copyText(u, '🔗 Link gambar disalin!');
  });
  document.getElementById('fDl').addEventListener('click',function(){
    var u=LINKS[cur]; if(!u){ toast('Tidak ada gambar'); return; }
    copyText(PFX+'pinsave '+u, '✅ Disalin! Tempel di chat lalu kirim');
  });

  function goSearch(q){
    q=(q||'').trim();
    if(!q){ toast('Isi kata kunci dulu'); return; }
    copyText(PFX+'pinz '+q, '✅ Disalin! Tempel di chat lalu kirim');
  }
  document.getElementById('go').addEventListener('click',function(){ goSearch(input.value); });
  input.addEventListener('keydown',function(e){ if(e.key==='Enter') goSearch(input.value); });
  ['anime aesthetic','wallpaper pc','anime food','kucing lucu'].forEach(function(t){
    var c=document.createElement('button'); c.className='chip'; c.textContent=t;
    c.addEventListener('click',function(){ goSearch(t); });
    document.getElementById('chips').appendChild(c);
  });
})();
</script>`

// items: [{ url, mime, b64 }]
function buildPinzHtml(query, items, prefix) {
  let a = '', b = ''
  items.forEach((e, i) => {
    const cell = '<div class="cell" data-i="' + i + '"><img src="data:' + e.mime + ';base64,' + e.b64 + '" alt=""></div>'
    if (i % 2 === 0) a += cell; else b += cell
  })
  return TPL
    .replace('__COL_A__', () => a)
    .replace('__COL_B__', () => b)
    .replace('__LINKS__', () => safeJson(items.map((e) => e.url)))
    .replace('__QDEF__', () => safeJson(String(query)))
    .replace('__PFX__', () => safeJson(String(prefix || '.')))
}

module.exports = { buildPinzHtml, safeJson }
