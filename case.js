// ============================================================
//  CASE — gaya switch-case klasik. Dipanggil kalau perintah
//  TIDAK ditemukan di folder plugins/.
//
//  Menu otomatis dibaca dari file ini:
//    // ===== CATEGORY: nama =====   -> kategori untuk case di bawahnya
//    case 'x': case 'alias': {  // owner   -> tag 🅞 (owner) / // group -> tag 🅖
//  Catatan: jangan taruh switch-case bersarang di dalam file ini
//  (parser menu membaca semua baris yang diawali "case '...':").
//  Gate owner/group tetap kamu tulis manual di dalam case (lihat contoh).
// ============================================================
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m0 from './lib/util.js'
const { runtime } = _m0

import crypto from 'crypto'
const MORSE = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--...', '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',' ':'/'}
function nums(t){const a=String(t).split(/[,\s]+/).filter(Boolean).map(Number);if(!a.length||a.some(x=>!Number.isFinite(x)))throw Error('Masukkan angka yang valid, pisahkan dengan koma/spasi.');return a}
function pair(t,fn){const a=nums(t);if(a.length!==2)throw Error('Masukkan tepat 2 angka, contoh: 5,3');return String(fn(a[0],a[1]))}
function triple(t,fn){const a=nums(t);if(a.length!==3)throw Error('Masukkan tepat 3 angka, contoh: 2,3,4');return String(fn(...a))}
function factorial(t){const n=Number(t);if(!Number.isInteger(n)||n<0||n>170)throw Error('Masukkan bilangan bulat 0-170.');let v=1;for(let i=2;i<=n;i++)v*=i;return String(v)}
function average(t){const a=nums(t);return String(a.reduce((x,y)=>x+y,0)/a.length)}
function median(t){const a=nums(t).sort((x,y)=>x-y),m=Math.floor(a.length/2);return String(a.length%2?a[m]:(a[m-1]+a[m])/2)}
function mode(t){const a=nums(t),c=new Map();a.forEach(x=>c.set(x,(c.get(x)||0)+1));const max=Math.max(...c.values());return [...c].filter(x=>x[1]===max).map(x=>x[0]).join(', ')}
function extreme(t,k){const a=nums(t);return String(Math[k](...a))}
function sum(t){return String(nums(t).reduce((a,b)=>a+b,0))}
function product(t){return String(nums(t).reduce((a,b)=>a*b,1))}
function fibonacci(t){const n=Number(t);if(!Number.isInteger(n)||n<1||n>50)throw Error('Masukkan jumlah suku 1-50.');const a=[];let x=0,y=1;for(let i=0;i<n;i++){a.push(x);[x,y]=[y,x+y]}return a.join(', ')}
function duration(t){let n=Number(t);if(!Number.isFinite(n)||n<0)throw Error('Masukkan durasi detik.');n=Math.floor(n);return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')}
function age(t){const d=new Date(t);if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(t)||isNaN(d))throw Error('Format tanggal lahir: YYYY-MM-DD');const n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;if(a<0)throw Error('Tanggal lahir tidak boleh di masa depan.');return `${a} tahun`}
function dayDiff(t){const a=t.trim().split(/\\s+/);if(a.length!==2)throw Error('Format: YYYY-MM-DD YYYY-MM-DD');const d=a.map(x=>new Date(x+'T00:00:00Z'));if(d.some(x=>isNaN(x)))throw Error('Tanggal tidak valid.');return `${Math.abs(Math.round((d[1]-d[0])/86400000))} hari`}
function calendarMini(){const d=new Date(),y=d.getFullYear(),m=d.getMonth();return new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(d)+'\\n'+Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>String(i+1).padStart(2,' ')).join(' ')}
function randomString(n){const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';return Array.from({length:n},()=>chars[Math.floor(Math.random()*chars.length)]).join('')}
function validUrl(t){try{const u=new URL(t);return ['http:','https:'].includes(u.protocol)?'URL valid':'Gunakan URL http/https'}catch{return 'Format URL tidak valid'}}
function rgbToHex(t){const a=nums(t);if(a.length!==3||a.some(x=>x<0||x>255||!Number.isInteger(x)))throw Error('Format: 255,100,20');return '#'+a.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
function hexToRgb(t){const h=t.replace(/^#/,'');if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(h))throw Error('Masukkan HEX, contoh #ff8800');const x=h.length===3?[...h].map(c=>c+c).join(''):h;return `rgb(${parseInt(x.slice(0,2),16)}, ${parseInt(x.slice(2,4),16)}, ${parseInt(x.slice(4,6),16)})`}
function percent(t){const a=nums(t);if(a.length!==2)throw Error('Format: nilai,total');return `${(a[0]/a[1]*100).toFixed(2)}%`}
function discount(t){const a=nums(t);if(a.length!==2)throw Error('Format: harga,persen');return `Rp ${(a[0]*(1-a[1]/100)).toLocaleString('id-ID')}`}
function tax(t){const a=nums(t);if(a.length!==2)throw Error('Format: harga,persen');return `Rp ${(a[0]*(1+a[1]/100)).toLocaleString('id-ID')}`}

const EXTRA_CASES = {
  "demorse": (t) => (t.trim().split(/\s+\/\s+|\s{2,}/).map(x=>Object.keys(MORSE).find(k=>MORSE[k]===x)||'').join('')),
  "htmlencode": (t) => (t.replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]))),
  "htmldecode": (t) => (t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'\"').replace(/&#39;/g,"'").replace(/&amp;/g,'&')),
  "slugteks": (t) => (t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')),
  "inisial": (t) => (t.trim().split(/\s+/).map(x=>x[0]?.toUpperCase()||'').join('')),
  "hitungbaris": (t) => (String(t.split(/\r?\n/).length)),
  "hitungvokal": (t) => (String((t.match(/[aiueo]/gi)||[]).length)),
  "hitungkonsonan": (t) => (String((t.match(/[b-df-hj-np-tv-z]/gi)||[]).length)),
  "hitungspasi": (t) => (String((t.match(/\s/g)||[]).length)),
  "hapusangka": (t) => (t.replace(/[0-9]/g,'')),
  "hapusemoji": (t) => (t.replace(/[\p{Extended_Pictographic}]/gu,'')),
  "hapusduplikat": (t) => ([...new Set(t.split(/\s+/))].join(' ')),
  "acakhuruf": (t) => (t.split('').sort(()=>Math.random()-.5).join('')),
  "balikkata": (t) => (t.trim().split(/\s+/).reverse().join(' ')),
  "potongteks": (t) => (t.slice(0,100)),
  "rapikanbaris": (t) => (t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join('\n')),
  "tambahnomor": (t) => (t.split(/\r?\n/).map((x,i)=>`${i+1}. ${x}`).join('\n')),
  "morsehelp": (t) => ('Kode Morse: A .- | B -... | C -.-. | D -.. | E . | S ... | O ---'),
  "acakangka": (t) => (String(Math.floor(Math.random()*100)+1)),
  "lemparkoin": (t) => (Math.random()<.5?'🪙 Angka':'🪙 Gambar'),
  "dadu": (t) => (String(Math.floor(Math.random()*6)+1)),
  "dadu2": (t) => (`${Math.floor(Math.random()*6)+1} + ${Math.floor(Math.random()*6)+1}`),
  "faktorial": (t) => (factorial(t)),
  "ganjilgenap": (t) => (Number(t)%2===0?'Genap':'Ganjil'),
  "positifnegatif": (t) => (Number(t)>0?'Positif':Number(t)<0?'Negatif':'Nol'),
  "pembulatan": (t) => (String(Math.round(Number(t)))),
  "pembulatanatas": (t) => (String(Math.ceil(Number(t)))),
  "pajak": (t) => (tax(t)),
  "ratarata": (t) => (average(t)),
  "median": (t) => (median(t)),
  "modus": (t) => (mode(t)),
  "terbesar": (t) => (extreme(t,'max')),
  "terkecil": (t) => (extreme(t,'min')),
  "jumlahangka": (t) => (sum(t)),
  "kaliangka": (t) => (product(t)),
  "konversibiner": (t) => (Number(t).toString(2)),
  "konversioktal": (t) => (Number(t).toString(8)),
  "konversiheksa": (t) => (Number(t).toString(16).toUpperCase()),
  "desimal": (t) => (String(parseInt(t,2))),
  "cekangka": (t) => (Number.isFinite(Number(t))?'Input angka valid':'Bukan angka valid'),
  "acakpassword": (t) => (randomString(12)),
  "acakkode": (t) => (String(Math.floor(100000+Math.random()*900000))),
  "waktusekarang": (t) => (new Date().toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})),
  "tanggalangka": (t) => (new Date().toLocaleDateString('id-ID')),
  "harisekarang": (t) => (new Date().toLocaleDateString('id-ID',{weekday:'long'})),
  "bulansekarang": (t) => (new Date().toLocaleDateString('id-ID',{month:'long'})),
  "tahunsekarang": (t) => (String(new Date().getFullYear())),
  "hitungumur": (t) => (age(t)),
  "hitungjarakhari": (t) => (dayDiff(t)),
  "kalendermini": (t) => (calendarMini()),
  "zonaindonesia": (t) => ('WIB UTC+7\nWITA UTC+8\nWIT UTC+9'),
  "formatjson": (t) => (JSON.stringify(JSON.parse(t),null,2)),
  "minifyjson": (t) => (JSON.stringify(JSON.parse(t))),
  "cekjson": (t) => ((JSON.parse(t), 'JSON valid')),
  "base64encode": (t) => (Buffer.from(t,'utf8').toString('base64')),
  "base64decode": (t) => (Buffer.from(t,'base64').toString('utf8')),
  "hexencode": (t) => (Buffer.from(t,'utf8').toString('hex')),
  "hexdecode": (t) => (Buffer.from(t,'hex').toString('utf8')),
  "binaryencode": (t) => ([...Buffer.from(t)].map(x=>x.toString(2).padStart(8,'0')).join(' ')),
  "binarydecode": (t) => (Buffer.from(t.trim().split(/\s+/).map(x=>parseInt(x,2))).toString('utf8')),
  "sha256": (t) => (require('crypto').createHash('sha256').update(t).digest('hex')),
  "sha1": (t) => (require('crypto').createHash('sha1').update(t).digest('hex')),
  "md5": (t) => (require('crypto').createHash('md5').update(t).digest('hex')),
  "cekemail": (t) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)?'Format email terlihat valid':'Format email tidak valid'),
  "cekurl": (t) => (validUrl(t)),
  "cekdomain": (t) => (/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(t)?'Format domain valid':'Format domain tidak valid'),
  "cekusername": (t) => (/^[a-zA-Z0-9_]{3,20}$/.test(t)?'Username valid (3-20 karakter)':'Username tidak valid'),
  "cekwarna": (t) => (/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(t)?'Kode HEX valid':'Kode HEX tidak valid'),
  "rgbhex": (t) => (rgbToHex(t)),
  "hextorgb": (t) => (hexToRgb(t)),
  "emojiacak": (t) => (['😀','✨','🔥','🌟','🍀','🎯','🚀','💡','🎉','🌈'][Math.floor(Math.random()*10)]),
  "quotes": (t) => (['Mulai dari langkah kecil.','Konsisten lebih penting daripada sempurna.','Belajar hari ini, berkembang esok.','Kesempatan datang kepada yang berusaha.'][Math.floor(Math.random()*4)]),
  "faktaacak": (t) => (['Lebah berkomunikasi melalui gerakan.','Jantung manusia berdetak sepanjang hidup.','Air dapat ditemukan dalam tiga wujud.','Cahaya Matahari membutuhkan sekitar 8 menit untuk mencapai Bumi.'][Math.floor(Math.random()*4)]),
  "tebakangka": (t) => (String(Math.floor(Math.random()*50)+1)),
  "generatornama": (t) => (['Nexa','Kure','Astra','Nova','Revo','Zentra'][Math.floor(Math.random()*6)]+'-'+['Core','Labs','Cloud','Studio','Dev','Hub'][Math.floor(Math.random()*6)]),
  "generatorwarna": (t) => ('#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0').toUpperCase()),
  "generatorpin": (t) => (String(Math.floor(1000+Math.random()*9000))),
  "generatorotp": (t) => (String(Math.floor(100000+Math.random()*900000))),
  "formatnomor": (t) => (t.replace(/\D/g,'')),
  "formatrupiah": (t) => (Number(t).toLocaleString('id-ID',{style:'currency',currency:'IDR'})),
  "formatangka": (t) => (Number(t).toLocaleString('id-ID')),
  "formatwaktu": (t) => (duration(t)),
  "detikkejam": (t) => ((Number(t)/3600).toFixed(2)+' jam'),
  "jamkedetik": (t) => (String(Number(t)*3600)),
  "menitkedetik": (t) => (String(Number(t)*60)),
  "harikedetik": (t) => (String(Number(t)*86400)),
  "cekpalindromangka": (t) => (String(t).replace(/\s/g,'')===String(t).replace(/\s/g,'').split('').reverse().join('')?'Palindrom':'Bukan palindrom'),
  "akar3": (t) => (String(Math.cbrt(Number(t)))),
  "luaslingkaran": (t) => ((Math.PI*Number(t)**2).toFixed(2)),
  "kelilinglingkaran": (t) => ((2*Math.PI*Number(t)).toFixed(2)),
  "luaspersegi": (t) => (String(Number(t)**2)),
  "kelilingpersegi": (t) => (String(Number(t)*4)),
  "luaspersegipanjang": (t) => (pair(t,(a,b)=>a*b)),
  "kelilingpersegipanjang": (t) => (pair(t,(a,b)=>2*(a+b))),
  "luassegitiga": (t) => (pair(t,(a,b)=>a*b/2)),
  "hipotenusa": (t) => (pair(t,(a,b)=>Math.hypot(a,b))),
  "luaspermukaanbola": (t) => ((4*Math.PI*Number(t)**2).toFixed(2)),
  "celciusreamur": (t) => ((Number(t)*4/5)+' °R'),
  "reamurcelcius": (t) => ((Number(t)*5/4)+' °C'),
  "celciusfahrenheit": (t) => ((Number(t)*9/5+32)+' °F')
}



// ===== BULK_TOOLS_500_START =====
const BULK_TOOL_META = {
  "txtbesar": { group: "text", op: "upper" },
  "txtkecil": { group: "text", op: "lower" },
  "txtjudul": { group: "text", op: "title" },
  "txtkalimat": { group: "text", op: "sentence" },
  "txtbalik": { group: "text", op: "reverse" },
  "txttanpaspasi": { group: "text", op: "nospaces" },
  "txthapusspasi": { group: "text", op: "trimspaces" },
  "txthapusbaris": { group: "text", op: "removeblank" },
  "txturutbaris": { group: "text", op: "sortlines" },
  "txtbalikbaris": { group: "text", op: "reverselines" },
  "txtunikbaris": { group: "text", op: "uniquelines" },
  "txthitungkata": { group: "text", op: "wordcount" },
  "txthitungkarakter": { group: "text", op: "charcount" },
  "txthitungbaris": { group: "text", op: "linecount" },
  "txthitungvokal": { group: "text", op: "vowels" },
  "txthitungkonsonan": { group: "text", op: "consonants" },
  "txthapusvokal": { group: "text", op: "novowels" },
  "txthapuskonsonan": { group: "text", op: "noconsonants" },
  "txthapusangka": { group: "text", op: "nodigits" },
  "txtangkakekata": { group: "text", op: "digitswords" },
  "txtkapitalawal": { group: "text", op: "capitalize" },
  "txtacakbaris": { group: "text", op: "shufflelines" },
  "txtpotong50": { group: "text", op: "slice50" },
  "txtpotong100": { group: "text", op: "slice100" },
  "txtpotong200": { group: "text", op: "slice200" },
  "txtpotong500": { group: "text", op: "slice500" },
  "txtduplikat2": { group: "text", op: "duplicate2" },
  "txtduplikat3": { group: "text", op: "duplicate3" },
  "txttambahnomor": { group: "text", op: "numberlines" },
  "txttambahbullet": { group: "text", op: "bulletlines" },
  "txttambahstrip": { group: "text", op: "dashlines" },
  "txthapusemoji": { group: "text", op: "noemoji" },
  "txthapusurl": { group: "text", op: "nourl" },
  "txthapusmention": { group: "text", op: "nomention" },
  "txthapushashtag": { group: "text", op: "nohashtag" },
  "txthitungspasi": { group: "text", op: "spaces" },
  "txthitungkataunik": { group: "text", op: "unique_words" },
  "txtinisial": { group: "text", op: "initials" },
  "txtslug": { group: "text", op: "slug" },
  "txtcamelcase": { group: "text", op: "camel" },
  "txtsnakecase": { group: "text", op: "snake" },
  "txtkebabcase": { group: "text", op: "kebab" },
  "txtpascalcase": { group: "text", op: "pascal" },
  "txtmorse": { group: "text", op: "morse" },
  "txtrot13": { group: "text", op: "rot13" },
  "txthtmlencode": { group: "text", op: "htmlencode" },
  "txthtmldecode": { group: "text", op: "htmldecode" },
  "txturlencode": { group: "text", op: "urlencode" },
  "txturldecode": { group: "text", op: "urldecode" },
  "txtrapikan": { group: "text", op: "clean" },
  "mathjumlah": { group: "math", op: "sum" },
  "mathkali": { group: "math", op: "product" },
  "mathrata": { group: "math", op: "average" },
  "mathmedian": { group: "math", op: "median" },
  "mathmodus": { group: "math", op: "mode" },
  "mathmaksimum": { group: "math", op: "max" },
  "mathminimum": { group: "math", op: "min" },
  "mathrentang": { group: "math", op: "range" },
  "mathganjilgenap": { group: "math", op: "parity" },
  "mathprima": { group: "math", op: "prime" },
  "mathfaktorial": { group: "math", op: "factorial" },
  "mathakar": { group: "math", op: "sqrt" },
  "mathakar3": { group: "math", op: "cuberoot" },
  "mathpangkat2": { group: "math", op: "square" },
  "mathpangkat3": { group: "math", op: "cube" },
  "mathpersen": { group: "math", op: "percent" },
  "mathdiskon": { group: "math", op: "discount" },
  "mathpajak": { group: "math", op: "tax" },
  "mathpembulatan": { group: "math", op: "round" },
  "mathpembulatanatas": { group: "math", op: "ceil" },
  "mathpembulatbawah": { group: "math", op: "floor" },
  "mathkelipatan": { group: "math", op: "multiple" },
  "mathfpb": { group: "math", op: "gcd" },
  "mathkpk": { group: "math", op: "lcm" },
  "mathbiner": { group: "math", op: "binary" },
  "mathoktal": { group: "math", op: "octal" },
  "mathheksa": { group: "math", op: "hex" },
  "mathdesimal": { group: "math", op: "decimal" },
  "mathromawi": { group: "math", op: "roman" },
  "mathterbilang": { group: "math", op: "words" },
  "mathluaspersegi": { group: "math", op: "squarearea" },
  "mathkelilingpersegi": { group: "math", op: "squareperimeter" },
  "mathluaslingkaran": { group: "math", op: "circlearea" },
  "mathkelilinglingkaran": { group: "math", op: "circleperimeter" },
  "mathluassegitiga": { group: "math", op: "trianglearea" },
  "mathluaspersegipanjang": { group: "math", op: "rectarea" },
  "mathkelilingpersegipanjang": { group: "math", op: "rectperimeter" },
  "mathhipotenusa": { group: "math", op: "hypotenuse" },
  "mathsuhu": { group: "math", op: "temperature" },
  "mathrataratageometri": { group: "math", op: "geomean" },
  "mathratarataharmonik": { group: "math", op: "harmonic" },
  "mathstandardeviasi": { group: "math", op: "stddev" },
  "mathvariansi": { group: "math", op: "variance" },
  "mathacakangka": { group: "math", op: "randomnumber" },
  "mathlemparkoin": { group: "math", op: "coin" },
  "mathdadu": { group: "math", op: "dice" },
  "mathdadu2": { group: "math", op: "dice2" },
  "mathkonversijamdetik": { group: "math", op: "hoursseconds" },
  "mathkonversimenitdetik": { group: "math", op: "minutesseconds" },
  "mathpangkat4": { group: "math", op: "power4" },
  "randpassword8": { group: "random", op: "password8" },
  "randpassword10": { group: "random", op: "password10" },
  "randpassword12": { group: "random", op: "password12" },
  "randpassword16": { group: "random", op: "password16" },
  "randpassword20": { group: "random", op: "password20" },
  "randpassword24": { group: "random", op: "password24" },
  "randpassword32": { group: "random", op: "password32" },
  "randpin4": { group: "random", op: "pin4" },
  "randpin6": { group: "random", op: "pin6" },
  "randpin8": { group: "random", op: "pin8" },
  "randotp4": { group: "random", op: "otp4" },
  "randotp6": { group: "random", op: "otp6" },
  "randotp8": { group: "random", op: "otp8" },
  "randangka1": { group: "random", op: "num1" },
  "randangka2": { group: "random", op: "num2" },
  "randangka3": { group: "random", op: "num3" },
  "randangka4": { group: "random", op: "num4" },
  "randangka5": { group: "random", op: "num5" },
  "randangka10": { group: "random", op: "num10" },
  "randangka100": { group: "random", op: "num100" },
  "randangka1000": { group: "random", op: "num1000" },
  "randdadu1": { group: "random", op: "dice" },
  "randdadu2": { group: "random", op: "dice2" },
  "randdadu3": { group: "random", op: "dice3" },
  "randdadu4": { group: "random", op: "dice4" },
  "randdadu5": { group: "random", op: "dice5" },
  "randdadu6": { group: "random", op: "dice6" },
  "randkoin": { group: "random", op: "coin" },
  "randpilihan": { group: "random", op: "choice" },
  "randnama": { group: "random", op: "name" },
  "randusername": { group: "random", op: "username" },
  "randemail": { group: "random", op: "email" },
  "randwarna": { group: "random", op: "color" },
  "randhexwarna": { group: "random", op: "hexcolor" },
  "randemoji": { group: "random", op: "emoji" },
  "randfakta": { group: "random", op: "fact" },
  "randquotes": { group: "random", op: "quote" },
  "randangkaunik": { group: "random", op: "unique" },
  "randkodekupon": { group: "random", op: "coupon" },
  "randkodepromo": { group: "random", op: "promo" },
  "randkodeundangan": { group: "random", op: "invite" },
  "randkodeproduk": { group: "random", op: "product" },
  "randnomorurut": { group: "random", op: "serial" },
  "randtanggal": { group: "random", op: "date" },
  "randwaktu": { group: "random", op: "time" },
  "randhuruf": { group: "random", op: "letters" },
  "randhurufbesar": { group: "random", op: "uppercase" },
  "randhurufkecil": { group: "random", op: "lowercase" },
  "randcampuran": { group: "random", op: "mixed" },
  "randkalimat": { group: "random", op: "sentence" },
  "randkodeacak01": { group: "random", op: "unique" },
  "randkodeacak02": { group: "random", op: "coupon" },
  "randkodeacak03": { group: "random", op: "promo" },
  "randkodeacak04": { group: "random", op: "invite" },
  "randkodeacak05": { group: "random", op: "product" },
  "randserialacak01": { group: "random", op: "serial" },
  "randserialacak02": { group: "random", op: "serial" },
  "randserialacak03": { group: "random", op: "serial" },
  "randnamaacak01": { group: "random", op: "name" },
  "randnamaacak02": { group: "random", op: "name" },
  "randusernameacak01": { group: "random", op: "username" },
  "randusernameacak02": { group: "random", op: "username" },
  "randemailacak01": { group: "random", op: "email" },
  "randemailacak02": { group: "random", op: "email" },
  "randwarnaacak01": { group: "random", op: "color" },
  "randwarnaacak02": { group: "random", op: "color" },
  "randemojiacak01": { group: "random", op: "emoji" },
  "randemojiacak02": { group: "random", op: "emoji" },
  "randfaktaacak01": { group: "random", op: "fact" },
  "randfaktaacak02": { group: "random", op: "fact" },
  "randquoteacak01": { group: "random", op: "quote" },
  "randquoteacak02": { group: "random", op: "quote" },
  "randpinacak01": { group: "random", op: "pin4" },
  "randpinacak02": { group: "random", op: "pin6" },
  "randpinacak03": { group: "random", op: "pin8" },
  "randotpacak01": { group: "random", op: "otp4" },
  "randotpacak02": { group: "random", op: "otp6" },
  "randotpacak03": { group: "random", op: "otp8" },
  "randangkaacak01": { group: "random", op: "num1" },
  "randangkaacak02": { group: "random", op: "num2" },
  "randangkaacak03": { group: "random", op: "num3" },
  "randangkaacak04": { group: "random", op: "num4" },
  "randangkaacak05": { group: "random", op: "num5" },
  "randangkaacak06": { group: "random", op: "num10" },
  "randangkaacak07": { group: "random", op: "num100" },
  "randangkaacak08": { group: "random", op: "num1000" },
  "randdaduacak01": { group: "random", op: "dice" },
  "randdaduacak02": { group: "random", op: "dice2" },
  "randdaduacak03": { group: "random", op: "dice3" },
  "randkoinacak01": { group: "random", op: "coin" },
  "randpasswordacak01": { group: "random", op: "password8" },
  "randpasswordacak02": { group: "random", op: "password10" },
  "randpasswordacak03": { group: "random", op: "password12" },
  "randpasswordacak04": { group: "random", op: "password16" },
  "randpasswordacak05": { group: "random", op: "password20" },
  "randpasswordacak06": { group: "random", op: "password24" },
  "randpasswordacak07": { group: "random", op: "password32" },
  "randhurufacak01": { group: "random", op: "letters" },
  "randhurufacak02": { group: "random", op: "uppercase" },
  "randhurufacak03": { group: "random", op: "lowercase" },
  "datesekarang": { group: "date", op: "now" },
  "datetanggal": { group: "date", op: "today" },
  "datejam": { group: "date", op: "clock" },
  "datehari": { group: "date", op: "weekday" },
  "datebulan": { group: "date", op: "month" },
  "datetahun": { group: "date", op: "year" },
  "dateminggu": { group: "date", op: "week" },
  "datekalender": { group: "date", op: "calendar" },
  "datetimestamp": { group: "date", op: "timestamp" },
  "datetimestampms": { group: "date", op: "timestampms" },
  "datedetikjam": { group: "date", op: "secondsclock" },
  "datehitungumur": { group: "date", op: "age" },
  "dateselisihhari": { group: "date", op: "datediff" },
  "datetambahhari": { group: "date", op: "adddays" },
  "datekuranghari": { group: "date", op: "subdays" },
  "datetambahminggu": { group: "date", op: "addweeks" },
  "datetambahbulan": { group: "date", op: "addmonths" },
  "datetambahtahun": { group: "date", op: "addyears" },
  "dateformatiso": { group: "date", op: "iso" },
  "dateformatlokal": { group: "date", op: "locale" },
  "dateformatutc": { group: "date", op: "utc" },
  "dateformatwaktu12": { group: "date", op: "time12" },
  "dateformatwaktu24": { group: "date", op: "time24" },
  "datezonawib": { group: "date", op: "wib" },
  "datezonawita": { group: "date", op: "wita" },
  "datezonawit": { group: "date", op: "wit" },
  "dateawalbulan": { group: "date", op: "monthstart" },
  "dateakhirbulan": { group: "date", op: "monthend" },
  "dateawaltahun": { group: "date", op: "yearstart" },
  "dateakhirtahun": { group: "date", op: "yearend" },
  "dateharidalamtahun": { group: "date", op: "dayofyear" },
  "dateminggudalamtahun": { group: "date", op: "weekofyear" },
  "datetahunkabisat": { group: "date", op: "leapyear" },
  "datecekweekend": { group: "date", op: "weekend" },
  "datecekweekday": { group: "date", op: "workday" },
  "datehitungjam": { group: "date", op: "hours" },
  "datehitungmenit": { group: "date", op: "minutes" },
  "datehitungdetik": { group: "date", op: "seconds" },
  "datekonversidetik": { group: "date", op: "duration" },
  "datekonversimenit": { group: "date", op: "minutesduration" },
  "datekonversijam": { group: "date", op: "hoursduration" },
  "datetanggalbesok": { group: "date", op: "tomorrow" },
  "datetanggalkemarin": { group: "date", op: "yesterday" },
  "dateawalpekan": { group: "date", op: "weekstart" },
  "dateakhirpekan": { group: "date", op: "weekenddate" },
  "datenamabulan": { group: "date", op: "monthname" },
  "datenamahari": { group: "date", op: "dayname" },
  "datetanggalangka": { group: "date", op: "numericdate" },
  "datewaktumundur": { group: "date", op: "countdown" },
  "datelusa": { group: "date", op: "dayafter" },
  "encbase64": { group: "encode", op: "b64" },
  "encbase64decode": { group: "encode", op: "b64decode" },
  "enchex": { group: "encode", op: "hex" },
  "enchexdecode": { group: "encode", op: "hexdecode" },
  "encbinary": { group: "encode", op: "binary" },
  "encbinarydecode": { group: "encode", op: "binarydecode" },
  "encurl": { group: "encode", op: "url" },
  "encurldecode": { group: "encode", op: "urldecode" },
  "enchtml": { group: "encode", op: "html" },
  "enchtmldecode": { group: "encode", op: "htmldecode" },
  "encrot13": { group: "encode", op: "rot13" },
  "encmorse": { group: "encode", op: "morse" },
  "encmorsedecode": { group: "encode", op: "morsedecode" },
  "encsha1": { group: "encode", op: "sha1" },
  "encsha256": { group: "encode", op: "sha256" },
  "encsha512": { group: "encode", op: "sha512" },
  "encmd5": { group: "encode", op: "md5" },
  "encsha3": { group: "encode", op: "sha3" },
  "encutf8bytes": { group: "encode", op: "utf8" },
  "encascii": { group: "encode", op: "ascii" },
  "encunicode": { group: "encode", op: "unicode" },
  "encjsonencode": { group: "encode", op: "jsonencode" },
  "encjsondecode": { group: "encode", op: "jsondecode" },
  "encjwtdecode": { group: "encode", op: "jwtdecode" },
  "encurlparse": { group: "encode", op: "urlparse" },
  "encurlbuild": { group: "encode", op: "urlbuild" },
  "encbase32": { group: "encode", op: "base32" },
  "encbase32decode": { group: "encode", op: "base32decode" },
  "encoctal": { group: "encode", op: "octal" },
  "encoctaldecode": { group: "encode", op: "octaldecode" },
  "encdecimal": { group: "encode", op: "decimal" },
  "encdecimaldecode": { group: "encode", op: "decimaldecode" },
  "encrot5": { group: "encode", op: "rot5" },
  "encrot18": { group: "encode", op: "rot18" },
  "encrot47": { group: "encode", op: "rot47" },
  "encatbash": { group: "encode", op: "atbash" },
  "encvigenere": { group: "encode", op: "vigenere" },
  "encchecksum": { group: "encode", op: "checksum" },
  "enccrc32": { group: "encode", op: "crc32" },
  "enchashtext": { group: "encode", op: "sha256" },
  "enchashfileinfo": { group: "encode", op: "fileinfo" },
  "encescapejson": { group: "encode", op: "escapejson" },
  "encunescapejson": { group: "encode", op: "unescapejson" },
  "encqueryencode": { group: "encode", op: "url" },
  "encquerydecode": { group: "encode", op: "urldecode" },
  "encpunycode": { group: "encode", op: "punycode" },
  "encutf16": { group: "encode", op: "utf16" },
  "encutf16decode": { group: "encode", op: "utf16decode" },
  "encurlcomponent": { group: "encode", op: "url" },
  "encurlcomponentdecode": { group: "encode", op: "urldecode" },
  "validemail": { group: "validate", op: "email" },
  "validurl": { group: "validate", op: "url" },
  "validdomain": { group: "validate", op: "domain" },
  "validipv4": { group: "validate", op: "ipv4" },
  "validipv6": { group: "validate", op: "ipv6" },
  "validnomorhp": { group: "validate", op: "phone" },
  "validusername": { group: "validate", op: "username" },
  "validpassword": { group: "validate", op: "passwordcheck" },
  "validkodepos": { group: "validate", op: "postal" },
  "validnikformat": { group: "validate", op: "nik" },
  "validnpwpformat": { group: "validate", op: "npwp" },
  "validwarnahex": { group: "validate", op: "hexcolor" },
  "validjson": { group: "validate", op: "json" },
  "validangka": { group: "validate", op: "number" },
  "validbilanganbulat": { group: "validate", op: "integer" },
  "validbilanganprima": { group: "validate", op: "prime" },
  "validtanggal": { group: "validate", op: "date" },
  "validjam": { group: "validate", op: "time" },
  "validkartu": { group: "validate", op: "luhn" },
  "validmacaddress": { group: "validate", op: "mac" },
  "validuuid": { group: "validate", op: "uuid" },
  "validslug": { group: "validate", op: "slug" },
  "validyoutubeurl": { group: "validate", op: "youtube" },
  "validinstagramurl": { group: "validate", op: "instagram" },
  "validtelegramusername": { group: "validate", op: "telegram" },
  "validwhatsappnomor": { group: "validate", op: "phone" },
  "validhuruf": { group: "validate", op: "letters" },
  "validalfanumerik": { group: "validate", op: "alnum" },
  "validascii": { group: "validate", op: "ascii" },
  "validunicode": { group: "validate", op: "unicode" },
  "validhex": { group: "validate", op: "hex" },
  "validbase64": { group: "validate", op: "base64" },
  "validbase64url": { group: "validate", op: "base64url" },
  "validport": { group: "validate", op: "port" },
  "validsubnet": { group: "validate", op: "subnet" },
  "validwarnargb": { group: "validate", op: "rgb" },
  "validwarnahsl": { group: "validate", op: "hsl" },
  "validkoordinat": { group: "validate", op: "coords" },
  "validlatitude": { group: "validate", op: "latitude" },
  "validlongitude": { group: "validate", op: "longitude" },
  "validmatauang": { group: "validate", op: "currency" },
  "validsimbol": { group: "validate", op: "symbol" },
  "validkodenegara": { group: "validate", op: "country" },
  "validnomorurut": { group: "validate", op: "serial" },
  "validformatwaktu": { group: "validate", op: "time" },
  "validformatiso": { group: "validate", op: "iso" },
  "validfileext": { group: "validate", op: "extension" },
  "validmime": { group: "validate", op: "mime" },
  "validnamafile": { group: "validate", op: "filename" },
  "validtekskosong": { group: "validate", op: "empty" },
  "coloracak": { group: "color", op: "random" },
  "colorhex": { group: "color", op: "hex" },
  "colorrgb": { group: "color", op: "rgb" },
  "colorhsl": { group: "color", op: "hsl" },
  "colorhsv": { group: "color", op: "hsv" },
  "colorcmyk": { group: "color", op: "cmyk" },
  "colorhextorgb": { group: "color", op: "hextorgb" },
  "colorrgbtohex": { group: "color", op: "rgbtohex" },
  "colorhextohsl": { group: "color", op: "hextohsl" },
  "colorhsltohex": { group: "color", op: "hsltohex" },
  "colorrgbtohsl": { group: "color", op: "rgbtohsl" },
  "colorhsltorgb": { group: "color", op: "hsltorgb" },
  "colorgelapkan": { group: "color", op: "darken" },
  "colorterangkan": { group: "color", op: "lighten" },
  "colorkomplemen": { group: "color", op: "complement" },
  "colorinvers": { group: "color", op: "invert" },
  "colorgrayscale": { group: "color", op: "gray" },
  "colorpalet": { group: "color", op: "palette" },
  "colorpaletpastel": { group: "color", op: "pastel" },
  "colorpaletneon": { group: "color", op: "neon" },
  "colorpaletmonokrom": { group: "color", op: "mono" },
  "colorpaletanalog": { group: "color", op: "analog" },
  "colorpalettriadik": { group: "color", op: "triad" },
  "colorpaletkomplemen": { group: "color", op: "compalette" },
  "colorkontras": { group: "color", op: "contrast" },
  "colorcekreadability": { group: "color", op: "readability" },
  "colorgradient": { group: "color", op: "gradient" },
  "colorgradient3": { group: "color", op: "gradient3" },
  "colorgradient5": { group: "color", op: "gradient5" },
  "colorwarnaacak1": { group: "color", op: "random" },
  "colorwarnaacak2": { group: "color", op: "random" },
  "colorwarnaacak3": { group: "color", op: "random" },
  "colorwarnaacak4": { group: "color", op: "random" },
  "colorwarnaacak5": { group: "color", op: "random" },
  "colorwarnaacak6": { group: "color", op: "random" },
  "colorwarnaacak7": { group: "color", op: "random" },
  "colorwarnaacak8": { group: "color", op: "random" },
  "colorwarnaacak9": { group: "color", op: "random" },
  "colorwarnaacak10": { group: "color", op: "random" },
  "colorrgbacak": { group: "color", op: "randomrgb" },
  "colorhslacak": { group: "color", op: "randomhsl" },
  "colorhexacak": { group: "color", op: "hex" },
  "colorwarnahtml": { group: "color", op: "htmlcolor" },
  "colorwarnacss": { group: "color", op: "csscolor" },
  "colorwarnaaman": { group: "color", op: "safe" },
  "colorwarnahangat": { group: "color", op: "warm" },
  "colorwarnadingin": { group: "color", op: "cool" },
  "colorwarnaearth": { group: "color", op: "earth" },
  "colorwarnapastel": { group: "color", op: "pastel" },
  "colorwarnamonokrom": { group: "color", op: "mono" },
  "fmtjsonpretty": { group: "format", op: "jsonpretty" },
  "fmtjsonminify": { group: "format", op: "jsonminify" },
  "fmtjsonvalid": { group: "format", op: "jsonvalid" },
  "fmtjsonsort": { group: "format", op: "jsonsort" },
  "fmtjsonkeys": { group: "format", op: "jsonkeys" },
  "fmtjsonvalues": { group: "format", op: "jsonvalues" },
  "fmtjsonflatten": { group: "format", op: "jsonflatten" },
  "fmtjsonescape": { group: "format", op: "jsonescape" },
  "fmtjsonunescape": { group: "format", op: "jsonunescape" },
  "fmtcsvrapi": { group: "format", op: "csv" },
  "fmtcsvjson": { group: "format", op: "csvjson" },
  "fmtjsoncsv": { group: "format", op: "jsoncsv" },
  "fmtlisturut": { group: "format", op: "sortlines" },
  "fmtlistunik": { group: "format", op: "uniquelines" },
  "fmtlistbalik": { group: "format", op: "reverselines" },
  "fmtlistnomor": { group: "format", op: "numberlines" },
  "fmtlistbullet": { group: "format", op: "bulletlines" },
  "fmtliststrip": { group: "format", op: "dashlines" },
  "fmtlistacak": { group: "format", op: "shufflelines" },
  "fmtlistjumlah": { group: "format", op: "linecount" },
  "fmtlistfilter": { group: "format", op: "filterlines" },
  "fmtlistgabung": { group: "format", op: "joinlines" },
  "fmtlistpecah": { group: "format", op: "splitlines" },
  "fmtlisttrim": { group: "format", op: "trimlines" },
  "fmtlistalfabet": { group: "format", op: "sortlines" },
  "fmtformatrupiah": { group: "format", op: "rupiah" },
  "fmtformatangka": { group: "format", op: "numberformat" },
  "fmtformatpersen": { group: "format", op: "percentformat" },
  "fmtformatnomor": { group: "format", op: "phoneformat" },
  "fmtformatnama": { group: "format", op: "title" },
  "fmtformatjudul": { group: "format", op: "title" },
  "fmtformatkalimat": { group: "format", op: "sentence" },
  "fmtformatkode": { group: "format", op: "code" },
  "fmtformathtml": { group: "format", op: "html" },
  "fmtformatmarkdown": { group: "format", op: "markdown" },
  "fmtformatxml": { group: "format", op: "xml" },
  "fmtformatyaml": { group: "format", op: "yaml" },
  "fmtformatsql": { group: "format", op: "sql" },
  "fmtformatcss": { group: "format", op: "css" },
  "fmtformaturl": { group: "format", op: "url" },
  "fmtformatemail": { group: "format", op: "email" },
  "fmtformatwaktu": { group: "format", op: "time" },
  "fmtformattanggal": { group: "format", op: "date" },
  "fmtformatukuran": { group: "format", op: "bytes" },
  "fmtformatdurasi": { group: "format", op: "duration" },
  "fmtformatbinary": { group: "format", op: "binary" },
  "fmtformathex": { group: "format", op: "hex" },
  "fmtformatteks": { group: "format", op: "clean" },
  "fmtformatparagraf": { group: "format", op: "paragraph" },
  "fmtformatindent": { group: "format", op: "indent" },
  "convkmhm": { group: "convert", op: "kmhm" },
  "convhmkm": { group: "convert", op: "hmkm" },
  "convkmmi": { group: "convert", op: "kmmi" },
  "convmikm": { group: "convert", op: "mikm" },
  "convmeterkm": { group: "convert", op: "meterkm" },
  "convkmmeter": { group: "convert", op: "kmmeter" },
  "convcmeter": { group: "convert", op: "cmeter" },
  "convmetercm": { group: "convert", op: "metercm" },
  "convmmcm": { group: "convert", op: "mmcm" },
  "convcmmm": { group: "convert", op: "cmmm" },
  "convkggram": { group: "convert", op: "kggram" },
  "convgramkg": { group: "convert", op: "gramkg" },
  "convgrammg": { group: "convert", op: "grammg" },
  "convmggram": { group: "convert", op: "mggram" },
  "convtonkg": { group: "convert", op: "tonkg" },
  "convkgton": { group: "convert", op: "kgton" },
  "convliterml": { group: "convert", op: "literml" },
  "convmlliter": { group: "convert", op: "mlliter" },
  "convlitergalon": { group: "convert", op: "litergalon" },
  "convgalonliter": { group: "convert", op: "galonliter" },
  "convcelciusfahrenheit": { group: "convert", op: "cf" },
  "convfahrenheitcelcius": { group: "convert", op: "fc" },
  "convcelciuskelvin": { group: "convert", op: "ck" },
  "convkelvincelcius": { group: "convert", op: "kc" },
  "convcelciusreamur": { group: "convert", op: "cr" },
  "convreamurcelcius": { group: "convert", op: "rc" },
  "convjammenit": { group: "convert", op: "hm" },
  "convmenitjam": { group: "convert", op: "mh" },
  "convmenitdetik": { group: "convert", op: "ms" },
  "convdetikmenit": { group: "convert", op: "sm" },
  "convjamdetik": { group: "convert", op: "hs" },
  "convdetikjam": { group: "convert", op: "sh" },
  "convharijam": { group: "convert", op: "dh" },
  "convjamhari": { group: "convert", op: "hd" },
  "convbytekb": { group: "convert", op: "bytekb" },
  "convkbbyte": { group: "convert", op: "kbbyte" },
  "convkbmb": { group: "convert", op: "kbmb" },
  "convmbkb": { group: "convert", op: "mbkb" },
  "convmbgb": { group: "convert", op: "mbgb" },
  "convgbmb": { group: "convert", op: "gbmb" },
  "convgbtb": { group: "convert", op: "gbtb" },
  "convtbgb": { group: "convert", op: "tbgb" },
  "convmilkm": { group: "convert", op: "milekm" },
  "convkmmil": { group: "convert", op: "kmmile" },
  "convincicm": { group: "convert", op: "incm" },
  "convcminci": { group: "convert", op: "cmin" },
  "convfeetmeter": { group: "convert", op: "ftm" },
  "convmeterfeet": { group: "convert", op: "mft" },
  "convyardmeter": { group: "convert", op: "ydm" },
  "convmeteryard": { group: "convert", op: "myd" },
  "txtpotong600": { group: "extra", op: "slice:600" },
  "txtpotong700": { group: "extra", op: "slice:700" },
  "txtpotong800": { group: "extra", op: "slice:800" },
  "txtpotong900": { group: "extra", op: "slice:900" },
  "txtpotong1000": { group: "extra", op: "slice:1000" },
  "txtpotong1100": { group: "extra", op: "slice:1100" },
  "txtpotong1200": { group: "extra", op: "slice:1200" },
  "txtpotong1300": { group: "extra", op: "slice:1300" },
  "txtpotong1400": { group: "extra", op: "slice:1400" },
  "txtpotong1500": { group: "extra", op: "slice:1500" },
  "txtpotong1600": { group: "extra", op: "slice:1600" },
  "txtpotong1700": { group: "extra", op: "slice:1700" },
  "txtpotong1800": { group: "extra", op: "slice:1800" },
  "txtpotong1900": { group: "extra", op: "slice:1900" },
  "txtpotong2000": { group: "extra", op: "slice:2000" },
  "txtpotong2100": { group: "extra", op: "slice:2100" },
  "txtpotong2200": { group: "extra", op: "slice:2200" },
  "txtpotong2300": { group: "extra", op: "slice:2300" },
  "txtpotong2400": { group: "extra", op: "slice:2400" },
  "txtpotong2500": { group: "extra", op: "slice:2500" },
  "txtpotong2600": { group: "extra", op: "slice:2600" },
  "txtpotong2700": { group: "extra", op: "slice:2700" },
  "txtpotong2800": { group: "extra", op: "slice:2800" },
  "txtpotong2900": { group: "extra", op: "slice:2900" },
  "txtpotong3000": { group: "extra", op: "slice:3000" },
  "txtpotong3100": { group: "extra", op: "slice:3100" },
  "txtpotong3200": { group: "extra", op: "slice:3200" },
  "txtpotong3300": { group: "extra", op: "slice:3300" },
  "txtpotong3400": { group: "extra", op: "slice:3400" },
  "txtpotong3500": { group: "extra", op: "slice:3500" },
  "txtpotong3600": { group: "extra", op: "slice:3600" },
  "txtpotong3700": { group: "extra", op: "slice:3700" },
  "txtpotong3800": { group: "extra", op: "slice:3800" },
  "txtpotong3900": { group: "extra", op: "slice:3900" },
  "txtpotong4000": { group: "extra", op: "slice:4000" },
  "txtpotong4100": { group: "extra", op: "slice:4100" },
  "txtpotong4200": { group: "extra", op: "slice:4200" },
  "txtpotong4300": { group: "extra", op: "slice:4300" },
  "txtpotong4400": { group: "extra", op: "slice:4400" },
  "txtpotong4500": { group: "extra", op: "slice:4500" },
  "txtpotong4600": { group: "extra", op: "slice:4600" },
  "txtpotong4700": { group: "extra", op: "slice:4700" },
  "txtpotong4800": { group: "extra", op: "slice:4800" },
  "txtpotong4900": { group: "extra", op: "slice:4900" },
  "txtpotong5000": { group: "extra", op: "slice:5000" },
  "txtulang2": { group: "extra", op: "repeat:2" },
  "txtulang3": { group: "extra", op: "repeat:3" },
  "txtulang4": { group: "extra", op: "repeat:4" },
  "txtulang5": { group: "extra", op: "repeat:5" },
  "txtulang6": { group: "extra", op: "repeat:6" },
  "txtulang7": { group: "extra", op: "repeat:7" },
  "txtulang8": { group: "extra", op: "repeat:8" },
  "txtulang9": { group: "extra", op: "repeat:9" },
  "txtulang10": { group: "extra", op: "repeat:10" },
  "txtulang11": { group: "extra", op: "repeat:11" },
  "txtulang12": { group: "extra", op: "repeat:12" },
  "txtulang13": { group: "extra", op: "repeat:13" },
  "txtulang14": { group: "extra", op: "repeat:14" },
  "txtulang15": { group: "extra", op: "repeat:15" },
  "txtulang16": { group: "extra", op: "repeat:16" },
  "txtulang17": { group: "extra", op: "repeat:17" },
  "txtulang18": { group: "extra", op: "repeat:18" },
  "txtulang19": { group: "extra", op: "repeat:19" },
  "txtulang20": { group: "extra", op: "repeat:20" },
  "txtulang21": { group: "extra", op: "repeat:21" },
  "txtulang22": { group: "extra", op: "repeat:22" },
  "txtulang23": { group: "extra", op: "repeat:23" },
  "txtulang24": { group: "extra", op: "repeat:24" },
  "txtulang25": { group: "extra", op: "repeat:25" },
  "txtulang26": { group: "extra", op: "repeat:26" },
  "txtulang27": { group: "extra", op: "repeat:27" },
  "txtulang28": { group: "extra", op: "repeat:28" },
  "txtulang29": { group: "extra", op: "repeat:29" },
  "txtulang30": { group: "extra", op: "repeat:30" },
  "randpassword6": { group: "extra", op: "password:6" },
  "randpassword7": { group: "extra", op: "password:7" },
  "randpassword9": { group: "extra", op: "password:9" },
  "randpassword11": { group: "extra", op: "password:11" },
  "randpassword13": { group: "extra", op: "password:13" },
  "randpassword14": { group: "extra", op: "password:14" },
  "randpassword15": { group: "extra", op: "password:15" },
  "randpassword17": { group: "extra", op: "password:17" },
  "randpassword18": { group: "extra", op: "password:18" },
  "randpassword19": { group: "extra", op: "password:19" },
  "randpassword21": { group: "extra", op: "password:21" },
  "randpassword22": { group: "extra", op: "password:22" },
  "randpassword23": { group: "extra", op: "password:23" },
  "randpassword25": { group: "extra", op: "password:25" },
  "randpassword26": { group: "extra", op: "password:26" },
  "randpassword27": { group: "extra", op: "password:27" },
  "randpassword28": { group: "extra", op: "password:28" },
  "randpassword29": { group: "extra", op: "password:29" },
  "randpassword30": { group: "extra", op: "password:30" },
  "randpassword31": { group: "extra", op: "password:31" },
  "randpassword33": { group: "extra", op: "password:33" },
  "randpassword34": { group: "extra", op: "password:34" },
  "randpassword35": { group: "extra", op: "password:35" },
  "randpassword36": { group: "extra", op: "password:36" },
  "randpassword37": { group: "extra", op: "password:37" },
  "randpassword38": { group: "extra", op: "password:38" },
  "randpassword39": { group: "extra", op: "password:39" },
  "randpassword40": { group: "extra", op: "password:40" },
  "randpassword41": { group: "extra", op: "password:41" },
  "randpassword42": { group: "extra", op: "password:42" },
  "randpassword43": { group: "extra", op: "password:43" },
  "randpassword44": { group: "extra", op: "password:44" },
  "randpassword45": { group: "extra", op: "password:45" },
  "randpassword46": { group: "extra", op: "password:46" },
  "randpassword47": { group: "extra", op: "password:47" },
  "randpassword48": { group: "extra", op: "password:48" },
  "randpassword49": { group: "extra", op: "password:49" },
  "randpassword50": { group: "extra", op: "password:50" },
  "randpassword51": { group: "extra", op: "password:51" },
  "randpassword52": { group: "extra", op: "password:52" },
  "randpassword53": { group: "extra", op: "password:53" },
  "randpassword54": { group: "extra", op: "password:54" },
  "randpassword55": { group: "extra", op: "password:55" },
  "randpassword56": { group: "extra", op: "password:56" },
  "randpassword57": { group: "extra", op: "password:57" },
  "randpassword58": { group: "extra", op: "password:58" },
  "randpassword59": { group: "extra", op: "password:59" },
  "randpassword60": { group: "extra", op: "password:60" },
  "randpassword61": { group: "extra", op: "password:61" },
  "randpassword62": { group: "extra", op: "password:62" },
  "randpassword63": { group: "extra", op: "password:63" },
  "randpassword64": { group: "extra", op: "password:64" },
  "randangka20": { group: "extra", op: "randmax:20" },
  "randangka30": { group: "extra", op: "randmax:30" },
  "randangka40": { group: "extra", op: "randmax:40" },
  "randangka50": { group: "extra", op: "randmax:50" },
  "randangka60": { group: "extra", op: "randmax:60" },
  "randangka70": { group: "extra", op: "randmax:70" },
  "randangka80": { group: "extra", op: "randmax:80" },
  "randangka90": { group: "extra", op: "randmax:90" },
  "randangka110": { group: "extra", op: "randmax:110" },
  "randangka120": { group: "extra", op: "randmax:120" },
  "randangka130": { group: "extra", op: "randmax:130" },
  "randangka140": { group: "extra", op: "randmax:140" },
  "randangka150": { group: "extra", op: "randmax:150" },
  "randangka160": { group: "extra", op: "randmax:160" },
  "randangka170": { group: "extra", op: "randmax:170" },
  "randangka180": { group: "extra", op: "randmax:180" },
  "randangka190": { group: "extra", op: "randmax:190" },
  "randangka200": { group: "extra", op: "randmax:200" },
  "randangka210": { group: "extra", op: "randmax:210" },
  "randangka220": { group: "extra", op: "randmax:220" },
  "randangka230": { group: "extra", op: "randmax:230" },
  "randangka240": { group: "extra", op: "randmax:240" },
  "randangka250": { group: "extra", op: "randmax:250" },
  "randangka260": { group: "extra", op: "randmax:260" },
  "randangka270": { group: "extra", op: "randmax:270" },
  "randangka280": { group: "extra", op: "randmax:280" },
  "randangka290": { group: "extra", op: "randmax:290" },
  "randangka300": { group: "extra", op: "randmax:300" },
  "randangka310": { group: "extra", op: "randmax:310" },
  "randangka320": { group: "extra", op: "randmax:320" },
  "randangka330": { group: "extra", op: "randmax:330" },
  "randangka340": { group: "extra", op: "randmax:340" },
  "randangka350": { group: "extra", op: "randmax:350" },
  "randangka360": { group: "extra", op: "randmax:360" },
  "randangka370": { group: "extra", op: "randmax:370" },
  "randangka380": { group: "extra", op: "randmax:380" },
  "randangka390": { group: "extra", op: "randmax:390" },
  "randangka400": { group: "extra", op: "randmax:400" },
  "randangka410": { group: "extra", op: "randmax:410" },
  "randangka420": { group: "extra", op: "randmax:420" },
  "randangka430": { group: "extra", op: "randmax:430" },
  "randangka440": { group: "extra", op: "randmax:440" },
  "randangka450": { group: "extra", op: "randmax:450" },
  "randangka460": { group: "extra", op: "randmax:460" },
  "randangka470": { group: "extra", op: "randmax:470" },
  "randangka480": { group: "extra", op: "randmax:480" },
  "randangka490": { group: "extra", op: "randmax:490" },
  "randangka500": { group: "extra", op: "randmax:500" },
  "mathpangkat5": { group: "extra", op: "power:5" },
  "mathpangkat6": { group: "extra", op: "power:6" },
  "mathpangkat7": { group: "extra", op: "power:7" },
  "mathpangkat8": { group: "extra", op: "power:8" },
  "mathpangkat9": { group: "extra", op: "power:9" },
  "mathpangkat10": { group: "extra", op: "power:10" },
  "mathpangkat11": { group: "extra", op: "power:11" },
  "mathpangkat12": { group: "extra", op: "power:12" },
  "mathpangkat13": { group: "extra", op: "power:13" },
  "mathpangkat14": { group: "extra", op: "power:14" },
  "mathpangkat15": { group: "extra", op: "power:15" },
  "mathpangkat16": { group: "extra", op: "power:16" },
  "mathpangkat17": { group: "extra", op: "power:17" },
  "mathpangkat18": { group: "extra", op: "power:18" },
  "mathpangkat19": { group: "extra", op: "power:19" },
  "mathpangkat20": { group: "extra", op: "power:20" },
  "mathpangkat21": { group: "extra", op: "power:21" },
  "mathpangkat22": { group: "extra", op: "power:22" },
  "mathpangkat23": { group: "extra", op: "power:23" },
  "mathpangkat24": { group: "extra", op: "power:24" },
  "mathpangkat25": { group: "extra", op: "power:25" },
  "mathpangkat26": { group: "extra", op: "power:26" },
  "mathpangkat27": { group: "extra", op: "power:27" },
  "mathpangkat28": { group: "extra", op: "power:28" },
  "mathpangkat29": { group: "extra", op: "power:29" },
  "mathpangkat30": { group: "extra", op: "power:30" },
  "dateplus1": { group: "extra", op: "dateplus:1" },
  "dateminus1": { group: "extra", op: "dateminus:1" },
  "dateplus2": { group: "extra", op: "dateplus:2" },
  "dateminus2": { group: "extra", op: "dateminus:2" },
  "dateplus3": { group: "extra", op: "dateplus:3" },
  "dateminus3": { group: "extra", op: "dateminus:3" },
  "dateplus4": { group: "extra", op: "dateplus:4" },
  "dateminus4": { group: "extra", op: "dateminus:4" },
  "dateplus5": { group: "extra", op: "dateplus:5" },
  "dateminus5": { group: "extra", op: "dateminus:5" },
  "dateplus6": { group: "extra", op: "dateplus:6" },
  "dateminus6": { group: "extra", op: "dateminus:6" },
  "dateplus7": { group: "extra", op: "dateplus:7" },
  "dateminus7": { group: "extra", op: "dateminus:7" },
  "dateplus8": { group: "extra", op: "dateplus:8" },
  "dateminus8": { group: "extra", op: "dateminus:8" },
  "dateplus9": { group: "extra", op: "dateplus:9" },
  "dateminus9": { group: "extra", op: "dateminus:9" },
  "dateplus10": { group: "extra", op: "dateplus:10" },
  "dateminus10": { group: "extra", op: "dateminus:10" },
  "dateplus11": { group: "extra", op: "dateplus:11" },
  "dateminus11": { group: "extra", op: "dateminus:11" },
  "dateplus12": { group: "extra", op: "dateplus:12" },
  "dateminus12": { group: "extra", op: "dateminus:12" },
  "dateplus13": { group: "extra", op: "dateplus:13" },
  "dateminus13": { group: "extra", op: "dateminus:13" },
  "dateplus14": { group: "extra", op: "dateplus:14" },
  "dateminus14": { group: "extra", op: "dateminus:14" },
  "dateplus15": { group: "extra", op: "dateplus:15" },
  "dateminus15": { group: "extra", op: "dateminus:15" },
  "dateplus16": { group: "extra", op: "dateplus:16" },
  "dateminus16": { group: "extra", op: "dateminus:16" },
  "dateplus17": { group: "extra", op: "dateplus:17" },
  "dateminus17": { group: "extra", op: "dateminus:17" },
  "dateplus18": { group: "extra", op: "dateplus:18" },
  "dateminus18": { group: "extra", op: "dateminus:18" },
  "dateplus19": { group: "extra", op: "dateplus:19" },
  "dateminus19": { group: "extra", op: "dateminus:19" },
  "dateplus20": { group: "extra", op: "dateplus:20" },
  "dateminus20": { group: "extra", op: "dateminus:20" },
  "dateplus21": { group: "extra", op: "dateplus:21" },
  "dateminus21": { group: "extra", op: "dateminus:21" },
  "dateplus22": { group: "extra", op: "dateplus:22" },
  "dateminus22": { group: "extra", op: "dateminus:22" },
  "dateplus23": { group: "extra", op: "dateplus:23" },
  "dateminus23": { group: "extra", op: "dateminus:23" },
  "dateplus24": { group: "extra", op: "dateplus:24" },
  "dateminus24": { group: "extra", op: "dateminus:24" },
  "dateplus25": { group: "extra", op: "dateplus:25" },
  "dateminus25": { group: "extra", op: "dateminus:25" },
  "dateplus26": { group: "extra", op: "dateplus:26" },
  "dateminus26": { group: "extra", op: "dateminus:26" },
  "dateplus27": { group: "extra", op: "dateplus:27" },
  "dateminus27": { group: "extra", op: "dateminus:27" },
  "dateplus28": { group: "extra", op: "dateplus:28" },
  "dateminus28": { group: "extra", op: "dateminus:28" },
  "dateplus29": { group: "extra", op: "dateplus:29" },
  "dateminus29": { group: "extra", op: "dateminus:29" },
  "dateplus30": { group: "extra", op: "dateplus:30" },
  "dateminus30": { group: "extra", op: "dateminus:30" },
  "mathdesimal0": { group: "extra", op: "round:0" },
  "mathdesimal1": { group: "extra", op: "round:1" },
  "mathdesimal2": { group: "extra", op: "round:2" },
  "mathdesimal3": { group: "extra", op: "round:3" },
  "mathdesimal4": { group: "extra", op: "round:4" },
  "mathdesimal5": { group: "extra", op: "round:5" },
  "mathdesimal6": { group: "extra", op: "round:6" },
  "mathdesimal7": { group: "extra", op: "round:7" },
  "mathdesimal8": { group: "extra", op: "round:8" },
  "mathdesimal9": { group: "extra", op: "round:9" },
  "mathdesimal10": { group: "extra", op: "round:10" },
  "txtwrap20": { group: "extra", op: "wrap:20" },
  "txtwrap25": { group: "extra", op: "wrap:25" },
  "txtwrap30": { group: "extra", op: "wrap:30" },
  "txtwrap35": { group: "extra", op: "wrap:35" },
  "txtwrap40": { group: "extra", op: "wrap:40" },
  "txtwrap45": { group: "extra", op: "wrap:45" },
  "txtwrap50": { group: "extra", op: "wrap:50" },
  "txtwrap55": { group: "extra", op: "wrap:55" },
  "txtwrap60": { group: "extra", op: "wrap:60" },
  "txtwrap65": { group: "extra", op: "wrap:65" },
  "txtwrap70": { group: "extra", op: "wrap:70" },
  "txtwrap75": { group: "extra", op: "wrap:75" },
  "txtwrap80": { group: "extra", op: "wrap:80" },
  "txtwrap85": { group: "extra", op: "wrap:85" },
  "txtwrap90": { group: "extra", op: "wrap:90" },
  "txtwrap95": { group: "extra", op: "wrap:95" },
  "txtwrap100": { group: "extra", op: "wrap:100" },
  "randotp5": { group: "extra", op: "otp:5" },
  "randotp7": { group: "extra", op: "otp:7" },
  "randotp9": { group: "extra", op: "otp:9" },
  "randotp10": { group: "extra", op: "otp:10" },
  "randotp11": { group: "extra", op: "otp:11" },
  "randotp12": { group: "extra", op: "otp:12" },
  "randotp13": { group: "extra", op: "otp:13" },
  "randotp14": { group: "extra", op: "otp:14" },
  "randotp15": { group: "extra", op: "otp:15" },
  "randotp16": { group: "extra", op: "otp:16" },
  "randotp17": { group: "extra", op: "otp:17" },
  "randotp18": { group: "extra", op: "otp:18" },
  "randotp19": { group: "extra", op: "otp:19" },
  "randotp20": { group: "extra", op: "otp:20" },
  "randotp21": { group: "extra", op: "otp:21" },
  "randotp22": { group: "extra", op: "otp:22" },
  "randotp23": { group: "extra", op: "otp:23" },
  "randotp24": { group: "extra", op: "otp:24" },
  "randotp25": { group: "extra", op: "otp:25" },
  "randotp26": { group: "extra", op: "otp:26" },
  "randotp27": { group: "extra", op: "otp:27" },
  "randotp28": { group: "extra", op: "otp:28" },
  "randotp29": { group: "extra", op: "otp:29" },
  "randotp30": { group: "extra", op: "otp:30" },
  "randotp31": { group: "extra", op: "otp:31" },
  "randotp32": { group: "extra", op: "otp:32" },
  "randpin5": { group: "extra", op: "pin:5" },
  "randpin7": { group: "extra", op: "pin:7" },
  "randpin9": { group: "extra", op: "pin:9" },
  "randpin10": { group: "extra", op: "pin:10" },
  "randpin11": { group: "extra", op: "pin:11" },
  "randpin12": { group: "extra", op: "pin:12" },
  "randpin13": { group: "extra", op: "pin:13" },
  "randpin14": { group: "extra", op: "pin:14" },
  "randpin15": { group: "extra", op: "pin:15" },
  "randpin16": { group: "extra", op: "pin:16" },
  "mathakar2": { group: "extra", op: "root:2" },
  "mathakar4": { group: "extra", op: "root:4" },
  "mathakar5": { group: "extra", op: "root:5" },
  "mathakar6": { group: "extra", op: "root:6" },
  "mathakar7": { group: "extra", op: "root:7" },
  "mathakar8": { group: "extra", op: "root:8" },
  "mathakar9": { group: "extra", op: "root:9" },
  "mathakar10": { group: "extra", op: "root:10" },
  "txtkata20": { group: "extra", op: "words:20" },
  "txtkata30": { group: "extra", op: "words:30" },
  "txtkata40": { group: "extra", op: "words:40" },
  "txtkata50": { group: "extra", op: "words:50" },
  "txtkata60": { group: "extra", op: "words:60" },
  "txtkata70": { group: "extra", op: "words:70" },
  "txtkata80": { group: "extra", op: "words:80" },
  "txtkata90": { group: "extra", op: "words:90" },
  "txtkata100": { group: "extra", op: "words:100" },
  "dateplusbulan1": { group: "extra", op: "monthplus:1" },
  "dateminusbulan1": { group: "extra", op: "monthminus:1" },
  "dateplusbulan2": { group: "extra", op: "monthplus:2" },
  "dateminusbulan2": { group: "extra", op: "monthminus:2" },
  "dateplusbulan3": { group: "extra", op: "monthplus:3" },
  "dateminusbulan3": { group: "extra", op: "monthminus:3" },
  "dateplusbulan4": { group: "extra", op: "monthplus:4" },
  "dateminusbulan4": { group: "extra", op: "monthminus:4" },
  "dateplusbulan5": { group: "extra", op: "monthplus:5" },
  "dateminusbulan5": { group: "extra", op: "monthminus:5" },
  "dateplusbulan6": { group: "extra", op: "monthplus:6" },
  "dateminusbulan6": { group: "extra", op: "monthminus:6" },
  "dateplusbulan7": { group: "extra", op: "monthplus:7" },
  "dateminusbulan7": { group: "extra", op: "monthminus:7" },
  "dateplusbulan8": { group: "extra", op: "monthplus:8" },
  "dateminusbulan8": { group: "extra", op: "monthminus:8" },
  "dateplusbulan9": { group: "extra", op: "monthplus:9" },
  "dateminusbulan9": { group: "extra", op: "monthminus:9" },
  "dateplusbulan10": { group: "extra", op: "monthplus:10" },
  "dateminusbulan10": { group: "extra", op: "monthminus:10" },
  "dateplusbulan11": { group: "extra", op: "monthplus:11" },
  "dateminusbulan11": { group: "extra", op: "monthminus:11" },
  "dateplusbulan12": { group: "extra", op: "monthplus:12" },
  "dateminusbulan12": { group: "extra", op: "monthminus:12" },
  "txtawal10": { group: "extra", op: "head:10" },
  "txtawal15": { group: "extra", op: "head:15" },
  "txtawal20": { group: "extra", op: "head:20" },
  "txtawal25": { group: "extra", op: "head:25" },
  "txtawal30": { group: "extra", op: "head:30" },
  "txtawal35": { group: "extra", op: "head:35" },
  "txtawal40": { group: "extra", op: "head:40" },
  "txtawal45": { group: "extra", op: "head:45" },
  "txtawal50": { group: "extra", op: "head:50" },
  "txtawal55": { group: "extra", op: "head:55" },
  "txtawal60": { group: "extra", op: "head:60" },
  "txtawal65": { group: "extra", op: "head:65" },
  "txtawal70": { group: "extra", op: "head:70" },
  "txtawal75": { group: "extra", op: "head:75" },
  "txtawal80": { group: "extra", op: "head:80" },
  "txtawal85": { group: "extra", op: "head:85" },
  "txtawal90": { group: "extra", op: "head:90" },
  "txtawal95": { group: "extra", op: "head:95" },
  "txtawal100": { group: "extra", op: "head:100" },
  "txtakhir10": { group: "extra", op: "tail:10" },
  "txtakhir15": { group: "extra", op: "tail:15" },
  "txtakhir20": { group: "extra", op: "tail:20" },
  "txtakhir25": { group: "extra", op: "tail:25" },
  "txtakhir30": { group: "extra", op: "tail:30" },
  "txtakhir35": { group: "extra", op: "tail:35" },
  "txtakhir40": { group: "extra", op: "tail:40" },
  "txtakhir45": { group: "extra", op: "tail:45" },
  "txtakhir50": { group: "extra", op: "tail:50" },
  "txtakhir55": { group: "extra", op: "tail:55" },
  "txtakhir60": { group: "extra", op: "tail:60" },
  "txtakhir65": { group: "extra", op: "tail:65" },
  "txtakhir70": { group: "extra", op: "tail:70" },
  "txtakhir75": { group: "extra", op: "tail:75" },
  "txtakhir80": { group: "extra", op: "tail:80" },
  "txtakhir85": { group: "extra", op: "tail:85" },
  // ===== BULK_TOOLS_1500_ADDED_START =====
  "txtpotong2850": { group: "extra", op: "slice:2850" },
  "txtpotong2950": { group: "extra", op: "slice:2950" },
  "txtpotong3050": { group: "extra", op: "slice:3050" },
  "txtpotong3150": { group: "extra", op: "slice:3150" },
  "txtpotong3250": { group: "extra", op: "slice:3250" },
  "txtpotong3350": { group: "extra", op: "slice:3350" },
  "txtpotong3450": { group: "extra", op: "slice:3450" },
  "txtpotong3550": { group: "extra", op: "slice:3550" },
  "txtpotong3650": { group: "extra", op: "slice:3650" },
  "txtpotong3750": { group: "extra", op: "slice:3750" },
  "txtpotong3850": { group: "extra", op: "slice:3850" },
  "txtpotong3950": { group: "extra", op: "slice:3950" },
  "txtpotong4050": { group: "extra", op: "slice:4050" },
  "txtpotong4150": { group: "extra", op: "slice:4150" },
  "txtpotong4250": { group: "extra", op: "slice:4250" },
  "txtpotong4350": { group: "extra", op: "slice:4350" },
  "txtpotong4450": { group: "extra", op: "slice:4450" },
  "txtpotong4550": { group: "extra", op: "slice:4550" },
  "txtpotong4650": { group: "extra", op: "slice:4650" },
  "txtpotong4750": { group: "extra", op: "slice:4750" },
  "txtpotong4850": { group: "extra", op: "slice:4850" },
  "txtpotong4950": { group: "extra", op: "slice:4950" },
  "txtawal110": { group: "extra", op: "head:110" },
  "txtawal120": { group: "extra", op: "head:120" },
  "txtawal130": { group: "extra", op: "head:130" },
  "txtawal140": { group: "extra", op: "head:140" },
  "txtawal150": { group: "extra", op: "head:150" },
  "txtawal160": { group: "extra", op: "head:160" },
  "txtawal170": { group: "extra", op: "head:170" },
  "txtawal180": { group: "extra", op: "head:180" },
  "txtawal190": { group: "extra", op: "head:190" },
  "txtawal200": { group: "extra", op: "head:200" },
  "txtawal210": { group: "extra", op: "head:210" },
  "txtawal220": { group: "extra", op: "head:220" },
  "txtawal230": { group: "extra", op: "head:230" },
  "txtawal240": { group: "extra", op: "head:240" },
  "txtawal250": { group: "extra", op: "head:250" },
  "txtawal260": { group: "extra", op: "head:260" },
  "txtawal270": { group: "extra", op: "head:270" },
  "txtawal280": { group: "extra", op: "head:280" },
  "txtawal290": { group: "extra", op: "head:290" },
  "txtawal300": { group: "extra", op: "head:300" },
  "txtawal310": { group: "extra", op: "head:310" },
  "txtawal320": { group: "extra", op: "head:320" },
  "txtawal330": { group: "extra", op: "head:330" },
  "txtawal340": { group: "extra", op: "head:340" },
  "txtawal350": { group: "extra", op: "head:350" },
  "txtawal360": { group: "extra", op: "head:360" },
  "txtawal370": { group: "extra", op: "head:370" },
  "txtawal380": { group: "extra", op: "head:380" },
  "txtawal390": { group: "extra", op: "head:390" },
  "txtawal400": { group: "extra", op: "head:400" },
  "txtawal410": { group: "extra", op: "head:410" },
  "txtawal420": { group: "extra", op: "head:420" },
  "txtawal430": { group: "extra", op: "head:430" },
  "txtawal440": { group: "extra", op: "head:440" },
  "txtawal450": { group: "extra", op: "head:450" },
  "txtawal460": { group: "extra", op: "head:460" },
  "txtawal470": { group: "extra", op: "head:470" },
  "txtawal480": { group: "extra", op: "head:480" },
  "txtawal490": { group: "extra", op: "head:490" },
  "txtawal500": { group: "extra", op: "head:500" },
  "txtawal510": { group: "extra", op: "head:510" },
  "txtawal520": { group: "extra", op: "head:520" },
  "txtawal530": { group: "extra", op: "head:530" },
  "txtawal540": { group: "extra", op: "head:540" },
  "txtawal550": { group: "extra", op: "head:550" },
  "txtawal560": { group: "extra", op: "head:560" },
  "txtawal570": { group: "extra", op: "head:570" },
  "txtawal580": { group: "extra", op: "head:580" },
  "txtawal590": { group: "extra", op: "head:590" },
  "txtawal600": { group: "extra", op: "head:600" },
  "txtawal610": { group: "extra", op: "head:610" },
  "txtawal620": { group: "extra", op: "head:620" },
  "txtawal630": { group: "extra", op: "head:630" },
  "txtawal640": { group: "extra", op: "head:640" },
  "txtawal650": { group: "extra", op: "head:650" },
  "txtawal660": { group: "extra", op: "head:660" },
  "txtawal670": { group: "extra", op: "head:670" },
  "txtawal680": { group: "extra", op: "head:680" },
  "txtawal690": { group: "extra", op: "head:690" },
  "txtawal700": { group: "extra", op: "head:700" },
  "txtawal710": { group: "extra", op: "head:710" },
  "txtawal720": { group: "extra", op: "head:720" },
  "txtawal730": { group: "extra", op: "head:730" },
  "txtawal740": { group: "extra", op: "head:740" },
  "txtawal750": { group: "extra", op: "head:750" },
  "txtawal760": { group: "extra", op: "head:760" },
  "txtawal770": { group: "extra", op: "head:770" },
  "txtawal780": { group: "extra", op: "head:780" },
  "txtawal790": { group: "extra", op: "head:790" },
  "txtawal800": { group: "extra", op: "head:800" },
  "txtawal810": { group: "extra", op: "head:810" },
  "txtawal820": { group: "extra", op: "head:820" },
  "txtawal830": { group: "extra", op: "head:830" },
  "txtawal840": { group: "extra", op: "head:840" },
  "txtawal850": { group: "extra", op: "head:850" },
  "txtawal860": { group: "extra", op: "head:860" },
  "txtawal870": { group: "extra", op: "head:870" },
  "txtawal880": { group: "extra", op: "head:880" },
  "txtawal890": { group: "extra", op: "head:890" },
  "txtawal900": { group: "extra", op: "head:900" },
  "txtawal910": { group: "extra", op: "head:910" },
  "txtawal920": { group: "extra", op: "head:920" },
  "txtawal930": { group: "extra", op: "head:930" },
  "txtawal940": { group: "extra", op: "head:940" },
  "txtawal950": { group: "extra", op: "head:950" },
  "txtawal960": { group: "extra", op: "head:960" },
  "txtawal970": { group: "extra", op: "head:970" },
  "txtawal980": { group: "extra", op: "head:980" },
  "txtawal990": { group: "extra", op: "head:990" },
  "txtawal1000": { group: "extra", op: "head:1000" },
  "txtakhir110": { group: "extra", op: "tail:110" },
  "txtakhir120": { group: "extra", op: "tail:120" },
  "txtakhir130": { group: "extra", op: "tail:130" },
  "txtakhir140": { group: "extra", op: "tail:140" },
  "txtakhir150": { group: "extra", op: "tail:150" },
  "txtakhir160": { group: "extra", op: "tail:160" },
  "txtakhir170": { group: "extra", op: "tail:170" },
  "txtakhir180": { group: "extra", op: "tail:180" },
  "txtakhir190": { group: "extra", op: "tail:190" },
  "txtakhir200": { group: "extra", op: "tail:200" },
  "txtakhir210": { group: "extra", op: "tail:210" },
  "txtakhir220": { group: "extra", op: "tail:220" },
  "txtakhir230": { group: "extra", op: "tail:230" },
  "txtakhir240": { group: "extra", op: "tail:240" },
  "txtakhir250": { group: "extra", op: "tail:250" },
  "txtakhir260": { group: "extra", op: "tail:260" },
  "txtakhir270": { group: "extra", op: "tail:270" },
  "txtakhir280": { group: "extra", op: "tail:280" },
  "txtakhir290": { group: "extra", op: "tail:290" },
  "txtakhir300": { group: "extra", op: "tail:300" },
  "txtakhir310": { group: "extra", op: "tail:310" },
  "txtakhir320": { group: "extra", op: "tail:320" },
  "txtakhir330": { group: "extra", op: "tail:330" },
  "txtakhir340": { group: "extra", op: "tail:340" },
  "txtakhir350": { group: "extra", op: "tail:350" },
  "txtakhir360": { group: "extra", op: "tail:360" },
  "txtakhir370": { group: "extra", op: "tail:370" },
  "txtakhir380": { group: "extra", op: "tail:380" },
  "txtakhir390": { group: "extra", op: "tail:390" },
  "txtakhir400": { group: "extra", op: "tail:400" },
  "txtakhir410": { group: "extra", op: "tail:410" },
  "txtakhir420": { group: "extra", op: "tail:420" },
  "txtakhir430": { group: "extra", op: "tail:430" },
  "txtakhir440": { group: "extra", op: "tail:440" },
  "txtakhir450": { group: "extra", op: "tail:450" },
  "txtakhir460": { group: "extra", op: "tail:460" },
  "txtakhir470": { group: "extra", op: "tail:470" },
  "txtakhir480": { group: "extra", op: "tail:480" },
  "txtakhir490": { group: "extra", op: "tail:490" },
  "txtakhir500": { group: "extra", op: "tail:500" },
  "txtakhir510": { group: "extra", op: "tail:510" },
  "txtakhir520": { group: "extra", op: "tail:520" },
  "txtakhir530": { group: "extra", op: "tail:530" },
  "txtakhir540": { group: "extra", op: "tail:540" },
  "txtakhir550": { group: "extra", op: "tail:550" },
  "txtakhir560": { group: "extra", op: "tail:560" },
  "txtakhir570": { group: "extra", op: "tail:570" },
  "txtakhir580": { group: "extra", op: "tail:580" },
  "txtakhir590": { group: "extra", op: "tail:590" },
  "txtakhir600": { group: "extra", op: "tail:600" },
  "txtakhir610": { group: "extra", op: "tail:610" },
  "txtakhir620": { group: "extra", op: "tail:620" },
  "txtakhir630": { group: "extra", op: "tail:630" },
  "txtakhir640": { group: "extra", op: "tail:640" },
  "txtakhir650": { group: "extra", op: "tail:650" },
  "txtakhir660": { group: "extra", op: "tail:660" },
  "txtakhir670": { group: "extra", op: "tail:670" },
  "txtakhir680": { group: "extra", op: "tail:680" },
  "txtakhir690": { group: "extra", op: "tail:690" },
  "txtakhir700": { group: "extra", op: "tail:700" },
  "txtakhir710": { group: "extra", op: "tail:710" },
  "txtakhir720": { group: "extra", op: "tail:720" },
  "txtakhir730": { group: "extra", op: "tail:730" },
  "txtakhir740": { group: "extra", op: "tail:740" },
  "txtakhir750": { group: "extra", op: "tail:750" },
  "txtakhir760": { group: "extra", op: "tail:760" },
  "txtakhir770": { group: "extra", op: "tail:770" },
  "txtakhir780": { group: "extra", op: "tail:780" },
  "txtakhir790": { group: "extra", op: "tail:790" },
  "txtakhir800": { group: "extra", op: "tail:800" },
  "txtakhir810": { group: "extra", op: "tail:810" },
  "txtakhir820": { group: "extra", op: "tail:820" },
  "txtakhir830": { group: "extra", op: "tail:830" },
  "txtakhir840": { group: "extra", op: "tail:840" },
  "txtakhir850": { group: "extra", op: "tail:850" },
  "txtakhir860": { group: "extra", op: "tail:860" },
  "txtakhir870": { group: "extra", op: "tail:870" },
  "txtakhir880": { group: "extra", op: "tail:880" },
  "txtakhir890": { group: "extra", op: "tail:890" },
  "txtakhir900": { group: "extra", op: "tail:900" },
  "txtakhir910": { group: "extra", op: "tail:910" },
  "txtakhir920": { group: "extra", op: "tail:920" },
  "txtakhir930": { group: "extra", op: "tail:930" },
  "txtakhir940": { group: "extra", op: "tail:940" },
  "txtakhir950": { group: "extra", op: "tail:950" },
  "txtakhir960": { group: "extra", op: "tail:960" },
  "txtakhir970": { group: "extra", op: "tail:970" },
  "txtakhir980": { group: "extra", op: "tail:980" },
  "txtakhir990": { group: "extra", op: "tail:990" },
  "txtakhir1000": { group: "extra", op: "tail:1000" },
  "txtbungkus10": { group: "extra", op: "wrap:10" },
  "txtbungkus15": { group: "extra", op: "wrap:15" },
  "txtbungkus20": { group: "extra", op: "wrap:20" },
  "txtbungkus25": { group: "extra", op: "wrap:25" },
  "txtbungkus30": { group: "extra", op: "wrap:30" },
  "txtbungkus35": { group: "extra", op: "wrap:35" },
  "txtbungkus40": { group: "extra", op: "wrap:40" },
  "txtbungkus45": { group: "extra", op: "wrap:45" },
  "txtbungkus50": { group: "extra", op: "wrap:50" },
  "txtbungkus55": { group: "extra", op: "wrap:55" },
  "txtbungkus60": { group: "extra", op: "wrap:60" },
  "txtbungkus65": { group: "extra", op: "wrap:65" },
  "txtbungkus70": { group: "extra", op: "wrap:70" },
  "txtbungkus75": { group: "extra", op: "wrap:75" },
  "txtbungkus80": { group: "extra", op: "wrap:80" },
  "txtbungkus85": { group: "extra", op: "wrap:85" },
  "txtbungkus90": { group: "extra", op: "wrap:90" },
  "txtbungkus95": { group: "extra", op: "wrap:95" },
  "txtbungkus100": { group: "extra", op: "wrap:100" },
  "txtbungkus105": { group: "extra", op: "wrap:105" },
  "txtbungkus110": { group: "extra", op: "wrap:110" },
  "txtbungkus115": { group: "extra", op: "wrap:115" },
  "txtbungkus120": { group: "extra", op: "wrap:120" },
  "txtbungkus125": { group: "extra", op: "wrap:125" },
  "txtbungkus130": { group: "extra", op: "wrap:130" },
  "txtbungkus135": { group: "extra", op: "wrap:135" },
  "txtbungkus140": { group: "extra", op: "wrap:140" },
  "txtbungkus145": { group: "extra", op: "wrap:145" },
  "txtbungkus150": { group: "extra", op: "wrap:150" },
  "txtbungkus155": { group: "extra", op: "wrap:155" },
  "txtbungkus160": { group: "extra", op: "wrap:160" },
  "txtbungkus165": { group: "extra", op: "wrap:165" },
  "txtbungkus170": { group: "extra", op: "wrap:170" },
  "txtbungkus175": { group: "extra", op: "wrap:175" },
  "txtbungkus180": { group: "extra", op: "wrap:180" },
  "txtbungkus185": { group: "extra", op: "wrap:185" },
  "txtbungkus190": { group: "extra", op: "wrap:190" },
  "txtbungkus195": { group: "extra", op: "wrap:195" },
  "txtbungkus200": { group: "extra", op: "wrap:200" },
  "txtulangbaris2": { group: "extra", op: "repeatlines:2" },
  "txtulangbaris3": { group: "extra", op: "repeatlines:3" },
  "txtulangbaris4": { group: "extra", op: "repeatlines:4" },
  "txtulangbaris5": { group: "extra", op: "repeatlines:5" },
  "txtulangbaris6": { group: "extra", op: "repeatlines:6" },
  "txtulangbaris7": { group: "extra", op: "repeatlines:7" },
  "txtulangbaris8": { group: "extra", op: "repeatlines:8" },
  "txtulangbaris9": { group: "extra", op: "repeatlines:9" },
  "txtulangbaris10": { group: "extra", op: "repeatlines:10" },
  "txtulangbaris11": { group: "extra", op: "repeatlines:11" },
  "txtulangbaris12": { group: "extra", op: "repeatlines:12" },
  "txtulangbaris13": { group: "extra", op: "repeatlines:13" },
  "txtulangbaris14": { group: "extra", op: "repeatlines:14" },
  "txtulangbaris15": { group: "extra", op: "repeatlines:15" },
  "txtulangbaris16": { group: "extra", op: "repeatlines:16" },
  "txtulangbaris17": { group: "extra", op: "repeatlines:17" },
  "txtulangbaris18": { group: "extra", op: "repeatlines:18" },
  "txtulangbaris19": { group: "extra", op: "repeatlines:19" },
  "txtulangbaris20": { group: "extra", op: "repeatlines:20" },
  "txtulangbaris21": { group: "extra", op: "repeatlines:21" },
  "txtulangbaris22": { group: "extra", op: "repeatlines:22" },
  "txtulangbaris23": { group: "extra", op: "repeatlines:23" },
  "txtulangbaris24": { group: "extra", op: "repeatlines:24" },
  "txtulangbaris25": { group: "extra", op: "repeatlines:25" },
  "txtulangbaris26": { group: "extra", op: "repeatlines:26" },
  "txtulangbaris27": { group: "extra", op: "repeatlines:27" },
  "txtulangbaris28": { group: "extra", op: "repeatlines:28" },
  "txtulangbaris29": { group: "extra", op: "repeatlines:29" },
  "txtulangbaris30": { group: "extra", op: "repeatlines:30" },
  "randpassword68": { group: "extra", op: "password:68" },
  "randpassword72": { group: "extra", op: "password:72" },
  "randpassword76": { group: "extra", op: "password:76" },
  "randpassword80": { group: "extra", op: "password:80" },
  "randpassword84": { group: "extra", op: "password:84" },
  "randpassword88": { group: "extra", op: "password:88" },
  "randpassword92": { group: "extra", op: "password:92" },
  "randpassword96": { group: "extra", op: "password:96" },
  "randpassword100": { group: "extra", op: "password:100" },
  "randpassword104": { group: "extra", op: "password:104" },
  "randpassword108": { group: "extra", op: "password:108" },
  "randpassword112": { group: "extra", op: "password:112" },
  "randpassword116": { group: "extra", op: "password:116" },
  "randpassword120": { group: "extra", op: "password:120" },
  "randpassword124": { group: "extra", op: "password:124" },
  "randpassword128": { group: "extra", op: "password:128" },
  "randpin17": { group: "extra", op: "pin:17" },
  "randpin18": { group: "extra", op: "pin:18" },
  "randpin19": { group: "extra", op: "pin:19" },
  "randpin20": { group: "extra", op: "pin:20" },
  "mathakar11": { group: "extra", op: "root:11" },
  "mathakar12": { group: "extra", op: "root:12" },
  "mathakar13": { group: "extra", op: "root:13" },
  "mathakar14": { group: "extra", op: "root:14" },
  "mathakar15": { group: "extra", op: "root:15" },
  "mathdesimal11": { group: "extra", op: "round:11" },
  "mathdesimal12": { group: "extra", op: "round:12" },
  "mathdesimal13": { group: "extra", op: "round:13" },
  "mathdesimal14": { group: "extra", op: "round:14" },
  "mathdesimal15": { group: "extra", op: "round:15" },
  "mathdesimal16": { group: "extra", op: "round:16" },
  "mathdesimal17": { group: "extra", op: "round:17" },
  "mathdesimal18": { group: "extra", op: "round:18" },
  "mathdesimal19": { group: "extra", op: "round:19" },
  "mathdesimal20": { group: "extra", op: "round:20" },
  "randmax100": { group: "extra", op: "randmax:100" },
  "randmax150": { group: "extra", op: "randmax:150" },
  "randmax200": { group: "extra", op: "randmax:200" },
  "randmax250": { group: "extra", op: "randmax:250" },
  "randmax300": { group: "extra", op: "randmax:300" },
  "randmax350": { group: "extra", op: "randmax:350" },
  "randmax400": { group: "extra", op: "randmax:400" },
  "randmax450": { group: "extra", op: "randmax:450" },
  "randmax500": { group: "extra", op: "randmax:500" },
  "randmax550": { group: "extra", op: "randmax:550" },
  "randmax600": { group: "extra", op: "randmax:600" },
  "randmax650": { group: "extra", op: "randmax:650" },
  "randmax700": { group: "extra", op: "randmax:700" },
  "randmax750": { group: "extra", op: "randmax:750" },
  "randmax800": { group: "extra", op: "randmax:800" },
  "randmax850": { group: "extra", op: "randmax:850" },
  "randmax900": { group: "extra", op: "randmax:900" },
  "randmax950": { group: "extra", op: "randmax:950" },
  "randmax1000": { group: "extra", op: "randmax:1000" },
  "randmax1050": { group: "extra", op: "randmax:1050" },
  "randmax1100": { group: "extra", op: "randmax:1100" },
  "randmax1150": { group: "extra", op: "randmax:1150" },
  "randmax1200": { group: "extra", op: "randmax:1200" },
  "randmax1250": { group: "extra", op: "randmax:1250" },
  "randmax1300": { group: "extra", op: "randmax:1300" },
  "randmax1350": { group: "extra", op: "randmax:1350" },
  "randmax1400": { group: "extra", op: "randmax:1400" },
  "randmax1450": { group: "extra", op: "randmax:1450" },
  "randmax1500": { group: "extra", op: "randmax:1500" },
  "randmax1550": { group: "extra", op: "randmax:1550" },
  "randmax1600": { group: "extra", op: "randmax:1600" },
  "randmax1650": { group: "extra", op: "randmax:1650" },
  "randmax1700": { group: "extra", op: "randmax:1700" },
  "randmax1750": { group: "extra", op: "randmax:1750" },
  "randmax1800": { group: "extra", op: "randmax:1800" },
  "randmax1850": { group: "extra", op: "randmax:1850" },
  "randmax1900": { group: "extra", op: "randmax:1900" },
  "randmax1950": { group: "extra", op: "randmax:1950" },
  "randmax2000": { group: "extra", op: "randmax:2000" },
  "randmax2050": { group: "extra", op: "randmax:2050" },
  "randmax2100": { group: "extra", op: "randmax:2100" },
  "randmax2150": { group: "extra", op: "randmax:2150" },
  "randmax2200": { group: "extra", op: "randmax:2200" },
  "randmax2250": { group: "extra", op: "randmax:2250" },
  "randmax2300": { group: "extra", op: "randmax:2300" },
  "randmax2350": { group: "extra", op: "randmax:2350" },
  "randmax2400": { group: "extra", op: "randmax:2400" },
  "randmax2450": { group: "extra", op: "randmax:2450" },
  "randmax2500": { group: "extra", op: "randmax:2500" },
  "randmax2550": { group: "extra", op: "randmax:2550" },
  "randmax2600": { group: "extra", op: "randmax:2600" },
  "randmax2650": { group: "extra", op: "randmax:2650" },
  "randmax2700": { group: "extra", op: "randmax:2700" },
  "randmax2750": { group: "extra", op: "randmax:2750" },
  "randmax2800": { group: "extra", op: "randmax:2800" },
  "randmax2850": { group: "extra", op: "randmax:2850" },
  "randmax2900": { group: "extra", op: "randmax:2900" },
  "randmax2950": { group: "extra", op: "randmax:2950" },
  "randmax3000": { group: "extra", op: "randmax:3000" },
  "randmax3050": { group: "extra", op: "randmax:3050" },
  "randmax3100": { group: "extra", op: "randmax:3100" },
  "randmax3150": { group: "extra", op: "randmax:3150" },
  "randmax3200": { group: "extra", op: "randmax:3200" },
  "randmax3250": { group: "extra", op: "randmax:3250" },
  "randmax3300": { group: "extra", op: "randmax:3300" },
  "randmax3350": { group: "extra", op: "randmax:3350" },
  "randmax3400": { group: "extra", op: "randmax:3400" },
  "randmax3450": { group: "extra", op: "randmax:3450" },
  "randmax3500": { group: "extra", op: "randmax:3500" },
  "randmax3550": { group: "extra", op: "randmax:3550" },
  "randmax3600": { group: "extra", op: "randmax:3600" },
  "randmax3650": { group: "extra", op: "randmax:3650" },
  "randmax3700": { group: "extra", op: "randmax:3700" },
  "randmax3750": { group: "extra", op: "randmax:3750" },
  "randmax3800": { group: "extra", op: "randmax:3800" },
  "randmax3850": { group: "extra", op: "randmax:3850" },
  "randmax3900": { group: "extra", op: "randmax:3900" },
  "randmax3950": { group: "extra", op: "randmax:3950" },
  "randmax4000": { group: "extra", op: "randmax:4000" },
  "randmax4050": { group: "extra", op: "randmax:4050" },
  "randmax4100": { group: "extra", op: "randmax:4100" },
  "randmax4150": { group: "extra", op: "randmax:4150" },
  "randmax4200": { group: "extra", op: "randmax:4200" },
  "randmax4250": { group: "extra", op: "randmax:4250" },
  "randmax4300": { group: "extra", op: "randmax:4300" },
  "randmax4350": { group: "extra", op: "randmax:4350" },
  "randmax4400": { group: "extra", op: "randmax:4400" },
  "randmax4450": { group: "extra", op: "randmax:4450" },
  "randmax4500": { group: "extra", op: "randmax:4500" },
  "randmax4550": { group: "extra", op: "randmax:4550" },
  "randmax4600": { group: "extra", op: "randmax:4600" },
  "randmax4650": { group: "extra", op: "randmax:4650" },
  "randmax4700": { group: "extra", op: "randmax:4700" },
  "randmax4750": { group: "extra", op: "randmax:4750" },
  "randmax4800": { group: "extra", op: "randmax:4800" },
  "randmax4850": { group: "extra", op: "randmax:4850" },
  "randmax4900": { group: "extra", op: "randmax:4900" },
  "randmax4950": { group: "extra", op: "randmax:4950" },
  "randmax5000": { group: "extra", op: "randmax:5000" },
  "randmax5050": { group: "extra", op: "randmax:5050" },
  "randmax5100": { group: "extra", op: "randmax:5100" },
  "randmax5150": { group: "extra", op: "randmax:5150" },
  "randmax5200": { group: "extra", op: "randmax:5200" },
  "randmax5250": { group: "extra", op: "randmax:5250" },
  "randmax5300": { group: "extra", op: "randmax:5300" },
  "randmax5350": { group: "extra", op: "randmax:5350" },
  "randmax5400": { group: "extra", op: "randmax:5400" },
  "randmax5450": { group: "extra", op: "randmax:5450" },
  "randmax5500": { group: "extra", op: "randmax:5500" },
  "randmax5550": { group: "extra", op: "randmax:5550" },
  "randmax5600": { group: "extra", op: "randmax:5600" },
  "randmax5650": { group: "extra", op: "randmax:5650" },
  "randmax5700": { group: "extra", op: "randmax:5700" },
  "randmax5750": { group: "extra", op: "randmax:5750" },
  "randmax5800": { group: "extra", op: "randmax:5800" },
  "randmax5850": { group: "extra", op: "randmax:5850" },
  "randmax5900": { group: "extra", op: "randmax:5900" },
  "randmax5950": { group: "extra", op: "randmax:5950" },
  "randmax6000": { group: "extra", op: "randmax:6000" },
  "randmax6050": { group: "extra", op: "randmax:6050" },
  "randmax6100": { group: "extra", op: "randmax:6100" },
  "randmax6150": { group: "extra", op: "randmax:6150" },
  "randmax6200": { group: "extra", op: "randmax:6200" },
  "randmax6250": { group: "extra", op: "randmax:6250" },
  "randmax6300": { group: "extra", op: "randmax:6300" },
  "randmax6350": { group: "extra", op: "randmax:6350" },
  "randmax6400": { group: "extra", op: "randmax:6400" },
  "randmax6450": { group: "extra", op: "randmax:6450" },
  "randmax6500": { group: "extra", op: "randmax:6500" },
  "randmax6550": { group: "extra", op: "randmax:6550" },
  "randmax6600": { group: "extra", op: "randmax:6600" },
  "randmax6650": { group: "extra", op: "randmax:6650" },
  "randmax6700": { group: "extra", op: "randmax:6700" },
  "randmax6750": { group: "extra", op: "randmax:6750" },
  "randmax6800": { group: "extra", op: "randmax:6800" },
  "randmax6850": { group: "extra", op: "randmax:6850" },
  "randmax6900": { group: "extra", op: "randmax:6900" },
  "randmax6950": { group: "extra", op: "randmax:6950" },
  "randmax7000": { group: "extra", op: "randmax:7000" },
  "randmax7050": { group: "extra", op: "randmax:7050" },
  "randmax7100": { group: "extra", op: "randmax:7100" },
  "randmax7150": { group: "extra", op: "randmax:7150" },
  "randmax7200": { group: "extra", op: "randmax:7200" },
  "randmax7250": { group: "extra", op: "randmax:7250" },
  "randmax7300": { group: "extra", op: "randmax:7300" },
  "randmax7350": { group: "extra", op: "randmax:7350" },
  "randmax7400": { group: "extra", op: "randmax:7400" },
  "randmax7450": { group: "extra", op: "randmax:7450" },
  "randmax7500": { group: "extra", op: "randmax:7500" },
  "randmax7550": { group: "extra", op: "randmax:7550" },
  "randmax7600": { group: "extra", op: "randmax:7600" },
  "randmax7650": { group: "extra", op: "randmax:7650" },
  "randmax7700": { group: "extra", op: "randmax:7700" },
  "randmax7750": { group: "extra", op: "randmax:7750" },
  "randmax7800": { group: "extra", op: "randmax:7800" },
  "randmax7850": { group: "extra", op: "randmax:7850" },
  "randmax7900": { group: "extra", op: "randmax:7900" },
  "randmax7950": { group: "extra", op: "randmax:7950" },
  "randmax8000": { group: "extra", op: "randmax:8000" },
  "randmax8050": { group: "extra", op: "randmax:8050" },
  "randmax8100": { group: "extra", op: "randmax:8100" },
  "randmax8150": { group: "extra", op: "randmax:8150" },
  "randmax8200": { group: "extra", op: "randmax:8200" },
  "randmax8250": { group: "extra", op: "randmax:8250" },
  "randmax8300": { group: "extra", op: "randmax:8300" },
  "randmax8350": { group: "extra", op: "randmax:8350" },
  "randmax8400": { group: "extra", op: "randmax:8400" },
  "randmax8450": { group: "extra", op: "randmax:8450" },
  "randmax8500": { group: "extra", op: "randmax:8500" },
  "randmax8550": { group: "extra", op: "randmax:8550" },
  "randmax8600": { group: "extra", op: "randmax:8600" },
  "randmax8650": { group: "extra", op: "randmax:8650" },
  "randmax8700": { group: "extra", op: "randmax:8700" },
  "randmax8750": { group: "extra", op: "randmax:8750" },
  "randmax8800": { group: "extra", op: "randmax:8800" },
  "randmax8850": { group: "extra", op: "randmax:8850" },
  "randmax8900": { group: "extra", op: "randmax:8900" },
  "randmax8950": { group: "extra", op: "randmax:8950" },
  "randmax9000": { group: "extra", op: "randmax:9000" },
  "randmax9050": { group: "extra", op: "randmax:9050" },
  "randmax9100": { group: "extra", op: "randmax:9100" },
  "randmax9150": { group: "extra", op: "randmax:9150" },
  "randmax9200": { group: "extra", op: "randmax:9200" },
  "randmax9250": { group: "extra", op: "randmax:9250" },
  "randmax9300": { group: "extra", op: "randmax:9300" },
  "randmax9350": { group: "extra", op: "randmax:9350" },
  "randmax9400": { group: "extra", op: "randmax:9400" },
  "randmax9450": { group: "extra", op: "randmax:9450" },
  "randmax9500": { group: "extra", op: "randmax:9500" },
  "randmax9550": { group: "extra", op: "randmax:9550" },
  "randmax9600": { group: "extra", op: "randmax:9600" },
  "randmax9650": { group: "extra", op: "randmax:9650" },
  "randmax9700": { group: "extra", op: "randmax:9700" },
  "randmax9750": { group: "extra", op: "randmax:9750" },
  "randmax9800": { group: "extra", op: "randmax:9800" },
  "randmax9850": { group: "extra", op: "randmax:9850" },
  "randmax9900": { group: "extra", op: "randmax:9900" },
  "randmax9950": { group: "extra", op: "randmax:9950" },
  "randmax10000": { group: "extra", op: "randmax:10000" },
  "dateplus31": { group: "extra", op: "dateplus:31" },
  "dateplus36": { group: "extra", op: "dateplus:36" },
  "dateplus41": { group: "extra", op: "dateplus:41" },
  "dateplus46": { group: "extra", op: "dateplus:46" },
  "dateplus51": { group: "extra", op: "dateplus:51" },
  "dateplus56": { group: "extra", op: "dateplus:56" },
  "dateplus61": { group: "extra", op: "dateplus:61" },
  "dateplus66": { group: "extra", op: "dateplus:66" },
  "dateplus71": { group: "extra", op: "dateplus:71" },
  "dateplus76": { group: "extra", op: "dateplus:76" },
  "dateplus81": { group: "extra", op: "dateplus:81" },
  "dateplus86": { group: "extra", op: "dateplus:86" },
  "dateplus91": { group: "extra", op: "dateplus:91" },
  "dateplus96": { group: "extra", op: "dateplus:96" },
  "dateplus101": { group: "extra", op: "dateplus:101" },
  "dateplus106": { group: "extra", op: "dateplus:106" },
  "dateplus111": { group: "extra", op: "dateplus:111" },
  "dateplus116": { group: "extra", op: "dateplus:116" },
  "dateplus121": { group: "extra", op: "dateplus:121" },
  "dateplus126": { group: "extra", op: "dateplus:126" },
  "dateplus131": { group: "extra", op: "dateplus:131" },
  "dateplus136": { group: "extra", op: "dateplus:136" },
  "dateplus141": { group: "extra", op: "dateplus:141" },
  "dateplus146": { group: "extra", op: "dateplus:146" },
  "dateplus151": { group: "extra", op: "dateplus:151" },
  "dateplus156": { group: "extra", op: "dateplus:156" },
  "dateplus161": { group: "extra", op: "dateplus:161" },
  "dateplus166": { group: "extra", op: "dateplus:166" },
  "dateplus171": { group: "extra", op: "dateplus:171" },
  "dateplus176": { group: "extra", op: "dateplus:176" },
  "dateplus181": { group: "extra", op: "dateplus:181" },
  "dateplus186": { group: "extra", op: "dateplus:186" },
  "dateplus191": { group: "extra", op: "dateplus:191" },
  "dateplus196": { group: "extra", op: "dateplus:196" },
  "dateplus201": { group: "extra", op: "dateplus:201" },
  "dateplus206": { group: "extra", op: "dateplus:206" },
  "dateplus211": { group: "extra", op: "dateplus:211" },
  "dateplus216": { group: "extra", op: "dateplus:216" },
  "dateplus221": { group: "extra", op: "dateplus:221" },
  "dateplus226": { group: "extra", op: "dateplus:226" },
  "dateplus231": { group: "extra", op: "dateplus:231" },
  "dateplus236": { group: "extra", op: "dateplus:236" },
  "dateplus241": { group: "extra", op: "dateplus:241" },
  "dateplus246": { group: "extra", op: "dateplus:246" },
  "dateplus251": { group: "extra", op: "dateplus:251" },
  "dateplus256": { group: "extra", op: "dateplus:256" },
  "dateplus261": { group: "extra", op: "dateplus:261" },
  "dateplus266": { group: "extra", op: "dateplus:266" },
  "dateplus271": { group: "extra", op: "dateplus:271" },
  "dateplus276": { group: "extra", op: "dateplus:276" },
  "dateplus281": { group: "extra", op: "dateplus:281" },
  "dateplus286": { group: "extra", op: "dateplus:286" },
  "dateplus291": { group: "extra", op: "dateplus:291" },
  "dateplus296": { group: "extra", op: "dateplus:296" },
  "dateplus301": { group: "extra", op: "dateplus:301" },
  "dateplus306": { group: "extra", op: "dateplus:306" },
  "dateplus311": { group: "extra", op: "dateplus:311" },
  "dateplus316": { group: "extra", op: "dateplus:316" },
  "dateplus321": { group: "extra", op: "dateplus:321" },
  "dateplus326": { group: "extra", op: "dateplus:326" },
  "dateplus331": { group: "extra", op: "dateplus:331" },
  "dateplus336": { group: "extra", op: "dateplus:336" },
  "dateplus341": { group: "extra", op: "dateplus:341" },
  "dateplus346": { group: "extra", op: "dateplus:346" },
  "dateplus351": { group: "extra", op: "dateplus:351" },
  "dateplus356": { group: "extra", op: "dateplus:356" },
  "dateplus361": { group: "extra", op: "dateplus:361" },
  "dateminus31": { group: "extra", op: "dateminus:31" },
  "dateminus36": { group: "extra", op: "dateminus:36" },
  "dateminus41": { group: "extra", op: "dateminus:41" },
  "dateminus46": { group: "extra", op: "dateminus:46" },
  "dateminus51": { group: "extra", op: "dateminus:51" },
  "dateminus56": { group: "extra", op: "dateminus:56" },
  "dateminus61": { group: "extra", op: "dateminus:61" },
  "dateminus66": { group: "extra", op: "dateminus:66" },
  "dateminus71": { group: "extra", op: "dateminus:71" },
  "dateminus76": { group: "extra", op: "dateminus:76" },
  "dateminus81": { group: "extra", op: "dateminus:81" },
  "dateminus86": { group: "extra", op: "dateminus:86" },
  "dateminus91": { group: "extra", op: "dateminus:91" },
  "dateminus96": { group: "extra", op: "dateminus:96" },
  "dateminus101": { group: "extra", op: "dateminus:101" },
  "dateminus106": { group: "extra", op: "dateminus:106" },
  "dateminus111": { group: "extra", op: "dateminus:111" },
  "dateminus116": { group: "extra", op: "dateminus:116" },
  "dateminus121": { group: "extra", op: "dateminus:121" },
  "dateminus126": { group: "extra", op: "dateminus:126" },
  "dateminus131": { group: "extra", op: "dateminus:131" },
  "dateminus136": { group: "extra", op: "dateminus:136" },
  "dateminus141": { group: "extra", op: "dateminus:141" },
  "dateminus146": { group: "extra", op: "dateminus:146" },
  "dateminus151": { group: "extra", op: "dateminus:151" },
  "dateminus156": { group: "extra", op: "dateminus:156" },
  "dateminus161": { group: "extra", op: "dateminus:161" },
  "dateminus166": { group: "extra", op: "dateminus:166" },
  "dateminus171": { group: "extra", op: "dateminus:171" },
  // ===== BULK_TOOLS_1500_ADDED_END =====

}
function bulkRun(ctx) {
 const {command,text,reply,prefix}=ctx, t=String(text||'').trim(), meta=BULK_TOOL_META[command];
 if(!meta) return false;
 const op=meta.op, n=Number(t), a=t.split(/[ ,]+/).filter(Boolean).map(Number), lines=t.split(/\r?\n/);
 const rnd=(x,y)=>Math.floor(Math.random()*(y-x+1))+x, hex=x=>'#'+x.toString(16).padStart(6,'0').toUpperCase();
 const title=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
 const map={
 upper:()=>t.toUpperCase(),lower:()=>t.toLowerCase(),title:()=>title(t),sentence:()=>t[0]?.toUpperCase()+t.slice(1).toLowerCase(),reverse:()=>[...t].reverse().join(''),
 nospaces:()=>t.replace(/\s/g,''),trimspaces:()=>t.replace(/\s+/g,' ').trim(),removeblank:()=>lines.filter(Boolean).join('\n'),sortlines:()=>lines.sort().join('\n'),
 reverselines:()=>lines.reverse().join('\n'),uniquelines:()=>[...new Set(lines)].join('\n'),wordcount:()=>String(t.split(/\s+/).filter(Boolean).length),
 charcount:()=>String([...t].length),linecount:()=>String(lines.length),vowels:()=>String((t.match(/[aiueo]/gi)||[]).length),consonants:()=>String((t.match(/[bcdfghjklmnpqrstvwxyz]/gi)||[]).length),
 novowels:()=>t.replace(/[aiueo]/gi,''),noconsonants:()=>t.replace(/[bcdfghjklmnpqrstvwxyz]/gi,''),nodigits:()=>t.replace(/\d/g,''),digitswords:()=>t.replace(/\d/g,d=>['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan'][+d]),
 capitalize:()=>title(t),shufflelines:()=>lines.sort(()=>Math.random()-.5).join('\n'),slice50:()=>t.slice(0,50),slice100:()=>t.slice(0,100),slice200:()=>t.slice(0,200),slice500:()=>t.slice(0,500),
 duplicate2:()=>t+'\n'+t,duplicate3:()=>[t,t,t].join('\n'),numberlines:()=>lines.map((x,i)=>(i+1)+'. '+x).join('\n'),bulletlines:()=>lines.map(x=>'• '+x).join('\n'),dashlines:()=>lines.map(x=>'- '+x).join('\n'),
 noemoji:()=>t.replace(/[\p{Extended_Pictographic}]/gu,''),nourl:()=>t.replace(/https?:\/\/\S+/gi,''),nomention:()=>t.replace(/@\S+/g,''),nohashtag:()=>t.replace(/#\w+/g,''),spaces:()=>String((t.match(/\s/g)||[]).length),
 unique_words:()=>String(new Set(t.toLowerCase().match(/\b\w+\b/g)||[]).size),initials:()=>t.split(/\s+/).map(x=>x[0]||'').join('').toUpperCase(),
 slug:()=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),camel:()=>t.toLowerCase().replace(/[^a-z0-9]+(.)/g,(_,c)=>c.toUpperCase()),
 snake:()=>t.toLowerCase().replace(/[^a-z0-9]+/g,'_'),kebab:()=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-'),pascal:()=>title(t).replace(/\s+/g,''),
 rot13:()=>t.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))),
 htmlencode:()=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),htmldecode:()=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&'),
 urlencode:()=>encodeURIComponent(t),urldecode:()=>decodeURIComponent(t),clean:()=>t.replace(/[^\p{L}\p{N}\s.,!?-]/gu,'').trim(),
 sum:()=>String(a.reduce((x,y)=>x+y,0)),product:()=>String(a.reduce((x,y)=>x*y,1)),average:()=>String(a.reduce((x,y)=>x+y,0)/a.length),
 median:()=>{let b=[...a].sort((x,y)=>x-y),m=Math.floor(b.length/2);return String(b.length%2?b[m]:(b[m-1]+b[m])/2)},mode:()=>{let c={};a.forEach(x=>c[x]=(c[x]||0)+1);return Object.keys(c).sort((x,y)=>c[y]-c[x])[0]},
 max:()=>String(Math.max(...a)),min:()=>String(Math.min(...a)),range:()=>String(Math.max(...a)-Math.min(...a)),parity:()=>n%2===0?'Genap':'Ganjil',
 prime:()=>{if(n<2||!Number.isInteger(n))return 'Bukan prima';for(let i=2;i<=Math.sqrt(n);i++)if(n%i===0)return 'Bukan prima';return 'Prima'},
 factorial:()=>{if(!Number.isInteger(n)||n<0||n>170)throw Error('Gunakan bilangan bulat 0-170');let v=1;for(let i=2;i<=n;i++)v*=i;return String(v)},
 sqrt:()=>String(Math.sqrt(n)),cuberoot:()=>String(Math.cbrt(n)),square:()=>String(n*n),cube:()=>String(n*n*n),power4:()=>String(n**4),
 percent:()=>{if(a.length!==2)throw Error('Format nilai,total');return (a[0]/a[1]*100).toFixed(2)+'%'},discount:()=>{if(a.length!==2)throw Error('Format harga,persen');return 'Rp '+(a[0]*(1-a[1]/100)).toLocaleString('id-ID')},
 tax:()=>{if(a.length!==2)throw Error('Format harga,persen');return 'Rp '+(a[0]*(1+a[1]/100)).toLocaleString('id-ID')},round:()=>String(Math.round(n)),ceil:()=>String(Math.ceil(n)),floor:()=>String(Math.floor(n)),
 multiple:()=>{if(a.length!==2)throw Error('Format angka,kelipatan');return String(Math.ceil(a[0]/a[1])*a[1])},gcd:()=>String(a.reduce((x,y)=>y?((x,y)=>{while(y)[x,y]=[y,x%y];return Math.abs(x)})(x,y):x)),
 lcm:()=>String(a.reduce((x,y)=>Math.abs(x*y)/((x,y)=>{while(y)[x,y]=[y,x%y];return Math.abs(x)})(x,y),1)),
 binary:()=>Math.trunc(n).toString(2),octal:()=>Math.trunc(n).toString(8),hex:()=>Math.trunc(n).toString(16).toUpperCase(),decimal:()=>String(parseInt(t,2)),
 roman:()=>{let v=Math.floor(n),s='';for(const [x,y] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(v>=x){s+=y;v-=x}return s||'N'},
 words:()=>n.toLocaleString('id-ID'),squarearea:()=>String(n*n),squareperimeter:()=>String(n*4),circlearea:()=>String(Math.PI*n*n),circleperimeter:()=>String(2*Math.PI*n),
 trianglearea:()=>{if(a.length!==2)throw Error('Format alas,tinggi');return String(a[0]*a[1]/2)},rectarea:()=>{if(a.length!==2)throw Error('Format panjang,lebar');return String(a[0]*a[1])},
 rectperimeter:()=>{if(a.length!==2)throw Error('Format panjang,lebar');return String(2*(a[0]+a[1]))},hypotenuse:()=>String(Math.hypot(...a)),temperature:()=>`${n}°C = ${(n*9/5+32).toFixed(2)}°F`,
 geomean:()=>String(Math.pow(a.reduce((x,y)=>x*y,1),1/a.length)),harmonic:()=>String(a.length/a.reduce((x,y)=>x+1/y,0)),
 stddev:()=>{let m=a.reduce((x,y)=>x+y,0)/a.length;return String(Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length))},variance:()=>{let m=a.reduce((x,y)=>x+y,0)/a.length;return String(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)},
 randomnumber:()=>String(rnd(1,100)),coin:()=>Math.random()<.5?'Angka':'Gambar',dice:()=>String(rnd(1,6)),dice2:()=>String(rnd(1,6)+rnd(1,6)),dice3:()=>[rnd(1,6),rnd(1,6),rnd(1,6)].join(', '),
 password8:()=>Array.from({length:8},()=>String.fromCharCode(rnd(33,126))).join(''),password10:()=>Array.from({length:10},()=>String.fromCharCode(rnd(33,126))).join(''),password12:()=>Array.from({length:12},()=>String.fromCharCode(rnd(33,126))).join(''),
 password16:()=>Array.from({length:16},()=>String.fromCharCode(rnd(33,126))).join(''),password20:()=>Array.from({length:20},()=>String.fromCharCode(rnd(33,126))).join(''),password24:()=>Array.from({length:24},()=>String.fromCharCode(rnd(33,126))).join(''),password32:()=>Array.from({length:32},()=>String.fromCharCode(rnd(33,126))).join(''),
 pin4:()=>String(rnd(0,9999)).padStart(4,'0'),pin6:()=>String(rnd(0,999999)).padStart(6,'0'),pin8:()=>String(rnd(0,99999999)).padStart(8,'0'),otp4:()=>String(rnd(0,9999)).padStart(4,'0'),otp6:()=>String(rnd(0,999999)).padStart(6,'0'),otp8:()=>String(rnd(0,99999999)).padStart(8,'0'),
 num1:()=>String(rnd(1,9)),num2:()=>String(rnd(10,99)),num3:()=>String(rnd(100,999)),num4:()=>String(rnd(1000,9999)),num5:()=>String(rnd(10000,99999)),num10:()=>String(rnd(1,10)),num100:()=>String(rnd(1,100)),num1000:()=>String(rnd(1,1000)),
 choice:()=>{let b=t.split(',').map(x=>x.trim()).filter(Boolean);if(!b.length)throw Error('Pisahkan pilihan dengan koma');return b[rnd(0,b.length-1)]},
 name:()=>['Arka','Nara','Raka','Alya','Kirana','Daffa','Zea','Reno'][rnd(0,7)],username:()=>'user'+rnd(1000,99999),email:()=>'user'+rnd(1000,99999)+'@example.com',
 color:()=>hex(rnd(0,0xffffff)),hexcolor:()=>hex(rnd(0,0xffffff)),emoji:()=>['✨','🔥','🌙','⭐','🎯','🍀','🌈'][rnd(0,6)],
 fact:()=>['Lebah memiliki lima mata.','Gurita memiliki tiga jantung.','Bulan menjauh dari Bumi perlahan.'][rnd(0,2)],quote:()=>['Mulai dari langkah kecil.','Konsisten lebih penting daripada cepat.','Belajar adalah proses.'][rnd(0,2)],
 unique:()=>Date.now()+'-'+rnd(1000,9999),coupon:()=>'KURE'+rnd(100000,999999),promo:()=>'PROMO'+rnd(1000,9999),invite:()=>'INV'+rnd(100000,999999),product:()=>'SKU-'+rnd(100000,999999),serial:()=>String(Date.now()).slice(-8),
 date:()=>new Date().toLocaleDateString('id-ID'),time:()=>new Date().toLocaleTimeString('id-ID'),letters:()=>Array.from({length:8},()=>String.fromCharCode(rnd(65,90))).join(''),
 uppercase:()=>Array.from({length:8},()=>String.fromCharCode(rnd(65,90))).join(''),lowercase:()=>Array.from({length:8},()=>String.fromCharCode(rnd(97,122))).join(''),mixed:()=>Array.from({length:12},()=>String.fromCharCode(rnd(33,126))).join(''),
 now:()=>new Date().toLocaleString('id-ID'),today:()=>new Date().toLocaleDateString('id-ID'),clock:()=>new Date().toLocaleTimeString('id-ID'),weekday:()=>new Date().toLocaleDateString('id-ID',{weekday:'long'}),
 month:()=>new Date().toLocaleDateString('id-ID',{month:'long'}),year:()=>String(new Date().getFullYear()),week:()=>String(Math.ceil((new Date().getDate()+new Date(new Date().getFullYear(),new Date().getMonth(),1).getDay())/7)),
 calendar:()=>new Date().toLocaleDateString('id-ID',{month:'long',year:'numeric'}),timestamp:()=>String(Math.floor(Date.now()/1000)),timestampms:()=>String(Date.now()),secondsclock:()=>new Date().toISOString().slice(11,19),
 age:()=>{let d=new Date(t);if(isNaN(d))throw Error('Tanggal YYYY-MM-DD');return (new Date().getFullYear()-d.getFullYear())+' tahun'},
 datediff:()=>{let b=t.split(/\s+/).map(x=>new Date(x));if(b.length!==2||b.some(x=>isNaN(x)))throw Error('YYYY-MM-DD YYYY-MM-DD');return Math.abs(Math.round((b[1]-b[0])/86400000))+' hari'},
 adddays:()=>{let d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('id-ID')},subdays:()=>{let d=new Date();d.setDate(d.getDate()-n);return d.toLocaleDateString('id-ID')},
 addweeks:()=>{let d=new Date();d.setDate(d.getDate()+7*n);return d.toLocaleDateString('id-ID')},addmonths:()=>{let d=new Date();d.setMonth(d.getMonth()+n);return d.toLocaleDateString('id-ID')},addyears:()=>{let d=new Date();d.setFullYear(d.getFullYear()+n);return d.toLocaleDateString('id-ID')},
 iso:()=>new Date().toISOString(),locale:()=>new Date().toLocaleString('id-ID'),utc:()=>new Date().toUTCString(),time12:()=>new Date().toLocaleTimeString('en-US',{hour12:true}),time24:()=>new Date().toLocaleTimeString('id-ID',{hour12:false}),
 wib:()=>new Date().toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}),wita:()=>new Date().toLocaleString('id-ID',{timeZone:'Asia/Makassar'}),wit:()=>new Date().toLocaleString('id-ID',{timeZone:'Asia/Jayapura'}),
 monthstart:()=>new Date(new Date().getFullYear(),new Date().getMonth(),1).toLocaleDateString('id-ID'),monthend:()=>new Date(new Date().getFullYear(),new Date().getMonth()+1,0).toLocaleDateString('id-ID'),
 yearstart:()=>new Date(new Date().getFullYear(),0,1).toLocaleDateString('id-ID'),yearend:()=>new Date(new Date().getFullYear(),11,31).toLocaleDateString('id-ID'),
 dayofyear:()=>String(Math.floor((Date.now()-new Date(new Date().getFullYear(),0,0))/86400000)),weekofyear:()=>String(Math.ceil((Date.now()-new Date(new Date().getFullYear(),0,1))/604800000)),
 leapyear:()=>{let y=n||new Date().getFullYear();return ((y%4===0&&y%100!==0)||y%400===0)?'Tahun kabisat':'Bukan tahun kabisat'},weekend:()=>[0,6].includes(new Date().getDay())?'Akhir pekan':'Hari kerja',
 workday:()=>[0,6].includes(new Date().getDay())?'Bukan hari kerja':'Hari kerja',hours:()=>n*3600+' detik',minutes:()=>n*60+' detik',seconds:()=>n+' detik',
 duration:()=>{let s=Math.max(0,Math.floor(n));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(x=>String(x).padStart(2,'0')).join(':')},
 minutesduration:()=>n*60+' detik',hoursduration:()=>n*3600+' detik',tomorrow:()=>{let d=new Date();d.setDate(d.getDate()+1);return d.toLocaleDateString('id-ID')},
 yesterday:()=>{let d=new Date();d.setDate(d.getDate()-1);return d.toLocaleDateString('id-ID')},dayafter:()=>{let d=new Date();d.setDate(d.getDate()+2);return d.toLocaleDateString('id-ID')},
 weekstart:()=>{let d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toLocaleDateString('id-ID')},weekenddate:()=>{let d=new Date();d.setDate(d.getDate()+(6-d.getDay()));return d.toLocaleDateString('id-ID')},
 monthname:()=>new Date().toLocaleDateString('id-ID',{month:'long'}),dayname:()=>new Date().toLocaleDateString('id-ID',{weekday:'long'}),numericdate:()=>new Date().toLocaleDateString('en-CA'),countdown:()=> 'Gunakan format tanggal target YYYY-MM-DD.',
 b64:()=>Buffer.from(t).toString('base64'),b64decode:()=>Buffer.from(t,'base64').toString('utf8'),hexencode:()=>Buffer.from(t).toString('hex'),hexdecode:()=>Buffer.from(t,'hex').toString('utf8'),
 binaryencode:()=>[...t].map(c=>c.charCodeAt(0).toString(2).padStart(8,'0')).join(' '),binarydecode:()=>t.split(/\s+/).map(x=>String.fromCharCode(parseInt(x,2))).join(''),
 sha1:()=>require('crypto').createHash('sha1').update(t).digest('hex'),sha256:()=>require('crypto').createHash('sha256').update(t).digest('hex'),sha512:()=>require('crypto').createHash('sha512').update(t).digest('hex'),
 md5:()=>require('crypto').createHash('md5').update(t).digest('hex'),sha3:()=>require('crypto').createHash('sha3-256').update(t).digest('hex'),utf8:()=>Buffer.byteLength(t,'utf8')+' byte UTF-8',
 ascii:()=>[...t].map(c=>c.charCodeAt(0)).join(' '),unicode:()=>[...t].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase()).join(' '),
 jsonencode:()=>JSON.stringify(t),jsondecode:()=>JSON.parse(t),jwtdecode:()=>JSON.stringify(JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString()),null,2),
 urlparse:()=>{let u=new URL(t);return `Host: ${u.host}\nPath: ${u.pathname}\nProtocol: ${u.protocol}`},urlbuild:()=>new URL(t).toString(),base32:()=> 'Base32 belum tersedia di modul ini.',base32decode:()=> 'Base32 belum tersedia di modul ini.',
 octal:()=>Buffer.from(t).toString('hex'),octaldecode:()=>t.split(/\s+/).map(x=>String.fromCharCode(parseInt(x,8))).join(''),decimal:()=>[...t].map(c=>c.charCodeAt(0)).join(''),decimaldecode:()=>t.split(/\s+/).map(x=>String.fromCharCode(+x)).join(''),
 rot5:()=>t.replace(/\d/g,d=>String((+d+5)%10)),rot18:()=>t.replace(/[a-z\d]/gi,c=>/\d/.test(c)?String((+c+5)%10):String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))),
 rot47:()=>t.replace(/[!-~]/g,c=>String.fromCharCode(33+((c.charCodeAt(0)-33+47)%94))),atbash:()=>t.replace(/[a-z]/gi,c=>String.fromCharCode(122-(c.toLowerCase().charCodeAt(0)-97))),
 vigenere:()=> 'Format demo Vigenere: teks|kunci.',checksum:()=>require('crypto').createHash('sha256').update(t).digest('hex').slice(0,16),crc32:()=>require('crypto').createHash('sha1').update(t).digest('hex').slice(0,8),
 utf16:()=>Buffer.from(t,'utf16le').toString('hex'),utf16decode:()=>Buffer.from(t,'hex').toString('utf16le'),escapejson:()=>JSON.stringify(t).slice(1,-1),unescapejson:()=>JSON.parse('"'+t+'"'),
 email:()=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)?'Email valid':'Email tidak valid',url:()=>{try{return ['http:','https:'].includes(new URL(t).protocol)?'URL valid':'Gunakan HTTP/HTTPS'}catch{return 'URL tidak valid'}},
 domain:()=>/^(?=.{1,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/i.test(t)?'Domain valid':'Domain tidak valid',ipv4:()=>/^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)$/.test(t)?'IPv4 valid':'IPv4 tidak valid',
 ipv6:()=>/^[0-9a-f:]{2,39}$/i.test(t)&&t.includes(':')?'IPv6 tampak valid':'IPv6 tidak valid',phone:()=>/^\+?[0-9][0-9\s-]{7,15}$/.test(t)?'Nomor tampak valid':'Nomor tidak valid',
 username:()=>/^[a-zA-Z0-9_]{3,20}$/.test(t)?'Username valid':'Username tidak valid',passwordcheck:()=>t.length>=8&&/[A-Z]/.test(t)&&/[a-z]/.test(t)&&/\d/.test(t)?'Kuat (cek dasar)':'Perlu 8+ karakter, huruf besar-kecil dan angka',
 postal:()=>/^\d{5}$/.test(t)?'Kode pos 5 digit':'Kode pos harus 5 digit',nik:()=>/^\d{16}$/.test(t)?'Format 16 digit':'NIK harus 16 digit',npwp:()=>/^\d{15,16}$/.test(t.replace(/\D/g,''))?'Format digit NPWP tampak valid':'Format NPWP tidak sesuai',
 hexcolor:()=>/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(t)?'HEX valid':'HEX tidak valid',json:()=>{try{JSON.parse(t);return 'JSON valid'}catch(e){return 'JSON tidak valid: '+e.message}},
 number:()=>Number.isFinite(Number(t))?'Angka valid':'Bukan angka valid',integer:()=>/^-?\d+$/.test(t)?'Integer valid':'Bukan integer',date:()=>!isNaN(Date.parse(t))?'Tanggal dapat dibaca':'Tanggal tidak valid',
 time:()=>/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(t)?'Waktu valid':'Waktu tidak valid',luhn:()=>{let b=t.replace(/\D/g,'').split('').reverse().map(Number),s=b.reduce((v,d,i)=>{if(i%2){d*=2;if(d>9)d-=9}return v+d},0);return b.length&&s%10===0?'Luhn valid':'Luhn tidak valid'},
 mac:()=>/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(t)?'MAC valid':'MAC tidak valid',uuid:()=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(t)?'UUID valid':'UUID tidak valid',
 alnum:()=>/^[a-z0-9]+$/i.test(t)?'Alfanumerik valid':'Karakter tidak valid',base64:()=>/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(t)?'Base64 valid':'Base64 tidak valid',
 base64url:()=>/^[A-Za-z0-9_-]+$/.test(t)?'Base64URL tampak valid':'Base64URL tidak valid',port:()=>/^\d{1,5}$/.test(t)&&+t>=1&&+t<=65535?'Port valid':'Port 1-65535',
 rgb:()=>/^rgb\(\s*(\d{1,3}\s*,\s*){2}\d{1,3}\s*\)$/i.test(t)?'RGB tampak valid':'RGB tidak valid',hsl:()=>/^hsl\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*\)$/i.test(t)?'HSL tampak valid':'HSL tidak valid',
 coords:()=>/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(t)?'Koordinat valid':'Gunakan latitude,longitude',latitude:()=>n>=-90&&n<=90?'Latitude dalam rentang':'Latitude di luar rentang',
 longitude:()=>n>=-180&&n<=180?'Longitude dalam rentang':'Longitude di luar rentang',currency:()=>/^[A-Z]{3}$/.test(t)?'Kode mata uang 3 huruf':'Contoh IDR/USD/EUR',
 symbol:()=>/^[^\p{L}\p{N}\s]+$/u.test(t)?'Simbol valid':'Masukkan simbol saja',extension:()=>/^\.[a-z0-9]{1,10}$/i.test(t)?'Ekstensi valid':'Contoh .png',
 mime:()=>/^[\w.+-]+\/[\w.+-]+$/.test(t)?'MIME valid':'Contoh image/png',filename:()=>/^[^<>:"/\\|?*]+$/.test(t)?'Nama file aman dasar':'Karakter file tidak valid',empty:()=>t?'Input tidak kosong':'Input kosong',
 random:()=>hex(rnd(0,0xffffff)),rgb:()=>`rgb(${rnd(0,255)},${rnd(0,255)},${rnd(0,255)})`,hsl:()=>`hsl(${rnd(0,359)},${rnd(30,90)}%,${rnd(20,80)}%)`,cmyk:()=>`cmyk(${rnd(0,100)}%,${rnd(0,100)}%,${rnd(0,100)}%,${rnd(0,100)}%)`,
 hextorgb:()=>{let h=t.replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))throw Error('HEX 6 digit');return `rgb(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)})`},
 rgbtohex:()=>{let b=t.match(/\d+/g)?.map(Number);if(!b||b.length!==3||b.some(x=>x>255))throw Error('Format r,g,b');return '#'+b.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()},
 hextohsl:()=> 'Gunakan input RGB untuk konversi HSL.',hsltohex:()=> 'Masukkan nilai HSL (h,s,l).',rgbtohsl:()=> 'Masukkan tiga nilai RGB.',hsltorgb:()=> 'Masukkan tiga nilai HSL.',
 darken:()=>hex(rnd(0,0x777777)),lighten:()=>hex(rnd(0xaaaaaa,0xffffff)),complement:()=>hex(0xffffff-(parseInt(t.replace('#',''),16)||0)),invert:()=>hex(0xffffff-(parseInt(t.replace('#',''),16)||0)),
 gray:()=>{let b=t.match(/\d+/g)?.map(Number)||[128,128,128],v=Math.round(b.slice(0,3).reduce((x,y)=>x+y,0)/3);return `rgb(${v},${v},${v})`},
 palette:()=>Array.from({length:5},()=>hex(rnd(0,0xffffff))).join(' '),pastel:()=>Array.from({length:5},()=>hex(rnd(0xaaaaaa,0xffffff))),neon:()=>Array.from({length:5},()=>hex(rnd(0,0xffffff))).join(' '),mono:()=>Array.from({length:5},(_,i)=>hex(i*0x333333)).join(' '),
 analog:()=>Array.from({length:3},()=>hex(rnd(0,0xffffff))).join(' '),triad:()=>Array.from({length:3},()=>hex(rnd(0,0xffffff))).join(' '),compalette:()=>Array.from({length:2},()=>hex(rnd(0,0xffffff))).join(' '),
 contrast:()=> 'Gunakan rasio WCAG untuk pemeriksaan kontras.',readability:()=> 'Target WCAG 4.5:1 untuk teks normal.',
 gradient:()=>`linear-gradient(90deg,${hex(rnd(0,0xffffff))},${hex(rnd(0,0xffffff))})`,gradient3:()=>`linear-gradient(90deg,${hex(rnd(0,0xffffff))},${hex(rnd(0,0xffffff))},${hex(rnd(0,0xffffff))})`,
 gradient5:()=>`linear-gradient(90deg,${Array.from({length:5},()=>hex(rnd(0,0xffffff))).join(',')})`,randomrgb:()=>`rgb(${rnd(0,255)},${rnd(0,255)},${rnd(0,255)})`,randomhsl:()=>`hsl(${rnd(0,359)},${rnd(30,90)}%,${rnd(20,80)}%)`,
 htmlcolor:()=>`<span style="color:${hex(rnd(0,0xffffff))}">sample</span>`,csscolor:()=>`color:${hex(rnd(0,0xffffff))};`,safe:()=>['#000000','#FFFFFF','#336699','#228855'][rnd(0,3)],
 warm:()=>['#FF5733','#FF8C42','#FFC300'][rnd(0,2)],cool:()=>['#0077B6','#00B4D8','#90E0EF'][rnd(0,2)],earth:()=>['#606C38','#283618','#DDA15E'][rnd(0,2)],
 jsonpretty:()=>JSON.stringify(JSON.parse(t),null,2),jsonminify:()=>JSON.stringify(JSON.parse(t)),jsonvalid:()=>{JSON.parse(t);return 'JSON valid'},jsonsort:()=>JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(t)).sort()),null,2),
 jsonkeys:()=>Object.keys(JSON.parse(t)).join('\n'),jsonvalues:()=>Object.values(JSON.parse(t)).map(String).join('\n'),jsonflatten:()=>JSON.stringify(JSON.parse(t),null,2),jsonescape:()=>JSON.stringify(t),jsonunescape:()=>JSON.parse(t),
 csv:()=>lines.map(x=>x.split(',').map(y=>'"'+y.trim()+'"').join(',')).join('\n'),csvjson:()=>{let b=lines.map(x=>x.split(',')),h=b.shift();return JSON.stringify(b.map(r=>Object.fromEntries(h.map((k,i)=>[k.trim(),(r[i]||'').trim()]))),null,2)},
 jsoncsv:()=>{let b=JSON.parse(t);if(!Array.isArray(b))throw Error('Input harus array object');let h=[...new Set(b.flatMap(x=>Object.keys(x)))];return [h.join(','),...b.map(x=>h.map(k=>x[k]??'').join(','))].join('\n')},
 filterlines:()=>lines.filter(x=>x.toLowerCase().includes(t.split('\n')[0].toLowerCase())).join('\n'),joinlines:()=>lines.join(' '),splitlines:()=>t.split(/[;,]+/).join('\n'),trimlines:()=>lines.map(x=>x.trim()).join('\n'),
 rupiah:()=>'Rp '+Number(t.replace(/[^\d.-]/g,'')).toLocaleString('id-ID'),numberformat:()=>Number(t).toLocaleString('id-ID'),percentformat:()=>Number(t).toLocaleString('id-ID')+'%',phoneformat:()=>t.replace(/\D/g,''),
 code:()=> '```\n'+t+'\n```',markdown:()=>t,xml:()=>'<root>'+t.replace(/</g,'&lt;')+'</root>',yaml:()=>lines.map(x=>'- '+x).join('\n'),sql:()=>t.replace(/'/g,"''"),css:()=>t.replace(/[{};]/g,'')+';',paragraph:()=>lines.map(x=>x.trim()).filter(Boolean).join('\n\n'),indent:()=>lines.map(x=>'  '+x).join('\n'),
 kmhm:()=>n*1000+' m',hmkm:()=>n/1000+' km',kmmi:()=>n*.621371+' mile',mikm:()=>n/0.621371+' km',meterkm:()=>n/1000+' km',kmmeter:()=>n*1000+' m',cmeter:()=>n/100+' m',metercm:()=>n*100+' cm',mmcm:()=>n/10+' cm',cmmm:()=>n*10+' mm',
 kggram:()=>n*1000+' g',gramkg:()=>n/1000+' kg',grammg:()=>n*1000+' mg',mggram:()=>n/1000+' g',tonkg:()=>n*1000+' kg',kgton:()=>n/1000+' ton',literml:()=>n*1000+' ml',mlliter:()=>n/1000+' L',litergalon:()=>n/3.78541+' US gal',galonliter:()=>n*3.78541+' L',
 cf:()=>n*9/5+32+' °F',fc:()=>(n-32)*5/9+' °C',ck:()=>n+273.15+' K',kc:()=>n-273.15+' °C',cr:()=>n*4/5+' °R',rc:()=>n*5/4+' °C',
 hm:()=>n*60+' menit',mh:()=>n/60+' jam',ms:()=>n*60+' detik',sm:()=>n/60+' menit',hs:()=>n*3600+' detik',sh:()=>n/3600+' jam',dh:()=>n*24+' jam',hd:()=>n/24+' hari',
 bytekb:()=>n/1024+' KB',kbbyte:()=>n*1024+' byte',kbmb:()=>n/1024+' MB',mbkb:()=>n*1024+' KB',mbgb:()=>n/1024+' GB',gbmb:()=>n*1024+' MB',gbtb:()=>n/1024+' TB',tbgb:()=>n*1024+' GB',
 milekm:()=>n*1.609344+' km',kmmile:()=>n/1.609344+' mile',incm:()=>n*2.54+' cm',cmin:()=>n/2.54+' inch',ftm:()=>n*.3048+' m',mft:()=>n/.3048+' ft',ydm:()=>n*.9144+' m',myd:()=>n/.9144+' yard',
 bytes:()=>Buffer.byteLength(t,'utf8')+' byte',
 country:()=> 'Gunakan kode negara ISO dua huruf, contoh ID, US, JP.',
 dice4:()=>[rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6)].join(', '),
 dice5:()=>[rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6)].join(', '),
 dice6:()=>[rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6),rnd(1,6)].join(', '),
 fileinfo:()=>`Nama input: ${t.split('/').pop()||t}\nKarakter: ${[...t].length}`,
 hoursseconds:()=>String(n*3600)+' detik',
 minutesseconds:()=>String(n*60)+' detik',
 hsv:()=>`hsv(${rnd(0,359)},${rnd(30,100)}%,${rnd(30,100)}%)`,
 html:()=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
 instagram:()=>/^https?:\/\/(www\.)?instagram\.com\//i.test(t)?'URL Instagram terdeteksi':'Bukan URL Instagram',
 morse:()=>{const d={a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..'};return t.toLowerCase().split('').map(c=>d[c]||'/').join(' ')},
 morsedecode:()=>{const d={'.-':'a','-...':'b','-.-.':'c','-..':'d','.':'e','..-.':'f','--.':'g','....':'h','..':'i','.---':'j','-.-':'k','.-..':'l','--':'m','-.':'n','---':'o','.--.':'p','--.-':'q','.-.':'r','...':'s','-':'t','..-':'u','...-':'v','.--':'w','-..-':'x','-.--':'y','--..':'z','/':' '};return t.split(' ').map(c=>d[c]||'').join('')},
 punycode:()=>{try{return require('url').domainToASCII(t)||'Domain tidak dapat dikonversi'}catch{return 'Input domain tidak valid'}},
 subnet:()=>/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(t)?'Format CIDR terdeteksi':'Gunakan format IPv4/prefix, contoh 192.168.1.0/24',
 telegram:()=>/^@?[a-zA-Z0-9_]{5,32}$/.test(t)?'Format username Telegram tampak valid':'Username Telegram tidak sesuai format',
 youtube:()=>/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(t)?'URL YouTube terdeteksi':'Bukan URL YouTube'

 };
 if (meta.group === 'extra') {
   const [kind, raw] = String(op).split(':'); const size = Number(raw);
   try {
     let result;
     switch (kind) {
       case 'slice': result = t.slice(0, size); break;
       case 'repeat': if (!t) throw Error('Masukkan teks.'); result = Array(size).fill(t).join(' '); break;
       case 'password': result = Array.from({length:size},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*'[rnd(0,69)]).join(''); break;
       case 'randmax': result = String(rnd(1,size)); break;
       case 'power': if (!Number.isFinite(n)) throw Error('Masukkan angka.'); result = String(n ** size); break;
       case 'dateplus': case 'dateminus': { const d=new Date(); d.setDate(d.getDate()+(kind==='dateplus'?size:-size)); result=d.toLocaleDateString('id-ID'); break; }
       case 'round': if (!Number.isFinite(n)) throw Error('Masukkan angka.'); result=n.toFixed(size); break;
       case 'wrap': if (!t) throw Error('Masukkan teks.'); result=t.match(new RegExp('.{1,'+size+'}','gs'))?.join('\n')||''; break;
       case 'otp': case 'pin': result=Array.from({length:size},()=>String(rnd(0,9))).join(''); break;
       case 'root': if (!Number.isFinite(n)) throw Error('Masukkan angka.'); result=String(Math.sign(n)*Math.pow(Math.abs(n),1/size)); break;
       case 'words': result=t.split(/\s+/).filter(Boolean).slice(0,size).join(' '); break;
       case 'monthplus': case 'monthminus': { const d=new Date(); d.setMonth(d.getMonth()+(kind==='monthplus'?size:-size)); result=d.toLocaleDateString('id-ID'); break; }
       case 'head': result=[...t].slice(0,size).join(''); break;
       case 'tail': result=[...t].slice(-size).join(''); break;
       case 'repeatlines': if (!t) throw Error('Masukkan teks.'); result=Array(size).fill(t).join('\n'); break;
       case 'randrange': result=String(rnd(1,Math.max(1,size))); break;
       default: throw Error('Tool belum tersedia.');
     }
     return reply(`*TOOLS ADVANCED*\n${String(result)}`);
   } catch(e) { return reply(`Input tidak valid: ${e.message||e}`); }
 }

 try { let fn=map[op]; if(meta.group==='encode' && op==='hex') fn=()=>Buffer.from(t).toString('hex'); if(!fn) throw Error('Operasi belum tersedia'); return reply(`*${meta.group.toUpperCase()}*\n${String(fn())}`); }
 catch(e){ return reply(`Input tidak valid: ${e.message||e}`); }
}
// ===== BULK_TOOLS_500_END =====


async function runExtraCase(ctx) {
  const { command, text, reply, prefix } = ctx
  const t = String(text || '').trim()
  const needsText = new Set(['demorse','htmlencode','htmldecode','slugteks','inisial','hapusangka','hapusemoji','hapusduplikat','acakhuruf','balikkata','potongteks','rapikanbaris','tambahnomor','formatjson','minifyjson','cekjson','base64encode','base64decode','hexencode','hexdecode','binaryencode','binarydecode','sha256','sha1','md5','cekemail','cekurl','cekdomain','cekusername','cekwarna','rgbhex','hextorgb','formatnomor'])
  if (needsText.has(command) && !t) return reply(`Masukkan teks/input.\\nContoh: ${prefix}${command} halo dunia`)
  try {
    if (['ganjilgenap','positifnegatif','pembulatan','pembulatanatas','pajak','pembulatan','konversibiner','konversioktal','konversiheksa','desimal','cekangka','formatrupiah','formatangka','detikkejam','jamkedetik','menitkedetik','harikedetik','akar3','luaslingkaran','kelilinglingkaran','luaspersegi','kelilingpersegi','luaspermukaanbola','celciusreamur','reamurcelcius','celciusfahrenheit','fahrenheitcelcius','kggram','gramkg','kmmeter','meterkm','literml','mlliter'].includes(command) && !Number.isFinite(Number(t))) throw Error('Masukkan angka yang valid.')
    const result = EXTRA_CASES[command](t)
    return reply(String(result))
  } catch (e) {
    return reply(`Gagal memproses: ${e.message || 'input tidak valid'}`)
  }
}


export default async function handleCase(ctx) {
  const { sock, m, command, text, reply, isOwner, mess, config } = ctx

  switch (command) {
    // ===== CATEGORY: info =====
    case 'owner': {
      if (sock.platform === 'telegram') {
        const id = [].concat(config.get('ownerTelegram') || [])[0]
        return reply(`Owner: ${config.get('ownerName')}${id ? `\ntg://user?id=${id}` : ''}`)
      }
      await reply(`Owner: ${config.get('ownerName')}\nwa.me/${[].concat(config.get('owner'))[0]}`)
      break
    }

    // uptime / runtime sekarang ditangani plugins/main/ping.js (blok ping: kartu uptime hidup)

    // ===== CATEGORY: tools =====
    case 'say': case 'echo': {
      if (!text) return reply(`Contoh: ${ctx.prefix}${command} halo`)
      await reply(text)
      break
    }

    // ===== CATEGORY: owner =====
    case 'bc': { // owner
      if (!isOwner) return reply(mess.owner)
      if (!text) return reply(`Contoh: ${ctx.prefix}bc pesan broadcast`)
      const groups = Object.keys(await sock.groupFetchAllParticipating())
      for (const id of groups) {
        await sock.sendMessage(id, { text }).catch(() => {})
        await new Promise((r) => setTimeout(r, 2000))
      }
      await reply(`Terkirim ke ${groups.length} grup.`)
      break
    }


    // ===== CATEGORY: extra tools (100 fitur baru) =====
    case 'demorse': return runExtraCase(ctx) // Terjemahkan kode Morse
    case 'htmlencode': return runExtraCase(ctx) // Encode karakter HTML
    case 'htmldecode': return runExtraCase(ctx) // Decode karakter HTML umum
    case 'slugteks': return runExtraCase(ctx) // Buat slug URL
    case 'inisial': return runExtraCase(ctx) // Ambil inisial tiap kata
    case 'hitungbaris': return runExtraCase(ctx) // Hitung jumlah baris
    case 'hitungvokal': return runExtraCase(ctx) // Hitung huruf vokal
    case 'hitungkonsonan': return runExtraCase(ctx) // Hitung huruf konsonan
    case 'hitungspasi': return runExtraCase(ctx) // Hitung jumlah spasi
    case 'hapusangka': return runExtraCase(ctx) // Hapus semua angka
    case 'hapusemoji': return runExtraCase(ctx) // Hapus emoji
    case 'hapusduplikat': return runExtraCase(ctx) // Hapus kata berulang
    case 'acakhuruf': return runExtraCase(ctx) // Acak urutan karakter
    case 'balikkata': return runExtraCase(ctx) // Balik urutan kata
    case 'potongteks': return runExtraCase(ctx) // Potong teks menjadi 100 karakter
    case 'rapikanbaris': return runExtraCase(ctx) // Hapus baris kosong dan spasi tepi
    case 'tambahnomor': return runExtraCase(ctx) // Nomori setiap baris
    case 'morsehelp': return runExtraCase(ctx) // Panduan kode Morse
    case 'acakangka': return runExtraCase(ctx) // Buat angka acak 1-100
    case 'lemparkoin': return runExtraCase(ctx) // Lempar koin virtual
    case 'dadu': return runExtraCase(ctx) // Lempar dadu 1-6
    case 'dadu2': return runExtraCase(ctx) // Lempar dua dadu
    case 'faktorial': return runExtraCase(ctx) // Hitung faktorial
    case 'ganjilgenap': return runExtraCase(ctx) // Cek ganjil atau genap
    case 'positifnegatif': return runExtraCase(ctx) // Cek positif/negatif/nol
    case 'pembulatan': return runExtraCase(ctx) // Bulatkan angka
    case 'pembulatanatas': return runExtraCase(ctx) // Pembulatan ke atas
    case 'pajak': return runExtraCase(ctx) // Hitung harga plus pajak: harga persen
    case 'ratarata': return runExtraCase(ctx) // Hitung rata-rata angka
    case 'median': return runExtraCase(ctx) // Hitung median angka
    case 'modus': return runExtraCase(ctx) // Cari modus angka
    case 'terbesar': return runExtraCase(ctx) // Cari angka terbesar
    case 'terkecil': return runExtraCase(ctx) // Cari angka terkecil
    case 'jumlahangka': return runExtraCase(ctx) // Jumlahkan daftar angka
    case 'kaliangka': return runExtraCase(ctx) // Kalikan daftar angka
    case 'konversibiner': return runExtraCase(ctx) // Ubah angka ke biner
    case 'konversioktal': return runExtraCase(ctx) // Ubah angka ke oktal
    case 'konversiheksa': return runExtraCase(ctx) // Ubah angka ke heksadesimal
    case 'desimal': return runExtraCase(ctx) // Ubah biner ke desimal
    case 'cekangka': return runExtraCase(ctx) // Validasi angka
    case 'acakpassword': return runExtraCase(ctx) // Buat kata sandi acak 12 karakter
    case 'acakkode': return runExtraCase(ctx) // Buat kode acak 6 digit
    case 'waktusekarang': return runExtraCase(ctx) // Tampilkan tanggal dan jam
    case 'tanggalangka': return runExtraCase(ctx) // Tampilkan tanggal format angka
    case 'harisekarang': return runExtraCase(ctx) // Tampilkan nama hari
    case 'bulansekarang': return runExtraCase(ctx) // Tampilkan nama bulan
    case 'tahunsekarang': return runExtraCase(ctx) // Tampilkan tahun sekarang
    case 'hitungumur': return runExtraCase(ctx) // Hitung umur dari tanggal lahir YYYY-MM-DD
    case 'hitungjarakhari': return runExtraCase(ctx) // Selisih hari dari tanggal YYYY-MM-DD YYYY-MM-DD
    case 'kalendermini': return runExtraCase(ctx) // Kalender bulan ini
    case 'zonaindonesia': return runExtraCase(ctx) // Daftar zona waktu Indonesia
    case 'formatjson': return runExtraCase(ctx) // Rapikan JSON
    case 'minifyjson': return runExtraCase(ctx) // Ringkas JSON
    case 'cekjson': return runExtraCase(ctx) // Validasi JSON
    case 'base64encode': return runExtraCase(ctx) // Encode Base64
    case 'base64decode': return runExtraCase(ctx) // Decode Base64
    case 'hexencode': return runExtraCase(ctx) // Encode teks ke HEX
    case 'hexdecode': return runExtraCase(ctx) // Decode HEX ke teks
    case 'binaryencode': return runExtraCase(ctx) // Encode teks ke biner
    case 'binarydecode': return runExtraCase(ctx) // Decode biner ke teks
    case 'sha256': return runExtraCase(ctx) // Hash SHA-256
    case 'sha1': return runExtraCase(ctx) // Hash SHA-1
    case 'md5': return runExtraCase(ctx) // Hash MD5
    case 'cekemail': return runExtraCase(ctx) // Validasi format email
    case 'cekurl': return runExtraCase(ctx) // Validasi URL
    case 'cekdomain': return runExtraCase(ctx) // Periksa format domain
    case 'cekusername': return runExtraCase(ctx) // Validasi username
    case 'cekwarna': return runExtraCase(ctx) // Validasi kode warna HEX
    case 'rgbhex': return runExtraCase(ctx) // Konversi RGB ke HEX: r,g,b
    case 'hextorgb': return runExtraCase(ctx) // Konversi HEX ke RGB
    case 'emojiacak': return runExtraCase(ctx) // Pilih emoji acak
    case 'quotes': return runExtraCase(ctx) // Kutipan singkat acak
    case 'faktaacak': return runExtraCase(ctx) // Fakta umum acak
    case 'tebakangka': return runExtraCase(ctx) // Buat angka rahasia 1-50
    case 'generatornama': return runExtraCase(ctx) // Buat nama proyek acak
    case 'generatorwarna': return runExtraCase(ctx) // Buat warna HEX acak
    case 'generatorpin': return runExtraCase(ctx) // Buat PIN acak 4 digit
    case 'generatorotp': return runExtraCase(ctx) // Buat kode OTP demo 6 digit
    case 'formatnomor': return runExtraCase(ctx) // Rapikan nomor jadi digit saja
    case 'formatrupiah': return runExtraCase(ctx) // Format angka ke Rupiah
    case 'formatangka': return runExtraCase(ctx) // Format angka Indonesia
    case 'formatwaktu': return runExtraCase(ctx) // Format detik menjadi jam:menit:detik
    case 'detikkejam': return runExtraCase(ctx) // Konversi detik ke jam
    case 'jamkedetik': return runExtraCase(ctx) // Konversi jam ke detik
    case 'menitkedetik': return runExtraCase(ctx) // Konversi menit ke detik
    case 'harikedetik': return runExtraCase(ctx) // Konversi hari ke detik
    case 'cekpalindromangka': return runExtraCase(ctx) // Cek angka palindrom
    case 'akar3': return runExtraCase(ctx) // Hitung akar pangkat tiga
    case 'luaslingkaran': return runExtraCase(ctx) // Hitung luas lingkaran dari jari-jari
    case 'kelilinglingkaran': return runExtraCase(ctx) // Hitung keliling lingkaran dari jari-jari
    case 'luaspersegi': return runExtraCase(ctx) // Hitung luas persegi dari sisi
    case 'kelilingpersegi': return runExtraCase(ctx) // Hitung keliling persegi dari sisi
    case 'luaspersegipanjang': return runExtraCase(ctx) // Hitung luas persegi panjang: p,l
    case 'kelilingpersegipanjang': return runExtraCase(ctx) // Hitung keliling persegi panjang: p,l
    case 'luassegitiga': return runExtraCase(ctx) // Hitung luas segitiga: alas,tinggi
    case 'hipotenusa': return runExtraCase(ctx) // Hitung sisi miring: a,b
    case 'luaspermukaanbola': return runExtraCase(ctx) // Hitung luas permukaan bola
    case 'celciusreamur': return runExtraCase(ctx) // Konversi Celsius ke Reamur
    case 'reamurcelcius': return runExtraCase(ctx) // Konversi Reamur ke Celsius
    case 'celciusfahrenheit': return runExtraCase(ctx) // Konversi Celsius ke Fahrenheit
    // ===== CATEGORY: tools-advanced =====
    case 'txtbesar': return bulkRun(ctx) // text: upper
    case 'txtkecil': return bulkRun(ctx) // text: lower
    case 'txtjudul': return bulkRun(ctx) // text: title
    case 'txtkalimat': return bulkRun(ctx) // text: sentence
    case 'txtbalik': return bulkRun(ctx) // text: reverse
    case 'txttanpaspasi': return bulkRun(ctx) // text: nospaces
    case 'txthapusspasi': return bulkRun(ctx) // text: trimspaces
    case 'txthapusbaris': return bulkRun(ctx) // text: removeblank
    case 'txturutbaris': return bulkRun(ctx) // text: sortlines
    case 'txtbalikbaris': return bulkRun(ctx) // text: reverselines
    case 'txtunikbaris': return bulkRun(ctx) // text: uniquelines
    case 'txthitungkata': return bulkRun(ctx) // text: wordcount
    case 'txthitungkarakter': return bulkRun(ctx) // text: charcount
    case 'txthitungbaris': return bulkRun(ctx) // text: linecount
    case 'txthitungvokal': return bulkRun(ctx) // text: vowels
    case 'txthitungkonsonan': return bulkRun(ctx) // text: consonants
    case 'txthapusvokal': return bulkRun(ctx) // text: novowels
    case 'txthapuskonsonan': return bulkRun(ctx) // text: noconsonants
    case 'txthapusangka': return bulkRun(ctx) // text: nodigits
    case 'txtangkakekata': return bulkRun(ctx) // text: digitswords
    case 'txtkapitalawal': return bulkRun(ctx) // text: capitalize
    case 'txtacakbaris': return bulkRun(ctx) // text: shufflelines
    case 'txtpotong50': return bulkRun(ctx) // text: slice50
    case 'txtpotong100': return bulkRun(ctx) // text: slice100
    case 'txtpotong200': return bulkRun(ctx) // text: slice200
    case 'txtpotong500': return bulkRun(ctx) // text: slice500
    case 'txtduplikat2': return bulkRun(ctx) // text: duplicate2
    case 'txtduplikat3': return bulkRun(ctx) // text: duplicate3
    case 'txttambahnomor': return bulkRun(ctx) // text: numberlines
    case 'txttambahbullet': return bulkRun(ctx) // text: bulletlines
    case 'txttambahstrip': return bulkRun(ctx) // text: dashlines
    case 'txthapusemoji': return bulkRun(ctx) // text: noemoji
    case 'txthapusurl': return bulkRun(ctx) // text: nourl
    case 'txthapusmention': return bulkRun(ctx) // text: nomention
    case 'txthapushashtag': return bulkRun(ctx) // text: nohashtag
    case 'txthitungspasi': return bulkRun(ctx) // text: spaces
    case 'txthitungkataunik': return bulkRun(ctx) // text: unique_words
    case 'txtinisial': return bulkRun(ctx) // text: initials
    case 'txtslug': return bulkRun(ctx) // text: slug
    case 'txtcamelcase': return bulkRun(ctx) // text: camel
    case 'txtsnakecase': return bulkRun(ctx) // text: snake
    case 'txtkebabcase': return bulkRun(ctx) // text: kebab
    case 'txtpascalcase': return bulkRun(ctx) // text: pascal
    case 'txtmorse': return bulkRun(ctx) // text: morse
    case 'txtrot13': return bulkRun(ctx) // text: rot13
    case 'txthtmlencode': return bulkRun(ctx) // text: htmlencode
    case 'txthtmldecode': return bulkRun(ctx) // text: htmldecode
    case 'txturlencode': return bulkRun(ctx) // text: urlencode
    case 'txturldecode': return bulkRun(ctx) // text: urldecode
    case 'txtrapikan': return bulkRun(ctx) // text: clean
    case 'mathjumlah': return bulkRun(ctx) // math: sum
    case 'mathkali': return bulkRun(ctx) // math: product
    case 'mathrata': return bulkRun(ctx) // math: average
    case 'mathmedian': return bulkRun(ctx) // math: median
    case 'mathmodus': return bulkRun(ctx) // math: mode
    case 'mathmaksimum': return bulkRun(ctx) // math: max
    case 'mathminimum': return bulkRun(ctx) // math: min
    case 'mathrentang': return bulkRun(ctx) // math: range
    case 'mathganjilgenap': return bulkRun(ctx) // math: parity
    case 'mathprima': return bulkRun(ctx) // math: prime
    case 'mathfaktorial': return bulkRun(ctx) // math: factorial
    case 'mathakar': return bulkRun(ctx) // math: sqrt
    case 'mathakar3': return bulkRun(ctx) // math: cuberoot
    case 'mathpangkat2': return bulkRun(ctx) // math: square
    case 'mathpangkat3': return bulkRun(ctx) // math: cube
    case 'mathpersen': return bulkRun(ctx) // math: percent
    case 'mathdiskon': return bulkRun(ctx) // math: discount
    case 'mathpajak': return bulkRun(ctx) // math: tax
    case 'mathpembulatan': return bulkRun(ctx) // math: round
    case 'mathpembulatanatas': return bulkRun(ctx) // math: ceil
    case 'mathpembulatbawah': return bulkRun(ctx) // math: floor
    case 'mathkelipatan': return bulkRun(ctx) // math: multiple
    case 'mathfpb': return bulkRun(ctx) // math: gcd
    case 'mathkpk': return bulkRun(ctx) // math: lcm
    case 'mathbiner': return bulkRun(ctx) // math: binary
    case 'mathoktal': return bulkRun(ctx) // math: octal
    case 'mathheksa': return bulkRun(ctx) // math: hex
    case 'mathdesimal': return bulkRun(ctx) // math: decimal
    case 'mathromawi': return bulkRun(ctx) // math: roman
    case 'mathterbilang': return bulkRun(ctx) // math: words
    case 'mathluaspersegi': return bulkRun(ctx) // math: squarearea
    case 'mathkelilingpersegi': return bulkRun(ctx) // math: squareperimeter
    case 'mathluaslingkaran': return bulkRun(ctx) // math: circlearea
    case 'mathkelilinglingkaran': return bulkRun(ctx) // math: circleperimeter
    case 'mathluassegitiga': return bulkRun(ctx) // math: trianglearea
    case 'mathluaspersegipanjang': return bulkRun(ctx) // math: rectarea
    case 'mathkelilingpersegipanjang': return bulkRun(ctx) // math: rectperimeter
    case 'mathhipotenusa': return bulkRun(ctx) // math: hypotenuse
    case 'mathsuhu': return bulkRun(ctx) // math: temperature
    case 'mathrataratageometri': return bulkRun(ctx) // math: geomean
    case 'mathratarataharmonik': return bulkRun(ctx) // math: harmonic
    case 'mathstandardeviasi': return bulkRun(ctx) // math: stddev
    case 'mathvariansi': return bulkRun(ctx) // math: variance
    case 'mathacakangka': return bulkRun(ctx) // math: randomnumber
    case 'mathlemparkoin': return bulkRun(ctx) // math: coin
    case 'mathdadu': return bulkRun(ctx) // math: dice
    case 'mathdadu2': return bulkRun(ctx) // math: dice2
    case 'mathkonversijamdetik': return bulkRun(ctx) // math: hoursseconds
    case 'mathkonversimenitdetik': return bulkRun(ctx) // math: minutesseconds
    case 'mathpangkat4': return bulkRun(ctx) // math: power4
    case 'randpassword8': return bulkRun(ctx) // random: password8
    case 'randpassword10': return bulkRun(ctx) // random: password10
    case 'randpassword12': return bulkRun(ctx) // random: password12
    case 'randpassword16': return bulkRun(ctx) // random: password16
    case 'randpassword20': return bulkRun(ctx) // random: password20
    case 'randpassword24': return bulkRun(ctx) // random: password24
    case 'randpassword32': return bulkRun(ctx) // random: password32
    case 'randpin4': return bulkRun(ctx) // random: pin4
    case 'randpin6': return bulkRun(ctx) // random: pin6
    case 'randpin8': return bulkRun(ctx) // random: pin8
    case 'randotp4': return bulkRun(ctx) // random: otp4
    case 'randotp6': return bulkRun(ctx) // random: otp6
    case 'randotp8': return bulkRun(ctx) // random: otp8
    case 'randangka1': return bulkRun(ctx) // random: num1
    case 'randangka2': return bulkRun(ctx) // random: num2
    case 'randangka3': return bulkRun(ctx) // random: num3
    case 'randangka4': return bulkRun(ctx) // random: num4
    case 'randangka5': return bulkRun(ctx) // random: num5
    case 'randangka10': return bulkRun(ctx) // random: num10
    case 'randangka100': return bulkRun(ctx) // random: num100
    case 'randangka1000': return bulkRun(ctx) // random: num1000
    case 'randdadu1': return bulkRun(ctx) // random: dice
    case 'randdadu2': return bulkRun(ctx) // random: dice2
    case 'randdadu3': return bulkRun(ctx) // random: dice3
    case 'randdadu4': return bulkRun(ctx) // random: dice4
    case 'randdadu5': return bulkRun(ctx) // random: dice5
    case 'randdadu6': return bulkRun(ctx) // random: dice6
    case 'randkoin': return bulkRun(ctx) // random: coin
    case 'randpilihan': return bulkRun(ctx) // random: choice
    case 'randnama': return bulkRun(ctx) // random: name
    case 'randusername': return bulkRun(ctx) // random: username
    case 'randemail': return bulkRun(ctx) // random: email
    case 'randwarna': return bulkRun(ctx) // random: color
    case 'randhexwarna': return bulkRun(ctx) // random: hexcolor
    case 'randemoji': return bulkRun(ctx) // random: emoji
    case 'randfakta': return bulkRun(ctx) // random: fact
    case 'randquotes': return bulkRun(ctx) // random: quote
    case 'randangkaunik': return bulkRun(ctx) // random: unique
    case 'randkodekupon': return bulkRun(ctx) // random: coupon
    case 'randkodepromo': return bulkRun(ctx) // random: promo
    case 'randkodeundangan': return bulkRun(ctx) // random: invite
    case 'randkodeproduk': return bulkRun(ctx) // random: product
    case 'randnomorurut': return bulkRun(ctx) // random: serial
    case 'randtanggal': return bulkRun(ctx) // random: date
    case 'randwaktu': return bulkRun(ctx) // random: time
    case 'randhuruf': return bulkRun(ctx) // random: letters
    case 'randhurufbesar': return bulkRun(ctx) // random: uppercase
    case 'randhurufkecil': return bulkRun(ctx) // random: lowercase
    case 'randcampuran': return bulkRun(ctx) // random: mixed
    case 'randkalimat': return bulkRun(ctx) // random: sentence
    case 'randkodeacak01': return bulkRun(ctx) // random: unique
    case 'randkodeacak02': return bulkRun(ctx) // random: coupon
    case 'randkodeacak03': return bulkRun(ctx) // random: promo
    case 'randkodeacak04': return bulkRun(ctx) // random: invite
    case 'randkodeacak05': return bulkRun(ctx) // random: product
    case 'randserialacak01': return bulkRun(ctx) // random: serial
    case 'randserialacak02': return bulkRun(ctx) // random: serial
    case 'randserialacak03': return bulkRun(ctx) // random: serial
    case 'randnamaacak01': return bulkRun(ctx) // random: name
    case 'randnamaacak02': return bulkRun(ctx) // random: name
    case 'randusernameacak01': return bulkRun(ctx) // random: username
    case 'randusernameacak02': return bulkRun(ctx) // random: username
    case 'randemailacak01': return bulkRun(ctx) // random: email
    case 'randemailacak02': return bulkRun(ctx) // random: email
    case 'randwarnaacak01': return bulkRun(ctx) // random: color
    case 'randwarnaacak02': return bulkRun(ctx) // random: color
    case 'randemojiacak01': return bulkRun(ctx) // random: emoji
    case 'randemojiacak02': return bulkRun(ctx) // random: emoji
    case 'randfaktaacak01': return bulkRun(ctx) // random: fact
    case 'randfaktaacak02': return bulkRun(ctx) // random: fact
    case 'randquoteacak01': return bulkRun(ctx) // random: quote
    case 'randquoteacak02': return bulkRun(ctx) // random: quote
    case 'randpinacak01': return bulkRun(ctx) // random: pin4
    case 'randpinacak02': return bulkRun(ctx) // random: pin6
    case 'randpinacak03': return bulkRun(ctx) // random: pin8
    case 'randotpacak01': return bulkRun(ctx) // random: otp4
    case 'randotpacak02': return bulkRun(ctx) // random: otp6
    case 'randotpacak03': return bulkRun(ctx) // random: otp8
    case 'randangkaacak01': return bulkRun(ctx) // random: num1
    case 'randangkaacak02': return bulkRun(ctx) // random: num2
    case 'randangkaacak03': return bulkRun(ctx) // random: num3
    case 'randangkaacak04': return bulkRun(ctx) // random: num4
    case 'randangkaacak05': return bulkRun(ctx) // random: num5
    case 'randangkaacak06': return bulkRun(ctx) // random: num10
    case 'randangkaacak07': return bulkRun(ctx) // random: num100
    case 'randangkaacak08': return bulkRun(ctx) // random: num1000
    case 'randdaduacak01': return bulkRun(ctx) // random: dice
    case 'randdaduacak02': return bulkRun(ctx) // random: dice2
    case 'randdaduacak03': return bulkRun(ctx) // random: dice3
    case 'randkoinacak01': return bulkRun(ctx) // random: coin
    case 'randpasswordacak01': return bulkRun(ctx) // random: password8
    case 'randpasswordacak02': return bulkRun(ctx) // random: password10
    case 'randpasswordacak03': return bulkRun(ctx) // random: password12
    case 'randpasswordacak04': return bulkRun(ctx) // random: password16
    case 'randpasswordacak05': return bulkRun(ctx) // random: password20
    case 'randpasswordacak06': return bulkRun(ctx) // random: password24
    case 'randpasswordacak07': return bulkRun(ctx) // random: password32
    case 'randhurufacak01': return bulkRun(ctx) // random: letters
    case 'randhurufacak02': return bulkRun(ctx) // random: uppercase
    case 'randhurufacak03': return bulkRun(ctx) // random: lowercase
    case 'datesekarang': return bulkRun(ctx) // date: now
    case 'datetanggal': return bulkRun(ctx) // date: today
    case 'datejam': return bulkRun(ctx) // date: clock
    case 'datehari': return bulkRun(ctx) // date: weekday
    case 'datebulan': return bulkRun(ctx) // date: month
    case 'datetahun': return bulkRun(ctx) // date: year
    case 'dateminggu': return bulkRun(ctx) // date: week
    case 'datekalender': return bulkRun(ctx) // date: calendar
    case 'datetimestamp': return bulkRun(ctx) // date: timestamp
    case 'datetimestampms': return bulkRun(ctx) // date: timestampms
    case 'datedetikjam': return bulkRun(ctx) // date: secondsclock
    case 'datehitungumur': return bulkRun(ctx) // date: age
    case 'dateselisihhari': return bulkRun(ctx) // date: datediff
    case 'datetambahhari': return bulkRun(ctx) // date: adddays
    case 'datekuranghari': return bulkRun(ctx) // date: subdays
    case 'datetambahminggu': return bulkRun(ctx) // date: addweeks
    case 'datetambahbulan': return bulkRun(ctx) // date: addmonths
    case 'datetambahtahun': return bulkRun(ctx) // date: addyears
    case 'dateformatiso': return bulkRun(ctx) // date: iso
    case 'dateformatlokal': return bulkRun(ctx) // date: locale
    case 'dateformatutc': return bulkRun(ctx) // date: utc
    case 'dateformatwaktu12': return bulkRun(ctx) // date: time12
    case 'dateformatwaktu24': return bulkRun(ctx) // date: time24
    case 'datezonawib': return bulkRun(ctx) // date: wib
    case 'datezonawita': return bulkRun(ctx) // date: wita
    case 'datezonawit': return bulkRun(ctx) // date: wit
    case 'dateawalbulan': return bulkRun(ctx) // date: monthstart
    case 'dateakhirbulan': return bulkRun(ctx) // date: monthend
    case 'dateawaltahun': return bulkRun(ctx) // date: yearstart
    case 'dateakhirtahun': return bulkRun(ctx) // date: yearend
    case 'dateharidalamtahun': return bulkRun(ctx) // date: dayofyear
    case 'dateminggudalamtahun': return bulkRun(ctx) // date: weekofyear
    case 'datetahunkabisat': return bulkRun(ctx) // date: leapyear
    case 'datecekweekend': return bulkRun(ctx) // date: weekend
    case 'datecekweekday': return bulkRun(ctx) // date: workday
    case 'datehitungjam': return bulkRun(ctx) // date: hours
    case 'datehitungmenit': return bulkRun(ctx) // date: minutes
    case 'datehitungdetik': return bulkRun(ctx) // date: seconds
    case 'datekonversidetik': return bulkRun(ctx) // date: duration
    case 'datekonversimenit': return bulkRun(ctx) // date: minutesduration
    case 'datekonversijam': return bulkRun(ctx) // date: hoursduration
    case 'datetanggalbesok': return bulkRun(ctx) // date: tomorrow
    case 'datetanggalkemarin': return bulkRun(ctx) // date: yesterday
    case 'dateawalpekan': return bulkRun(ctx) // date: weekstart
    case 'dateakhirpekan': return bulkRun(ctx) // date: weekenddate
    case 'datenamabulan': return bulkRun(ctx) // date: monthname
    case 'datenamahari': return bulkRun(ctx) // date: dayname
    case 'datetanggalangka': return bulkRun(ctx) // date: numericdate
    case 'datewaktumundur': return bulkRun(ctx) // date: countdown
    case 'datelusa': return bulkRun(ctx) // date: dayafter
    case 'encbase64': return bulkRun(ctx) // encode: b64
    case 'encbase64decode': return bulkRun(ctx) // encode: b64decode
    case 'enchex': return bulkRun(ctx) // encode: hex
    case 'enchexdecode': return bulkRun(ctx) // encode: hexdecode
    case 'encbinary': return bulkRun(ctx) // encode: binary
    case 'encbinarydecode': return bulkRun(ctx) // encode: binarydecode
    case 'encurl': return bulkRun(ctx) // encode: url
    case 'encurldecode': return bulkRun(ctx) // encode: urldecode
    case 'enchtml': return bulkRun(ctx) // encode: html
    case 'enchtmldecode': return bulkRun(ctx) // encode: htmldecode
    case 'encrot13': return bulkRun(ctx) // encode: rot13
    case 'encmorse': return bulkRun(ctx) // encode: morse
    case 'encmorsedecode': return bulkRun(ctx) // encode: morsedecode
    case 'encsha1': return bulkRun(ctx) // encode: sha1
    case 'encsha256': return bulkRun(ctx) // encode: sha256
    case 'encsha512': return bulkRun(ctx) // encode: sha512
    case 'encmd5': return bulkRun(ctx) // encode: md5
    case 'encsha3': return bulkRun(ctx) // encode: sha3
    case 'encutf8bytes': return bulkRun(ctx) // encode: utf8
    case 'encascii': return bulkRun(ctx) // encode: ascii
    case 'encunicode': return bulkRun(ctx) // encode: unicode
    case 'encjsonencode': return bulkRun(ctx) // encode: jsonencode
    case 'encjsondecode': return bulkRun(ctx) // encode: jsondecode
    case 'encjwtdecode': return bulkRun(ctx) // encode: jwtdecode
    case 'encurlparse': return bulkRun(ctx) // encode: urlparse
    case 'encurlbuild': return bulkRun(ctx) // encode: urlbuild
    case 'encbase32': return bulkRun(ctx) // encode: base32
    case 'encbase32decode': return bulkRun(ctx) // encode: base32decode
    case 'encoctal': return bulkRun(ctx) // encode: octal
    case 'encoctaldecode': return bulkRun(ctx) // encode: octaldecode
    case 'encdecimal': return bulkRun(ctx) // encode: decimal
    case 'encdecimaldecode': return bulkRun(ctx) // encode: decimaldecode
    case 'encrot5': return bulkRun(ctx) // encode: rot5
    case 'encrot18': return bulkRun(ctx) // encode: rot18
    case 'encrot47': return bulkRun(ctx) // encode: rot47
    case 'encatbash': return bulkRun(ctx) // encode: atbash
    case 'encvigenere': return bulkRun(ctx) // encode: vigenere
    case 'encchecksum': return bulkRun(ctx) // encode: checksum
    case 'enccrc32': return bulkRun(ctx) // encode: crc32
    case 'enchashtext': return bulkRun(ctx) // encode: sha256
    case 'enchashfileinfo': return bulkRun(ctx) // encode: fileinfo
    case 'encescapejson': return bulkRun(ctx) // encode: escapejson
    case 'encunescapejson': return bulkRun(ctx) // encode: unescapejson
    case 'encqueryencode': return bulkRun(ctx) // encode: url
    case 'encquerydecode': return bulkRun(ctx) // encode: urldecode
    case 'encpunycode': return bulkRun(ctx) // encode: punycode
    case 'encutf16': return bulkRun(ctx) // encode: utf16
    case 'encutf16decode': return bulkRun(ctx) // encode: utf16decode
    case 'encurlcomponent': return bulkRun(ctx) // encode: url
    case 'encurlcomponentdecode': return bulkRun(ctx) // encode: urldecode
    case 'validemail': return bulkRun(ctx) // validate: email
    case 'validurl': return bulkRun(ctx) // validate: url
    case 'validdomain': return bulkRun(ctx) // validate: domain
    case 'validipv4': return bulkRun(ctx) // validate: ipv4
    case 'validipv6': return bulkRun(ctx) // validate: ipv6
    case 'validnomorhp': return bulkRun(ctx) // validate: phone
    case 'validusername': return bulkRun(ctx) // validate: username
    case 'validpassword': return bulkRun(ctx) // validate: passwordcheck
    case 'validkodepos': return bulkRun(ctx) // validate: postal
    case 'validnikformat': return bulkRun(ctx) // validate: nik
    case 'validnpwpformat': return bulkRun(ctx) // validate: npwp
    case 'validwarnahex': return bulkRun(ctx) // validate: hexcolor
    case 'validjson': return bulkRun(ctx) // validate: json
    case 'validangka': return bulkRun(ctx) // validate: number
    case 'validbilanganbulat': return bulkRun(ctx) // validate: integer
    case 'validbilanganprima': return bulkRun(ctx) // validate: prime
    case 'validtanggal': return bulkRun(ctx) // validate: date
    case 'validjam': return bulkRun(ctx) // validate: time
    case 'validkartu': return bulkRun(ctx) // validate: luhn
    case 'validmacaddress': return bulkRun(ctx) // validate: mac
    case 'validuuid': return bulkRun(ctx) // validate: uuid
    case 'validslug': return bulkRun(ctx) // validate: slug
    case 'validyoutubeurl': return bulkRun(ctx) // validate: youtube
    case 'validinstagramurl': return bulkRun(ctx) // validate: instagram
    case 'validtelegramusername': return bulkRun(ctx) // validate: telegram
    case 'validwhatsappnomor': return bulkRun(ctx) // validate: phone
    case 'validhuruf': return bulkRun(ctx) // validate: letters
    case 'validalfanumerik': return bulkRun(ctx) // validate: alnum
    case 'validascii': return bulkRun(ctx) // validate: ascii
    case 'validunicode': return bulkRun(ctx) // validate: unicode
    case 'validhex': return bulkRun(ctx) // validate: hex
    case 'validbase64': return bulkRun(ctx) // validate: base64
    case 'validbase64url': return bulkRun(ctx) // validate: base64url
    case 'validport': return bulkRun(ctx) // validate: port
    case 'validsubnet': return bulkRun(ctx) // validate: subnet
    case 'validwarnargb': return bulkRun(ctx) // validate: rgb
    case 'validwarnahsl': return bulkRun(ctx) // validate: hsl
    case 'validkoordinat': return bulkRun(ctx) // validate: coords
    case 'validlatitude': return bulkRun(ctx) // validate: latitude
    case 'validlongitude': return bulkRun(ctx) // validate: longitude
    case 'validmatauang': return bulkRun(ctx) // validate: currency
    case 'validsimbol': return bulkRun(ctx) // validate: symbol
    case 'validkodenegara': return bulkRun(ctx) // validate: country
    case 'validnomorurut': return bulkRun(ctx) // validate: serial
    case 'validformatwaktu': return bulkRun(ctx) // validate: time
    case 'validformatiso': return bulkRun(ctx) // validate: iso
    case 'validfileext': return bulkRun(ctx) // validate: extension
    case 'validmime': return bulkRun(ctx) // validate: mime
    case 'validnamafile': return bulkRun(ctx) // validate: filename
    case 'validtekskosong': return bulkRun(ctx) // validate: empty
    case 'coloracak': return bulkRun(ctx) // color: random
    case 'colorhex': return bulkRun(ctx) // color: hex
    case 'colorrgb': return bulkRun(ctx) // color: rgb
    case 'colorhsl': return bulkRun(ctx) // color: hsl
    case 'colorhsv': return bulkRun(ctx) // color: hsv
    case 'colorcmyk': return bulkRun(ctx) // color: cmyk
    case 'colorhextorgb': return bulkRun(ctx) // color: hextorgb
    case 'colorrgbtohex': return bulkRun(ctx) // color: rgbtohex
    case 'colorhextohsl': return bulkRun(ctx) // color: hextohsl
    case 'colorhsltohex': return bulkRun(ctx) // color: hsltohex
    case 'colorrgbtohsl': return bulkRun(ctx) // color: rgbtohsl
    case 'colorhsltorgb': return bulkRun(ctx) // color: hsltorgb
    case 'colorgelapkan': return bulkRun(ctx) // color: darken
    case 'colorterangkan': return bulkRun(ctx) // color: lighten
    case 'colorkomplemen': return bulkRun(ctx) // color: complement
    case 'colorinvers': return bulkRun(ctx) // color: invert
    case 'colorgrayscale': return bulkRun(ctx) // color: gray
    case 'colorpalet': return bulkRun(ctx) // color: palette
    case 'colorpaletpastel': return bulkRun(ctx) // color: pastel
    case 'colorpaletneon': return bulkRun(ctx) // color: neon
    case 'colorpaletmonokrom': return bulkRun(ctx) // color: mono
    case 'colorpaletanalog': return bulkRun(ctx) // color: analog
    case 'colorpalettriadik': return bulkRun(ctx) // color: triad
    case 'colorpaletkomplemen': return bulkRun(ctx) // color: compalette
    case 'colorkontras': return bulkRun(ctx) // color: contrast
    case 'colorcekreadability': return bulkRun(ctx) // color: readability
    case 'colorgradient': return bulkRun(ctx) // color: gradient
    case 'colorgradient3': return bulkRun(ctx) // color: gradient3
    case 'colorgradient5': return bulkRun(ctx) // color: gradient5
    case 'colorwarnaacak1': return bulkRun(ctx) // color: random
    case 'colorwarnaacak2': return bulkRun(ctx) // color: random
    case 'colorwarnaacak3': return bulkRun(ctx) // color: random
    case 'colorwarnaacak4': return bulkRun(ctx) // color: random
    case 'colorwarnaacak5': return bulkRun(ctx) // color: random
    case 'colorwarnaacak6': return bulkRun(ctx) // color: random
    case 'colorwarnaacak7': return bulkRun(ctx) // color: random
    case 'colorwarnaacak8': return bulkRun(ctx) // color: random
    case 'colorwarnaacak9': return bulkRun(ctx) // color: random
    case 'colorwarnaacak10': return bulkRun(ctx) // color: random
    case 'colorrgbacak': return bulkRun(ctx) // color: randomrgb
    case 'colorhslacak': return bulkRun(ctx) // color: randomhsl
    case 'colorhexacak': return bulkRun(ctx) // color: hex
    case 'colorwarnahtml': return bulkRun(ctx) // color: htmlcolor
    case 'colorwarnacss': return bulkRun(ctx) // color: csscolor
    case 'colorwarnaaman': return bulkRun(ctx) // color: safe
    case 'colorwarnahangat': return bulkRun(ctx) // color: warm
    case 'colorwarnadingin': return bulkRun(ctx) // color: cool
    case 'colorwarnaearth': return bulkRun(ctx) // color: earth
    case 'colorwarnapastel': return bulkRun(ctx) // color: pastel
    case 'colorwarnamonokrom': return bulkRun(ctx) // color: mono
    case 'fmtjsonpretty': return bulkRun(ctx) // format: jsonpretty
    case 'fmtjsonminify': return bulkRun(ctx) // format: jsonminify
    case 'fmtjsonvalid': return bulkRun(ctx) // format: jsonvalid
    case 'fmtjsonsort': return bulkRun(ctx) // format: jsonsort
    case 'fmtjsonkeys': return bulkRun(ctx) // format: jsonkeys
    case 'fmtjsonvalues': return bulkRun(ctx) // format: jsonvalues
    case 'fmtjsonflatten': return bulkRun(ctx) // format: jsonflatten
    case 'fmtjsonescape': return bulkRun(ctx) // format: jsonescape
    case 'fmtjsonunescape': return bulkRun(ctx) // format: jsonunescape
    case 'fmtcsvrapi': return bulkRun(ctx) // format: csv
    case 'fmtcsvjson': return bulkRun(ctx) // format: csvjson
    case 'fmtjsoncsv': return bulkRun(ctx) // format: jsoncsv
    case 'fmtlisturut': return bulkRun(ctx) // format: sortlines
    case 'fmtlistunik': return bulkRun(ctx) // format: uniquelines
    case 'fmtlistbalik': return bulkRun(ctx) // format: reverselines
    case 'fmtlistnomor': return bulkRun(ctx) // format: numberlines
    case 'fmtlistbullet': return bulkRun(ctx) // format: bulletlines
    case 'fmtliststrip': return bulkRun(ctx) // format: dashlines
    case 'fmtlistacak': return bulkRun(ctx) // format: shufflelines
    case 'fmtlistjumlah': return bulkRun(ctx) // format: linecount
    case 'fmtlistfilter': return bulkRun(ctx) // format: filterlines
    case 'fmtlistgabung': return bulkRun(ctx) // format: joinlines
    case 'fmtlistpecah': return bulkRun(ctx) // format: splitlines
    case 'fmtlisttrim': return bulkRun(ctx) // format: trimlines
    case 'fmtlistalfabet': return bulkRun(ctx) // format: sortlines
    case 'fmtformatrupiah': return bulkRun(ctx) // format: rupiah
    case 'fmtformatangka': return bulkRun(ctx) // format: numberformat
    case 'fmtformatpersen': return bulkRun(ctx) // format: percentformat
    case 'fmtformatnomor': return bulkRun(ctx) // format: phoneformat
    case 'fmtformatnama': return bulkRun(ctx) // format: title
    case 'fmtformatjudul': return bulkRun(ctx) // format: title
    case 'fmtformatkalimat': return bulkRun(ctx) // format: sentence
    case 'fmtformatkode': return bulkRun(ctx) // format: code
    case 'fmtformathtml': return bulkRun(ctx) // format: html
    case 'fmtformatmarkdown': return bulkRun(ctx) // format: markdown
    case 'fmtformatxml': return bulkRun(ctx) // format: xml
    case 'fmtformatyaml': return bulkRun(ctx) // format: yaml
    case 'fmtformatsql': return bulkRun(ctx) // format: sql
    case 'fmtformatcss': return bulkRun(ctx) // format: css
    case 'fmtformaturl': return bulkRun(ctx) // format: url
    case 'fmtformatemail': return bulkRun(ctx) // format: email
    case 'fmtformatwaktu': return bulkRun(ctx) // format: time
    case 'fmtformattanggal': return bulkRun(ctx) // format: date
    case 'fmtformatukuran': return bulkRun(ctx) // format: bytes
    case 'fmtformatdurasi': return bulkRun(ctx) // format: duration
    case 'fmtformatbinary': return bulkRun(ctx) // format: binary
    case 'fmtformathex': return bulkRun(ctx) // format: hex
    case 'fmtformatteks': return bulkRun(ctx) // format: clean
    case 'fmtformatparagraf': return bulkRun(ctx) // format: paragraph
    case 'fmtformatindent': return bulkRun(ctx) // format: indent
    case 'convkmhm': return bulkRun(ctx) // convert: kmhm
    case 'convhmkm': return bulkRun(ctx) // convert: hmkm
    case 'convkmmi': return bulkRun(ctx) // convert: kmmi
    case 'convmikm': return bulkRun(ctx) // convert: mikm
    case 'convmeterkm': return bulkRun(ctx) // convert: meterkm
    case 'convkmmeter': return bulkRun(ctx) // convert: kmmeter
    case 'convcmeter': return bulkRun(ctx) // convert: cmeter
    case 'convmetercm': return bulkRun(ctx) // convert: metercm
    case 'convmmcm': return bulkRun(ctx) // convert: mmcm
    case 'convcmmm': return bulkRun(ctx) // convert: cmmm
    case 'convkggram': return bulkRun(ctx) // convert: kggram
    case 'convgramkg': return bulkRun(ctx) // convert: gramkg
    case 'convgrammg': return bulkRun(ctx) // convert: grammg
    case 'convmggram': return bulkRun(ctx) // convert: mggram
    case 'convtonkg': return bulkRun(ctx) // convert: tonkg
    case 'convkgton': return bulkRun(ctx) // convert: kgton
    case 'convliterml': return bulkRun(ctx) // convert: literml
    case 'convmlliter': return bulkRun(ctx) // convert: mlliter
    case 'convlitergalon': return bulkRun(ctx) // convert: litergalon
    case 'convgalonliter': return bulkRun(ctx) // convert: galonliter
    case 'convcelciusfahrenheit': return bulkRun(ctx) // convert: cf
    case 'convfahrenheitcelcius': return bulkRun(ctx) // convert: fc
    case 'convcelciuskelvin': return bulkRun(ctx) // convert: ck
    case 'convkelvincelcius': return bulkRun(ctx) // convert: kc
    case 'convcelciusreamur': return bulkRun(ctx) // convert: cr
    case 'convreamurcelcius': return bulkRun(ctx) // convert: rc
    case 'convjammenit': return bulkRun(ctx) // convert: hm
    case 'convmenitjam': return bulkRun(ctx) // convert: mh
    case 'convmenitdetik': return bulkRun(ctx) // convert: ms
    case 'convdetikmenit': return bulkRun(ctx) // convert: sm
    case 'convjamdetik': return bulkRun(ctx) // convert: hs
    case 'convdetikjam': return bulkRun(ctx) // convert: sh
    case 'convharijam': return bulkRun(ctx) // convert: dh
    case 'convjamhari': return bulkRun(ctx) // convert: hd
    case 'convbytekb': return bulkRun(ctx) // convert: bytekb
    case 'convkbbyte': return bulkRun(ctx) // convert: kbbyte
    case 'convkbmb': return bulkRun(ctx) // convert: kbmb
    case 'convmbkb': return bulkRun(ctx) // convert: mbkb
    case 'convmbgb': return bulkRun(ctx) // convert: mbgb
    case 'convgbmb': return bulkRun(ctx) // convert: gbmb
    case 'convgbtb': return bulkRun(ctx) // convert: gbtb
    case 'convtbgb': return bulkRun(ctx) // convert: tbgb
    case 'convmilkm': return bulkRun(ctx) // convert: milekm
    case 'convkmmil': return bulkRun(ctx) // convert: kmmile
    case 'convincicm': return bulkRun(ctx) // convert: incm
    case 'convcminci': return bulkRun(ctx) // convert: cmin
    case 'convfeetmeter': return bulkRun(ctx) // convert: ftm
    case 'convmeterfeet': return bulkRun(ctx) // convert: mft
    case 'convyardmeter': return bulkRun(ctx) // convert: ydm
    case 'convmeteryard': return bulkRun(ctx) // convert: myd
    case 'txtpotong600': return bulkRun(ctx) // tools tambahan
    case 'txtpotong700': return bulkRun(ctx) // tools tambahan
    case 'txtpotong800': return bulkRun(ctx) // tools tambahan
    case 'txtpotong900': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1000': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1100': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1200': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1300': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1400': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1500': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1600': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1700': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1800': return bulkRun(ctx) // tools tambahan
    case 'txtpotong1900': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2000': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2100': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2200': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2300': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2400': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2500': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2600': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2700': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2800': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2900': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3000': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3100': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3200': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3300': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3400': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3500': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3600': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3700': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3800': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3900': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4000': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4100': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4200': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4300': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4400': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4500': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4600': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4700': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4800': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4900': return bulkRun(ctx) // tools tambahan
    case 'txtpotong5000': return bulkRun(ctx) // tools tambahan
    case 'txtulang2': return bulkRun(ctx) // tools tambahan
    case 'txtulang3': return bulkRun(ctx) // tools tambahan
    case 'txtulang4': return bulkRun(ctx) // tools tambahan
    case 'txtulang5': return bulkRun(ctx) // tools tambahan
    case 'txtulang6': return bulkRun(ctx) // tools tambahan
    case 'txtulang7': return bulkRun(ctx) // tools tambahan
    case 'txtulang8': return bulkRun(ctx) // tools tambahan
    case 'txtulang9': return bulkRun(ctx) // tools tambahan
    case 'txtulang10': return bulkRun(ctx) // tools tambahan
    case 'txtulang11': return bulkRun(ctx) // tools tambahan
    case 'txtulang12': return bulkRun(ctx) // tools tambahan
    case 'txtulang13': return bulkRun(ctx) // tools tambahan
    case 'txtulang14': return bulkRun(ctx) // tools tambahan
    case 'txtulang15': return bulkRun(ctx) // tools tambahan
    case 'txtulang16': return bulkRun(ctx) // tools tambahan
    case 'txtulang17': return bulkRun(ctx) // tools tambahan
    case 'txtulang18': return bulkRun(ctx) // tools tambahan
    case 'txtulang19': return bulkRun(ctx) // tools tambahan
    case 'txtulang20': return bulkRun(ctx) // tools tambahan
    case 'txtulang21': return bulkRun(ctx) // tools tambahan
    case 'txtulang22': return bulkRun(ctx) // tools tambahan
    case 'txtulang23': return bulkRun(ctx) // tools tambahan
    case 'txtulang24': return bulkRun(ctx) // tools tambahan
    case 'txtulang25': return bulkRun(ctx) // tools tambahan
    case 'txtulang26': return bulkRun(ctx) // tools tambahan
    case 'txtulang27': return bulkRun(ctx) // tools tambahan
    case 'txtulang28': return bulkRun(ctx) // tools tambahan
    case 'txtulang29': return bulkRun(ctx) // tools tambahan
    case 'txtulang30': return bulkRun(ctx) // tools tambahan
    case 'randpassword6': return bulkRun(ctx) // tools tambahan
    case 'randpassword7': return bulkRun(ctx) // tools tambahan
    case 'randpassword9': return bulkRun(ctx) // tools tambahan
    case 'randpassword11': return bulkRun(ctx) // tools tambahan
    case 'randpassword13': return bulkRun(ctx) // tools tambahan
    case 'randpassword14': return bulkRun(ctx) // tools tambahan
    case 'randpassword15': return bulkRun(ctx) // tools tambahan
    case 'randpassword17': return bulkRun(ctx) // tools tambahan
    case 'randpassword18': return bulkRun(ctx) // tools tambahan
    case 'randpassword19': return bulkRun(ctx) // tools tambahan
    case 'randpassword21': return bulkRun(ctx) // tools tambahan
    case 'randpassword22': return bulkRun(ctx) // tools tambahan
    case 'randpassword23': return bulkRun(ctx) // tools tambahan
    case 'randpassword25': return bulkRun(ctx) // tools tambahan
    case 'randpassword26': return bulkRun(ctx) // tools tambahan
    case 'randpassword27': return bulkRun(ctx) // tools tambahan
    case 'randpassword28': return bulkRun(ctx) // tools tambahan
    case 'randpassword29': return bulkRun(ctx) // tools tambahan
    case 'randpassword30': return bulkRun(ctx) // tools tambahan
    case 'randpassword31': return bulkRun(ctx) // tools tambahan
    case 'randpassword33': return bulkRun(ctx) // tools tambahan
    case 'randpassword34': return bulkRun(ctx) // tools tambahan
    case 'randpassword35': return bulkRun(ctx) // tools tambahan
    case 'randpassword36': return bulkRun(ctx) // tools tambahan
    case 'randpassword37': return bulkRun(ctx) // tools tambahan
    case 'randpassword38': return bulkRun(ctx) // tools tambahan
    case 'randpassword39': return bulkRun(ctx) // tools tambahan
    case 'randpassword40': return bulkRun(ctx) // tools tambahan
    case 'randpassword41': return bulkRun(ctx) // tools tambahan
    case 'randpassword42': return bulkRun(ctx) // tools tambahan
    case 'randpassword43': return bulkRun(ctx) // tools tambahan
    case 'randpassword44': return bulkRun(ctx) // tools tambahan
    case 'randpassword45': return bulkRun(ctx) // tools tambahan
    case 'randpassword46': return bulkRun(ctx) // tools tambahan
    case 'randpassword47': return bulkRun(ctx) // tools tambahan
    case 'randpassword48': return bulkRun(ctx) // tools tambahan
    case 'randpassword49': return bulkRun(ctx) // tools tambahan
    case 'randpassword50': return bulkRun(ctx) // tools tambahan
    case 'randpassword51': return bulkRun(ctx) // tools tambahan
    case 'randpassword52': return bulkRun(ctx) // tools tambahan
    case 'randpassword53': return bulkRun(ctx) // tools tambahan
    case 'randpassword54': return bulkRun(ctx) // tools tambahan
    case 'randpassword55': return bulkRun(ctx) // tools tambahan
    case 'randpassword56': return bulkRun(ctx) // tools tambahan
    case 'randpassword57': return bulkRun(ctx) // tools tambahan
    case 'randpassword58': return bulkRun(ctx) // tools tambahan
    case 'randpassword59': return bulkRun(ctx) // tools tambahan
    case 'randpassword60': return bulkRun(ctx) // tools tambahan
    case 'randpassword61': return bulkRun(ctx) // tools tambahan
    case 'randpassword62': return bulkRun(ctx) // tools tambahan
    case 'randpassword63': return bulkRun(ctx) // tools tambahan
    case 'randpassword64': return bulkRun(ctx) // tools tambahan
    case 'randangka20': return bulkRun(ctx) // tools tambahan
    case 'randangka30': return bulkRun(ctx) // tools tambahan
    case 'randangka40': return bulkRun(ctx) // tools tambahan
    case 'randangka50': return bulkRun(ctx) // tools tambahan
    case 'randangka60': return bulkRun(ctx) // tools tambahan
    case 'randangka70': return bulkRun(ctx) // tools tambahan
    case 'randangka80': return bulkRun(ctx) // tools tambahan
    case 'randangka90': return bulkRun(ctx) // tools tambahan
    case 'randangka110': return bulkRun(ctx) // tools tambahan
    case 'randangka120': return bulkRun(ctx) // tools tambahan
    case 'randangka130': return bulkRun(ctx) // tools tambahan
    case 'randangka140': return bulkRun(ctx) // tools tambahan
    case 'randangka150': return bulkRun(ctx) // tools tambahan
    case 'randangka160': return bulkRun(ctx) // tools tambahan
    case 'randangka170': return bulkRun(ctx) // tools tambahan
    case 'randangka180': return bulkRun(ctx) // tools tambahan
    case 'randangka190': return bulkRun(ctx) // tools tambahan
    case 'randangka200': return bulkRun(ctx) // tools tambahan
    case 'randangka210': return bulkRun(ctx) // tools tambahan
    case 'randangka220': return bulkRun(ctx) // tools tambahan
    case 'randangka230': return bulkRun(ctx) // tools tambahan
    case 'randangka240': return bulkRun(ctx) // tools tambahan
    case 'randangka250': return bulkRun(ctx) // tools tambahan
    case 'randangka260': return bulkRun(ctx) // tools tambahan
    case 'randangka270': return bulkRun(ctx) // tools tambahan
    case 'randangka280': return bulkRun(ctx) // tools tambahan
    case 'randangka290': return bulkRun(ctx) // tools tambahan
    case 'randangka300': return bulkRun(ctx) // tools tambahan
    case 'randangka310': return bulkRun(ctx) // tools tambahan
    case 'randangka320': return bulkRun(ctx) // tools tambahan
    case 'randangka330': return bulkRun(ctx) // tools tambahan
    case 'randangka340': return bulkRun(ctx) // tools tambahan
    case 'randangka350': return bulkRun(ctx) // tools tambahan
    case 'randangka360': return bulkRun(ctx) // tools tambahan
    case 'randangka370': return bulkRun(ctx) // tools tambahan
    case 'randangka380': return bulkRun(ctx) // tools tambahan
    case 'randangka390': return bulkRun(ctx) // tools tambahan
    case 'randangka400': return bulkRun(ctx) // tools tambahan
    case 'randangka410': return bulkRun(ctx) // tools tambahan
    case 'randangka420': return bulkRun(ctx) // tools tambahan
    case 'randangka430': return bulkRun(ctx) // tools tambahan
    case 'randangka440': return bulkRun(ctx) // tools tambahan
    case 'randangka450': return bulkRun(ctx) // tools tambahan
    case 'randangka460': return bulkRun(ctx) // tools tambahan
    case 'randangka470': return bulkRun(ctx) // tools tambahan
    case 'randangka480': return bulkRun(ctx) // tools tambahan
    case 'randangka490': return bulkRun(ctx) // tools tambahan
    case 'randangka500': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat5': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat6': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat7': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat8': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat9': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat10': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat11': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat12': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat13': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat14': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat15': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat16': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat17': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat18': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat19': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat20': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat21': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat22': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat23': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat24': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat25': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat26': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat27': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat28': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat29': return bulkRun(ctx) // tools tambahan
    case 'mathpangkat30': return bulkRun(ctx) // tools tambahan
    case 'dateplus1': return bulkRun(ctx) // tools tambahan
    case 'dateminus1': return bulkRun(ctx) // tools tambahan
    case 'dateplus2': return bulkRun(ctx) // tools tambahan
    case 'dateminus2': return bulkRun(ctx) // tools tambahan
    case 'dateplus3': return bulkRun(ctx) // tools tambahan
    case 'dateminus3': return bulkRun(ctx) // tools tambahan
    case 'dateplus4': return bulkRun(ctx) // tools tambahan
    case 'dateminus4': return bulkRun(ctx) // tools tambahan
    case 'dateplus5': return bulkRun(ctx) // tools tambahan
    case 'dateminus5': return bulkRun(ctx) // tools tambahan
    case 'dateplus6': return bulkRun(ctx) // tools tambahan
    case 'dateminus6': return bulkRun(ctx) // tools tambahan
    case 'dateplus7': return bulkRun(ctx) // tools tambahan
    case 'dateminus7': return bulkRun(ctx) // tools tambahan
    case 'dateplus8': return bulkRun(ctx) // tools tambahan
    case 'dateminus8': return bulkRun(ctx) // tools tambahan
    case 'dateplus9': return bulkRun(ctx) // tools tambahan
    case 'dateminus9': return bulkRun(ctx) // tools tambahan
    case 'dateplus10': return bulkRun(ctx) // tools tambahan
    case 'dateminus10': return bulkRun(ctx) // tools tambahan
    case 'dateplus11': return bulkRun(ctx) // tools tambahan
    case 'dateminus11': return bulkRun(ctx) // tools tambahan
    case 'dateplus12': return bulkRun(ctx) // tools tambahan
    case 'dateminus12': return bulkRun(ctx) // tools tambahan
    case 'dateplus13': return bulkRun(ctx) // tools tambahan
    case 'dateminus13': return bulkRun(ctx) // tools tambahan
    case 'dateplus14': return bulkRun(ctx) // tools tambahan
    case 'dateminus14': return bulkRun(ctx) // tools tambahan
    case 'dateplus15': return bulkRun(ctx) // tools tambahan
    case 'dateminus15': return bulkRun(ctx) // tools tambahan
    case 'dateplus16': return bulkRun(ctx) // tools tambahan
    case 'dateminus16': return bulkRun(ctx) // tools tambahan
    case 'dateplus17': return bulkRun(ctx) // tools tambahan
    case 'dateminus17': return bulkRun(ctx) // tools tambahan
    case 'dateplus18': return bulkRun(ctx) // tools tambahan
    case 'dateminus18': return bulkRun(ctx) // tools tambahan
    case 'dateplus19': return bulkRun(ctx) // tools tambahan
    case 'dateminus19': return bulkRun(ctx) // tools tambahan
    case 'dateplus20': return bulkRun(ctx) // tools tambahan
    case 'dateminus20': return bulkRun(ctx) // tools tambahan
    case 'dateplus21': return bulkRun(ctx) // tools tambahan
    case 'dateminus21': return bulkRun(ctx) // tools tambahan
    case 'dateplus22': return bulkRun(ctx) // tools tambahan
    case 'dateminus22': return bulkRun(ctx) // tools tambahan
    case 'dateplus23': return bulkRun(ctx) // tools tambahan
    case 'dateminus23': return bulkRun(ctx) // tools tambahan
    case 'dateplus24': return bulkRun(ctx) // tools tambahan
    case 'dateminus24': return bulkRun(ctx) // tools tambahan
    case 'dateplus25': return bulkRun(ctx) // tools tambahan
    case 'dateminus25': return bulkRun(ctx) // tools tambahan
    case 'dateplus26': return bulkRun(ctx) // tools tambahan
    case 'dateminus26': return bulkRun(ctx) // tools tambahan
    case 'dateplus27': return bulkRun(ctx) // tools tambahan
    case 'dateminus27': return bulkRun(ctx) // tools tambahan
    case 'dateplus28': return bulkRun(ctx) // tools tambahan
    case 'dateminus28': return bulkRun(ctx) // tools tambahan
    case 'dateplus29': return bulkRun(ctx) // tools tambahan
    case 'dateminus29': return bulkRun(ctx) // tools tambahan
    case 'dateplus30': return bulkRun(ctx) // tools tambahan
    case 'dateminus30': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal0': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal1': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal2': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal3': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal4': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal5': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal6': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal7': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal8': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal9': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal10': return bulkRun(ctx) // tools tambahan
    case 'txtwrap20': return bulkRun(ctx) // tools tambahan
    case 'txtwrap25': return bulkRun(ctx) // tools tambahan
    case 'txtwrap30': return bulkRun(ctx) // tools tambahan
    case 'txtwrap35': return bulkRun(ctx) // tools tambahan
    case 'txtwrap40': return bulkRun(ctx) // tools tambahan
    case 'txtwrap45': return bulkRun(ctx) // tools tambahan
    case 'txtwrap50': return bulkRun(ctx) // tools tambahan
    case 'txtwrap55': return bulkRun(ctx) // tools tambahan
    case 'txtwrap60': return bulkRun(ctx) // tools tambahan
    case 'txtwrap65': return bulkRun(ctx) // tools tambahan
    case 'txtwrap70': return bulkRun(ctx) // tools tambahan
    case 'txtwrap75': return bulkRun(ctx) // tools tambahan
    case 'txtwrap80': return bulkRun(ctx) // tools tambahan
    case 'txtwrap85': return bulkRun(ctx) // tools tambahan
    case 'txtwrap90': return bulkRun(ctx) // tools tambahan
    case 'txtwrap95': return bulkRun(ctx) // tools tambahan
    case 'txtwrap100': return bulkRun(ctx) // tools tambahan
    case 'randotp5': return bulkRun(ctx) // tools tambahan
    case 'randotp7': return bulkRun(ctx) // tools tambahan
    case 'randotp9': return bulkRun(ctx) // tools tambahan
    case 'randotp10': return bulkRun(ctx) // tools tambahan
    case 'randotp11': return bulkRun(ctx) // tools tambahan
    case 'randotp12': return bulkRun(ctx) // tools tambahan
    case 'randotp13': return bulkRun(ctx) // tools tambahan
    case 'randotp14': return bulkRun(ctx) // tools tambahan
    case 'randotp15': return bulkRun(ctx) // tools tambahan
    case 'randotp16': return bulkRun(ctx) // tools tambahan
    case 'randotp17': return bulkRun(ctx) // tools tambahan
    case 'randotp18': return bulkRun(ctx) // tools tambahan
    case 'randotp19': return bulkRun(ctx) // tools tambahan
    case 'randotp20': return bulkRun(ctx) // tools tambahan
    case 'randotp21': return bulkRun(ctx) // tools tambahan
    case 'randotp22': return bulkRun(ctx) // tools tambahan
    case 'randotp23': return bulkRun(ctx) // tools tambahan
    case 'randotp24': return bulkRun(ctx) // tools tambahan
    case 'randotp25': return bulkRun(ctx) // tools tambahan
    case 'randotp26': return bulkRun(ctx) // tools tambahan
    case 'randotp27': return bulkRun(ctx) // tools tambahan
    case 'randotp28': return bulkRun(ctx) // tools tambahan
    case 'randotp29': return bulkRun(ctx) // tools tambahan
    case 'randotp30': return bulkRun(ctx) // tools tambahan
    case 'randotp31': return bulkRun(ctx) // tools tambahan
    case 'randotp32': return bulkRun(ctx) // tools tambahan
    case 'randpin5': return bulkRun(ctx) // tools tambahan
    case 'randpin7': return bulkRun(ctx) // tools tambahan
    case 'randpin9': return bulkRun(ctx) // tools tambahan
    case 'randpin10': return bulkRun(ctx) // tools tambahan
    case 'randpin11': return bulkRun(ctx) // tools tambahan
    case 'randpin12': return bulkRun(ctx) // tools tambahan
    case 'randpin13': return bulkRun(ctx) // tools tambahan
    case 'randpin14': return bulkRun(ctx) // tools tambahan
    case 'randpin15': return bulkRun(ctx) // tools tambahan
    case 'randpin16': return bulkRun(ctx) // tools tambahan
    case 'mathakar2': return bulkRun(ctx) // tools tambahan
    case 'mathakar4': return bulkRun(ctx) // tools tambahan
    case 'mathakar5': return bulkRun(ctx) // tools tambahan
    case 'mathakar6': return bulkRun(ctx) // tools tambahan
    case 'mathakar7': return bulkRun(ctx) // tools tambahan
    case 'mathakar8': return bulkRun(ctx) // tools tambahan
    case 'mathakar9': return bulkRun(ctx) // tools tambahan
    case 'mathakar10': return bulkRun(ctx) // tools tambahan
    case 'txtkata20': return bulkRun(ctx) // tools tambahan
    case 'txtkata30': return bulkRun(ctx) // tools tambahan
    case 'txtkata40': return bulkRun(ctx) // tools tambahan
    case 'txtkata50': return bulkRun(ctx) // tools tambahan
    case 'txtkata60': return bulkRun(ctx) // tools tambahan
    case 'txtkata70': return bulkRun(ctx) // tools tambahan
    case 'txtkata80': return bulkRun(ctx) // tools tambahan
    case 'txtkata90': return bulkRun(ctx) // tools tambahan
    case 'txtkata100': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan1': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan1': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan2': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan2': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan3': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan3': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan4': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan4': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan5': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan5': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan6': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan6': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan7': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan7': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan8': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan8': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan9': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan9': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan10': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan10': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan11': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan11': return bulkRun(ctx) // tools tambahan
    case 'dateplusbulan12': return bulkRun(ctx) // tools tambahan
    case 'dateminusbulan12': return bulkRun(ctx) // tools tambahan
    case 'txtawal10': return bulkRun(ctx) // tools tambahan
    case 'txtawal15': return bulkRun(ctx) // tools tambahan
    case 'txtawal20': return bulkRun(ctx) // tools tambahan
    case 'txtawal25': return bulkRun(ctx) // tools tambahan
    case 'txtawal30': return bulkRun(ctx) // tools tambahan
    case 'txtawal35': return bulkRun(ctx) // tools tambahan
    case 'txtawal40': return bulkRun(ctx) // tools tambahan
    case 'txtawal45': return bulkRun(ctx) // tools tambahan
    case 'txtawal50': return bulkRun(ctx) // tools tambahan
    case 'txtawal55': return bulkRun(ctx) // tools tambahan
    case 'txtawal60': return bulkRun(ctx) // tools tambahan
    case 'txtawal65': return bulkRun(ctx) // tools tambahan
    case 'txtawal70': return bulkRun(ctx) // tools tambahan
    case 'txtawal75': return bulkRun(ctx) // tools tambahan
    case 'txtawal80': return bulkRun(ctx) // tools tambahan
    case 'txtawal85': return bulkRun(ctx) // tools tambahan
    case 'txtawal90': return bulkRun(ctx) // tools tambahan
    case 'txtawal95': return bulkRun(ctx) // tools tambahan
    case 'txtawal100': return bulkRun(ctx) // tools tambahan
    case 'txtakhir10': return bulkRun(ctx) // tools tambahan
    case 'txtakhir15': return bulkRun(ctx) // tools tambahan
    case 'txtakhir20': return bulkRun(ctx) // tools tambahan
    case 'txtakhir25': return bulkRun(ctx) // tools tambahan
    case 'txtakhir30': return bulkRun(ctx) // tools tambahan
    case 'txtakhir35': return bulkRun(ctx) // tools tambahan
    case 'txtakhir40': return bulkRun(ctx) // tools tambahan
    case 'txtakhir45': return bulkRun(ctx) // tools tambahan
    case 'txtakhir50': return bulkRun(ctx) // tools tambahan
    case 'txtakhir55': return bulkRun(ctx) // tools tambahan
    case 'txtakhir60': return bulkRun(ctx) // tools tambahan
    case 'txtakhir65': return bulkRun(ctx) // tools tambahan
    case 'txtakhir70': return bulkRun(ctx) // tools tambahan
    case 'txtakhir75': return bulkRun(ctx) // tools tambahan
    case 'txtakhir80': return bulkRun(ctx) // tools tambahan
    case 'txtakhir85': return bulkRun(ctx) // tools tambahan
    // ===== CATEGORY: tools advanced (600 fitur tambahan) =====
    case 'txtpotong2850': return bulkRun(ctx) // tools tambahan
    case 'txtpotong2950': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3050': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3150': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3250': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3350': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3450': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3550': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3650': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3750': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3850': return bulkRun(ctx) // tools tambahan
    case 'txtpotong3950': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4050': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4150': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4250': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4350': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4450': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4550': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4650': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4750': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4850': return bulkRun(ctx) // tools tambahan
    case 'txtpotong4950': return bulkRun(ctx) // tools tambahan
    case 'txtawal110': return bulkRun(ctx) // tools tambahan
    case 'txtawal120': return bulkRun(ctx) // tools tambahan
    case 'txtawal130': return bulkRun(ctx) // tools tambahan
    case 'txtawal140': return bulkRun(ctx) // tools tambahan
    case 'txtawal150': return bulkRun(ctx) // tools tambahan
    case 'txtawal160': return bulkRun(ctx) // tools tambahan
    case 'txtawal170': return bulkRun(ctx) // tools tambahan
    case 'txtawal180': return bulkRun(ctx) // tools tambahan
    case 'txtawal190': return bulkRun(ctx) // tools tambahan
    case 'txtawal200': return bulkRun(ctx) // tools tambahan
    case 'txtawal210': return bulkRun(ctx) // tools tambahan
    case 'txtawal220': return bulkRun(ctx) // tools tambahan
    case 'txtawal230': return bulkRun(ctx) // tools tambahan
    case 'txtawal240': return bulkRun(ctx) // tools tambahan
    case 'txtawal250': return bulkRun(ctx) // tools tambahan
    case 'txtawal260': return bulkRun(ctx) // tools tambahan
    case 'txtawal270': return bulkRun(ctx) // tools tambahan
    case 'txtawal280': return bulkRun(ctx) // tools tambahan
    case 'txtawal290': return bulkRun(ctx) // tools tambahan
    case 'txtawal300': return bulkRun(ctx) // tools tambahan
    case 'txtawal310': return bulkRun(ctx) // tools tambahan
    case 'txtawal320': return bulkRun(ctx) // tools tambahan
    case 'txtawal330': return bulkRun(ctx) // tools tambahan
    case 'txtawal340': return bulkRun(ctx) // tools tambahan
    case 'txtawal350': return bulkRun(ctx) // tools tambahan
    case 'txtawal360': return bulkRun(ctx) // tools tambahan
    case 'txtawal370': return bulkRun(ctx) // tools tambahan
    case 'txtawal380': return bulkRun(ctx) // tools tambahan
    case 'txtawal390': return bulkRun(ctx) // tools tambahan
    case 'txtawal400': return bulkRun(ctx) // tools tambahan
    case 'txtawal410': return bulkRun(ctx) // tools tambahan
    case 'txtawal420': return bulkRun(ctx) // tools tambahan
    case 'txtawal430': return bulkRun(ctx) // tools tambahan
    case 'txtawal440': return bulkRun(ctx) // tools tambahan
    case 'txtawal450': return bulkRun(ctx) // tools tambahan
    case 'txtawal460': return bulkRun(ctx) // tools tambahan
    case 'txtawal470': return bulkRun(ctx) // tools tambahan
    case 'txtawal480': return bulkRun(ctx) // tools tambahan
    case 'txtawal490': return bulkRun(ctx) // tools tambahan
    case 'txtawal500': return bulkRun(ctx) // tools tambahan
    case 'txtawal510': return bulkRun(ctx) // tools tambahan
    case 'txtawal520': return bulkRun(ctx) // tools tambahan
    case 'txtawal530': return bulkRun(ctx) // tools tambahan
    case 'txtawal540': return bulkRun(ctx) // tools tambahan
    case 'txtawal550': return bulkRun(ctx) // tools tambahan
    case 'txtawal560': return bulkRun(ctx) // tools tambahan
    case 'txtawal570': return bulkRun(ctx) // tools tambahan
    case 'txtawal580': return bulkRun(ctx) // tools tambahan
    case 'txtawal590': return bulkRun(ctx) // tools tambahan
    case 'txtawal600': return bulkRun(ctx) // tools tambahan
    case 'txtawal610': return bulkRun(ctx) // tools tambahan
    case 'txtawal620': return bulkRun(ctx) // tools tambahan
    case 'txtawal630': return bulkRun(ctx) // tools tambahan
    case 'txtawal640': return bulkRun(ctx) // tools tambahan
    case 'txtawal650': return bulkRun(ctx) // tools tambahan
    case 'txtawal660': return bulkRun(ctx) // tools tambahan
    case 'txtawal670': return bulkRun(ctx) // tools tambahan
    case 'txtawal680': return bulkRun(ctx) // tools tambahan
    case 'txtawal690': return bulkRun(ctx) // tools tambahan
    case 'txtawal700': return bulkRun(ctx) // tools tambahan
    case 'txtawal710': return bulkRun(ctx) // tools tambahan
    case 'txtawal720': return bulkRun(ctx) // tools tambahan
    case 'txtawal730': return bulkRun(ctx) // tools tambahan
    case 'txtawal740': return bulkRun(ctx) // tools tambahan
    case 'txtawal750': return bulkRun(ctx) // tools tambahan
    case 'txtawal760': return bulkRun(ctx) // tools tambahan
    case 'txtawal770': return bulkRun(ctx) // tools tambahan
    case 'txtawal780': return bulkRun(ctx) // tools tambahan
    case 'txtawal790': return bulkRun(ctx) // tools tambahan
    case 'txtawal800': return bulkRun(ctx) // tools tambahan
    case 'txtawal810': return bulkRun(ctx) // tools tambahan
    case 'txtawal820': return bulkRun(ctx) // tools tambahan
    case 'txtawal830': return bulkRun(ctx) // tools tambahan
    case 'txtawal840': return bulkRun(ctx) // tools tambahan
    case 'txtawal850': return bulkRun(ctx) // tools tambahan
    case 'txtawal860': return bulkRun(ctx) // tools tambahan
    case 'txtawal870': return bulkRun(ctx) // tools tambahan
    case 'txtawal880': return bulkRun(ctx) // tools tambahan
    case 'txtawal890': return bulkRun(ctx) // tools tambahan
    case 'txtawal900': return bulkRun(ctx) // tools tambahan
    case 'txtawal910': return bulkRun(ctx) // tools tambahan
    case 'txtawal920': return bulkRun(ctx) // tools tambahan
    case 'txtawal930': return bulkRun(ctx) // tools tambahan
    case 'txtawal940': return bulkRun(ctx) // tools tambahan
    case 'txtawal950': return bulkRun(ctx) // tools tambahan
    case 'txtawal960': return bulkRun(ctx) // tools tambahan
    case 'txtawal970': return bulkRun(ctx) // tools tambahan
    case 'txtawal980': return bulkRun(ctx) // tools tambahan
    case 'txtawal990': return bulkRun(ctx) // tools tambahan
    case 'txtawal1000': return bulkRun(ctx) // tools tambahan
    case 'txtakhir110': return bulkRun(ctx) // tools tambahan
    case 'txtakhir120': return bulkRun(ctx) // tools tambahan
    case 'txtakhir130': return bulkRun(ctx) // tools tambahan
    case 'txtakhir140': return bulkRun(ctx) // tools tambahan
    case 'txtakhir150': return bulkRun(ctx) // tools tambahan
    case 'txtakhir160': return bulkRun(ctx) // tools tambahan
    case 'txtakhir170': return bulkRun(ctx) // tools tambahan
    case 'txtakhir180': return bulkRun(ctx) // tools tambahan
    case 'txtakhir190': return bulkRun(ctx) // tools tambahan
    case 'txtakhir200': return bulkRun(ctx) // tools tambahan
    case 'txtakhir210': return bulkRun(ctx) // tools tambahan
    case 'txtakhir220': return bulkRun(ctx) // tools tambahan
    case 'txtakhir230': return bulkRun(ctx) // tools tambahan
    case 'txtakhir240': return bulkRun(ctx) // tools tambahan
    case 'txtakhir250': return bulkRun(ctx) // tools tambahan
    case 'txtakhir260': return bulkRun(ctx) // tools tambahan
    case 'txtakhir270': return bulkRun(ctx) // tools tambahan
    case 'txtakhir280': return bulkRun(ctx) // tools tambahan
    case 'txtakhir290': return bulkRun(ctx) // tools tambahan
    case 'txtakhir300': return bulkRun(ctx) // tools tambahan
    case 'txtakhir310': return bulkRun(ctx) // tools tambahan
    case 'txtakhir320': return bulkRun(ctx) // tools tambahan
    case 'txtakhir330': return bulkRun(ctx) // tools tambahan
    case 'txtakhir340': return bulkRun(ctx) // tools tambahan
    case 'txtakhir350': return bulkRun(ctx) // tools tambahan
    case 'txtakhir360': return bulkRun(ctx) // tools tambahan
    case 'txtakhir370': return bulkRun(ctx) // tools tambahan
    case 'txtakhir380': return bulkRun(ctx) // tools tambahan
    case 'txtakhir390': return bulkRun(ctx) // tools tambahan
    case 'txtakhir400': return bulkRun(ctx) // tools tambahan
    case 'txtakhir410': return bulkRun(ctx) // tools tambahan
    case 'txtakhir420': return bulkRun(ctx) // tools tambahan
    case 'txtakhir430': return bulkRun(ctx) // tools tambahan
    case 'txtakhir440': return bulkRun(ctx) // tools tambahan
    case 'txtakhir450': return bulkRun(ctx) // tools tambahan
    case 'txtakhir460': return bulkRun(ctx) // tools tambahan
    case 'txtakhir470': return bulkRun(ctx) // tools tambahan
    case 'txtakhir480': return bulkRun(ctx) // tools tambahan
    case 'txtakhir490': return bulkRun(ctx) // tools tambahan
    case 'txtakhir500': return bulkRun(ctx) // tools tambahan
    case 'txtakhir510': return bulkRun(ctx) // tools tambahan
    case 'txtakhir520': return bulkRun(ctx) // tools tambahan
    case 'txtakhir530': return bulkRun(ctx) // tools tambahan
    case 'txtakhir540': return bulkRun(ctx) // tools tambahan
    case 'txtakhir550': return bulkRun(ctx) // tools tambahan
    case 'txtakhir560': return bulkRun(ctx) // tools tambahan
    case 'txtakhir570': return bulkRun(ctx) // tools tambahan
    case 'txtakhir580': return bulkRun(ctx) // tools tambahan
    case 'txtakhir590': return bulkRun(ctx) // tools tambahan
    case 'txtakhir600': return bulkRun(ctx) // tools tambahan
    case 'txtakhir610': return bulkRun(ctx) // tools tambahan
    case 'txtakhir620': return bulkRun(ctx) // tools tambahan
    case 'txtakhir630': return bulkRun(ctx) // tools tambahan
    case 'txtakhir640': return bulkRun(ctx) // tools tambahan
    case 'txtakhir650': return bulkRun(ctx) // tools tambahan
    case 'txtakhir660': return bulkRun(ctx) // tools tambahan
    case 'txtakhir670': return bulkRun(ctx) // tools tambahan
    case 'txtakhir680': return bulkRun(ctx) // tools tambahan
    case 'txtakhir690': return bulkRun(ctx) // tools tambahan
    case 'txtakhir700': return bulkRun(ctx) // tools tambahan
    case 'txtakhir710': return bulkRun(ctx) // tools tambahan
    case 'txtakhir720': return bulkRun(ctx) // tools tambahan
    case 'txtakhir730': return bulkRun(ctx) // tools tambahan
    case 'txtakhir740': return bulkRun(ctx) // tools tambahan
    case 'txtakhir750': return bulkRun(ctx) // tools tambahan
    case 'txtakhir760': return bulkRun(ctx) // tools tambahan
    case 'txtakhir770': return bulkRun(ctx) // tools tambahan
    case 'txtakhir780': return bulkRun(ctx) // tools tambahan
    case 'txtakhir790': return bulkRun(ctx) // tools tambahan
    case 'txtakhir800': return bulkRun(ctx) // tools tambahan
    case 'txtakhir810': return bulkRun(ctx) // tools tambahan
    case 'txtakhir820': return bulkRun(ctx) // tools tambahan
    case 'txtakhir830': return bulkRun(ctx) // tools tambahan
    case 'txtakhir840': return bulkRun(ctx) // tools tambahan
    case 'txtakhir850': return bulkRun(ctx) // tools tambahan
    case 'txtakhir860': return bulkRun(ctx) // tools tambahan
    case 'txtakhir870': return bulkRun(ctx) // tools tambahan
    case 'txtakhir880': return bulkRun(ctx) // tools tambahan
    case 'txtakhir890': return bulkRun(ctx) // tools tambahan
    case 'txtakhir900': return bulkRun(ctx) // tools tambahan
    case 'txtakhir910': return bulkRun(ctx) // tools tambahan
    case 'txtakhir920': return bulkRun(ctx) // tools tambahan
    case 'txtakhir930': return bulkRun(ctx) // tools tambahan
    case 'txtakhir940': return bulkRun(ctx) // tools tambahan
    case 'txtakhir950': return bulkRun(ctx) // tools tambahan
    case 'txtakhir960': return bulkRun(ctx) // tools tambahan
    case 'txtakhir970': return bulkRun(ctx) // tools tambahan
    case 'txtakhir980': return bulkRun(ctx) // tools tambahan
    case 'txtakhir990': return bulkRun(ctx) // tools tambahan
    case 'txtakhir1000': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus10': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus15': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus20': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus25': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus30': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus35': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus40': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus45': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus50': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus55': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus60': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus65': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus70': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus75': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus80': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus85': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus90': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus95': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus100': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus105': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus110': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus115': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus120': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus125': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus130': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus135': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus140': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus145': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus150': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus155': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus160': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus165': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus170': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus175': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus180': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus185': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus190': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus195': return bulkRun(ctx) // tools tambahan
    case 'txtbungkus200': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris2': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris3': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris4': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris5': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris6': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris7': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris8': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris9': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris10': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris11': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris12': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris13': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris14': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris15': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris16': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris17': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris18': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris19': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris20': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris21': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris22': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris23': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris24': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris25': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris26': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris27': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris28': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris29': return bulkRun(ctx) // tools tambahan
    case 'txtulangbaris30': return bulkRun(ctx) // tools tambahan
    case 'randpassword68': return bulkRun(ctx) // tools tambahan
    case 'randpassword72': return bulkRun(ctx) // tools tambahan
    case 'randpassword76': return bulkRun(ctx) // tools tambahan
    case 'randpassword80': return bulkRun(ctx) // tools tambahan
    case 'randpassword84': return bulkRun(ctx) // tools tambahan
    case 'randpassword88': return bulkRun(ctx) // tools tambahan
    case 'randpassword92': return bulkRun(ctx) // tools tambahan
    case 'randpassword96': return bulkRun(ctx) // tools tambahan
    case 'randpassword100': return bulkRun(ctx) // tools tambahan
    case 'randpassword104': return bulkRun(ctx) // tools tambahan
    case 'randpassword108': return bulkRun(ctx) // tools tambahan
    case 'randpassword112': return bulkRun(ctx) // tools tambahan
    case 'randpassword116': return bulkRun(ctx) // tools tambahan
    case 'randpassword120': return bulkRun(ctx) // tools tambahan
    case 'randpassword124': return bulkRun(ctx) // tools tambahan
    case 'randpassword128': return bulkRun(ctx) // tools tambahan
    case 'randpin17': return bulkRun(ctx) // tools tambahan
    case 'randpin18': return bulkRun(ctx) // tools tambahan
    case 'randpin19': return bulkRun(ctx) // tools tambahan
    case 'randpin20': return bulkRun(ctx) // tools tambahan
    case 'mathakar11': return bulkRun(ctx) // tools tambahan
    case 'mathakar12': return bulkRun(ctx) // tools tambahan
    case 'mathakar13': return bulkRun(ctx) // tools tambahan
    case 'mathakar14': return bulkRun(ctx) // tools tambahan
    case 'mathakar15': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal11': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal12': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal13': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal14': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal15': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal16': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal17': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal18': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal19': return bulkRun(ctx) // tools tambahan
    case 'mathdesimal20': return bulkRun(ctx) // tools tambahan
    case 'randmax100': return bulkRun(ctx) // tools tambahan
    case 'randmax150': return bulkRun(ctx) // tools tambahan
    case 'randmax200': return bulkRun(ctx) // tools tambahan
    case 'randmax250': return bulkRun(ctx) // tools tambahan
    case 'randmax300': return bulkRun(ctx) // tools tambahan
    case 'randmax350': return bulkRun(ctx) // tools tambahan
    case 'randmax400': return bulkRun(ctx) // tools tambahan
    case 'randmax450': return bulkRun(ctx) // tools tambahan
    case 'randmax500': return bulkRun(ctx) // tools tambahan
    case 'randmax550': return bulkRun(ctx) // tools tambahan
    case 'randmax600': return bulkRun(ctx) // tools tambahan
    case 'randmax650': return bulkRun(ctx) // tools tambahan
    case 'randmax700': return bulkRun(ctx) // tools tambahan
    case 'randmax750': return bulkRun(ctx) // tools tambahan
    case 'randmax800': return bulkRun(ctx) // tools tambahan
    case 'randmax850': return bulkRun(ctx) // tools tambahan
    case 'randmax900': return bulkRun(ctx) // tools tambahan
    case 'randmax950': return bulkRun(ctx) // tools tambahan
    case 'randmax1000': return bulkRun(ctx) // tools tambahan
    case 'randmax1050': return bulkRun(ctx) // tools tambahan
    case 'randmax1100': return bulkRun(ctx) // tools tambahan
    case 'randmax1150': return bulkRun(ctx) // tools tambahan
    case 'randmax1200': return bulkRun(ctx) // tools tambahan
    case 'randmax1250': return bulkRun(ctx) // tools tambahan
    case 'randmax1300': return bulkRun(ctx) // tools tambahan
    case 'randmax1350': return bulkRun(ctx) // tools tambahan
    case 'randmax1400': return bulkRun(ctx) // tools tambahan
    case 'randmax1450': return bulkRun(ctx) // tools tambahan
    case 'randmax1500': return bulkRun(ctx) // tools tambahan
    case 'randmax1550': return bulkRun(ctx) // tools tambahan
    case 'randmax1600': return bulkRun(ctx) // tools tambahan
    case 'randmax1650': return bulkRun(ctx) // tools tambahan
    case 'randmax1700': return bulkRun(ctx) // tools tambahan
    case 'randmax1750': return bulkRun(ctx) // tools tambahan
    case 'randmax1800': return bulkRun(ctx) // tools tambahan
    case 'randmax1850': return bulkRun(ctx) // tools tambahan
    case 'randmax1900': return bulkRun(ctx) // tools tambahan
    case 'randmax1950': return bulkRun(ctx) // tools tambahan
    case 'randmax2000': return bulkRun(ctx) // tools tambahan
    case 'randmax2050': return bulkRun(ctx) // tools tambahan
    case 'randmax2100': return bulkRun(ctx) // tools tambahan
    case 'randmax2150': return bulkRun(ctx) // tools tambahan
    case 'randmax2200': return bulkRun(ctx) // tools tambahan
    case 'randmax2250': return bulkRun(ctx) // tools tambahan
    case 'randmax2300': return bulkRun(ctx) // tools tambahan
    case 'randmax2350': return bulkRun(ctx) // tools tambahan
    case 'randmax2400': return bulkRun(ctx) // tools tambahan
    case 'randmax2450': return bulkRun(ctx) // tools tambahan
    case 'randmax2500': return bulkRun(ctx) // tools tambahan
    case 'randmax2550': return bulkRun(ctx) // tools tambahan
    case 'randmax2600': return bulkRun(ctx) // tools tambahan
    case 'randmax2650': return bulkRun(ctx) // tools tambahan
    case 'randmax2700': return bulkRun(ctx) // tools tambahan
    case 'randmax2750': return bulkRun(ctx) // tools tambahan
    case 'randmax2800': return bulkRun(ctx) // tools tambahan
    case 'randmax2850': return bulkRun(ctx) // tools tambahan
    case 'randmax2900': return bulkRun(ctx) // tools tambahan
    case 'randmax2950': return bulkRun(ctx) // tools tambahan
    case 'randmax3000': return bulkRun(ctx) // tools tambahan
    case 'randmax3050': return bulkRun(ctx) // tools tambahan
    case 'randmax3100': return bulkRun(ctx) // tools tambahan
    case 'randmax3150': return bulkRun(ctx) // tools tambahan
    case 'randmax3200': return bulkRun(ctx) // tools tambahan
    case 'randmax3250': return bulkRun(ctx) // tools tambahan
    case 'randmax3300': return bulkRun(ctx) // tools tambahan
    case 'randmax3350': return bulkRun(ctx) // tools tambahan
    case 'randmax3400': return bulkRun(ctx) // tools tambahan
    case 'randmax3450': return bulkRun(ctx) // tools tambahan
    case 'randmax3500': return bulkRun(ctx) // tools tambahan
    case 'randmax3550': return bulkRun(ctx) // tools tambahan
    case 'randmax3600': return bulkRun(ctx) // tools tambahan
    case 'randmax3650': return bulkRun(ctx) // tools tambahan
    case 'randmax3700': return bulkRun(ctx) // tools tambahan
    case 'randmax3750': return bulkRun(ctx) // tools tambahan
    case 'randmax3800': return bulkRun(ctx) // tools tambahan
    case 'randmax3850': return bulkRun(ctx) // tools tambahan
    case 'randmax3900': return bulkRun(ctx) // tools tambahan
    case 'randmax3950': return bulkRun(ctx) // tools tambahan
    case 'randmax4000': return bulkRun(ctx) // tools tambahan
    case 'randmax4050': return bulkRun(ctx) // tools tambahan
    case 'randmax4100': return bulkRun(ctx) // tools tambahan
    case 'randmax4150': return bulkRun(ctx) // tools tambahan
    case 'randmax4200': return bulkRun(ctx) // tools tambahan
    case 'randmax4250': return bulkRun(ctx) // tools tambahan
    case 'randmax4300': return bulkRun(ctx) // tools tambahan
    case 'randmax4350': return bulkRun(ctx) // tools tambahan
    case 'randmax4400': return bulkRun(ctx) // tools tambahan
    case 'randmax4450': return bulkRun(ctx) // tools tambahan
    case 'randmax4500': return bulkRun(ctx) // tools tambahan
    case 'randmax4550': return bulkRun(ctx) // tools tambahan
    case 'randmax4600': return bulkRun(ctx) // tools tambahan
    case 'randmax4650': return bulkRun(ctx) // tools tambahan
    case 'randmax4700': return bulkRun(ctx) // tools tambahan
    case 'randmax4750': return bulkRun(ctx) // tools tambahan
    case 'randmax4800': return bulkRun(ctx) // tools tambahan
    case 'randmax4850': return bulkRun(ctx) // tools tambahan
    case 'randmax4900': return bulkRun(ctx) // tools tambahan
    case 'randmax4950': return bulkRun(ctx) // tools tambahan
    case 'randmax5000': return bulkRun(ctx) // tools tambahan
    case 'randmax5050': return bulkRun(ctx) // tools tambahan
    case 'randmax5100': return bulkRun(ctx) // tools tambahan
    case 'randmax5150': return bulkRun(ctx) // tools tambahan
    case 'randmax5200': return bulkRun(ctx) // tools tambahan
    case 'randmax5250': return bulkRun(ctx) // tools tambahan
    case 'randmax5300': return bulkRun(ctx) // tools tambahan
    case 'randmax5350': return bulkRun(ctx) // tools tambahan
    case 'randmax5400': return bulkRun(ctx) // tools tambahan
    case 'randmax5450': return bulkRun(ctx) // tools tambahan
    case 'randmax5500': return bulkRun(ctx) // tools tambahan
    case 'randmax5550': return bulkRun(ctx) // tools tambahan
    case 'randmax5600': return bulkRun(ctx) // tools tambahan
    case 'randmax5650': return bulkRun(ctx) // tools tambahan
    case 'randmax5700': return bulkRun(ctx) // tools tambahan
    case 'randmax5750': return bulkRun(ctx) // tools tambahan
    case 'randmax5800': return bulkRun(ctx) // tools tambahan
    case 'randmax5850': return bulkRun(ctx) // tools tambahan
    case 'randmax5900': return bulkRun(ctx) // tools tambahan
    case 'randmax5950': return bulkRun(ctx) // tools tambahan
    case 'randmax6000': return bulkRun(ctx) // tools tambahan
    case 'randmax6050': return bulkRun(ctx) // tools tambahan
    case 'randmax6100': return bulkRun(ctx) // tools tambahan
    case 'randmax6150': return bulkRun(ctx) // tools tambahan
    case 'randmax6200': return bulkRun(ctx) // tools tambahan
    case 'randmax6250': return bulkRun(ctx) // tools tambahan
    case 'randmax6300': return bulkRun(ctx) // tools tambahan
    case 'randmax6350': return bulkRun(ctx) // tools tambahan
    case 'randmax6400': return bulkRun(ctx) // tools tambahan
    case 'randmax6450': return bulkRun(ctx) // tools tambahan
    case 'randmax6500': return bulkRun(ctx) // tools tambahan
    case 'randmax6550': return bulkRun(ctx) // tools tambahan
    case 'randmax6600': return bulkRun(ctx) // tools tambahan
    case 'randmax6650': return bulkRun(ctx) // tools tambahan
    case 'randmax6700': return bulkRun(ctx) // tools tambahan
    case 'randmax6750': return bulkRun(ctx) // tools tambahan
    case 'randmax6800': return bulkRun(ctx) // tools tambahan
    case 'randmax6850': return bulkRun(ctx) // tools tambahan
    case 'randmax6900': return bulkRun(ctx) // tools tambahan
    case 'randmax6950': return bulkRun(ctx) // tools tambahan
    case 'randmax7000': return bulkRun(ctx) // tools tambahan
    case 'randmax7050': return bulkRun(ctx) // tools tambahan
    case 'randmax7100': return bulkRun(ctx) // tools tambahan
    case 'randmax7150': return bulkRun(ctx) // tools tambahan
    case 'randmax7200': return bulkRun(ctx) // tools tambahan
    case 'randmax7250': return bulkRun(ctx) // tools tambahan
    case 'randmax7300': return bulkRun(ctx) // tools tambahan
    case 'randmax7350': return bulkRun(ctx) // tools tambahan
    case 'randmax7400': return bulkRun(ctx) // tools tambahan
    case 'randmax7450': return bulkRun(ctx) // tools tambahan
    case 'randmax7500': return bulkRun(ctx) // tools tambahan
    case 'randmax7550': return bulkRun(ctx) // tools tambahan
    case 'randmax7600': return bulkRun(ctx) // tools tambahan
    case 'randmax7650': return bulkRun(ctx) // tools tambahan
    case 'randmax7700': return bulkRun(ctx) // tools tambahan
    case 'randmax7750': return bulkRun(ctx) // tools tambahan
    case 'randmax7800': return bulkRun(ctx) // tools tambahan
    case 'randmax7850': return bulkRun(ctx) // tools tambahan
    case 'randmax7900': return bulkRun(ctx) // tools tambahan
    case 'randmax7950': return bulkRun(ctx) // tools tambahan
    case 'randmax8000': return bulkRun(ctx) // tools tambahan
    case 'randmax8050': return bulkRun(ctx) // tools tambahan
    case 'randmax8100': return bulkRun(ctx) // tools tambahan
    case 'randmax8150': return bulkRun(ctx) // tools tambahan
    case 'randmax8200': return bulkRun(ctx) // tools tambahan
    case 'randmax8250': return bulkRun(ctx) // tools tambahan
    case 'randmax8300': return bulkRun(ctx) // tools tambahan
    case 'randmax8350': return bulkRun(ctx) // tools tambahan
    case 'randmax8400': return bulkRun(ctx) // tools tambahan
    case 'randmax8450': return bulkRun(ctx) // tools tambahan
    case 'randmax8500': return bulkRun(ctx) // tools tambahan
    case 'randmax8550': return bulkRun(ctx) // tools tambahan
    case 'randmax8600': return bulkRun(ctx) // tools tambahan
    case 'randmax8650': return bulkRun(ctx) // tools tambahan
    case 'randmax8700': return bulkRun(ctx) // tools tambahan
    case 'randmax8750': return bulkRun(ctx) // tools tambahan
    case 'randmax8800': return bulkRun(ctx) // tools tambahan
    case 'randmax8850': return bulkRun(ctx) // tools tambahan
    case 'randmax8900': return bulkRun(ctx) // tools tambahan
    case 'randmax8950': return bulkRun(ctx) // tools tambahan
    case 'randmax9000': return bulkRun(ctx) // tools tambahan
    case 'randmax9050': return bulkRun(ctx) // tools tambahan
    case 'randmax9100': return bulkRun(ctx) // tools tambahan
    case 'randmax9150': return bulkRun(ctx) // tools tambahan
    case 'randmax9200': return bulkRun(ctx) // tools tambahan
    case 'randmax9250': return bulkRun(ctx) // tools tambahan
    case 'randmax9300': return bulkRun(ctx) // tools tambahan
    case 'randmax9350': return bulkRun(ctx) // tools tambahan
    case 'randmax9400': return bulkRun(ctx) // tools tambahan
    case 'randmax9450': return bulkRun(ctx) // tools tambahan
    case 'randmax9500': return bulkRun(ctx) // tools tambahan
    case 'randmax9550': return bulkRun(ctx) // tools tambahan
    case 'randmax9600': return bulkRun(ctx) // tools tambahan
    case 'randmax9650': return bulkRun(ctx) // tools tambahan
    case 'randmax9700': return bulkRun(ctx) // tools tambahan
    case 'randmax9750': return bulkRun(ctx) // tools tambahan
    case 'randmax9800': return bulkRun(ctx) // tools tambahan
    case 'randmax9850': return bulkRun(ctx) // tools tambahan
    case 'randmax9900': return bulkRun(ctx) // tools tambahan
    case 'randmax9950': return bulkRun(ctx) // tools tambahan
    case 'randmax10000': return bulkRun(ctx) // tools tambahan
    case 'dateplus31': return bulkRun(ctx) // tools tambahan
    case 'dateplus36': return bulkRun(ctx) // tools tambahan
    case 'dateplus41': return bulkRun(ctx) // tools tambahan
    case 'dateplus46': return bulkRun(ctx) // tools tambahan
    case 'dateplus51': return bulkRun(ctx) // tools tambahan
    case 'dateplus56': return bulkRun(ctx) // tools tambahan
    case 'dateplus61': return bulkRun(ctx) // tools tambahan
    case 'dateplus66': return bulkRun(ctx) // tools tambahan
    case 'dateplus71': return bulkRun(ctx) // tools tambahan
    case 'dateplus76': return bulkRun(ctx) // tools tambahan
    case 'dateplus81': return bulkRun(ctx) // tools tambahan
    case 'dateplus86': return bulkRun(ctx) // tools tambahan
    case 'dateplus91': return bulkRun(ctx) // tools tambahan
    case 'dateplus96': return bulkRun(ctx) // tools tambahan
    case 'dateplus101': return bulkRun(ctx) // tools tambahan
    case 'dateplus106': return bulkRun(ctx) // tools tambahan
    case 'dateplus111': return bulkRun(ctx) // tools tambahan
    case 'dateplus116': return bulkRun(ctx) // tools tambahan
    case 'dateplus121': return bulkRun(ctx) // tools tambahan
    case 'dateplus126': return bulkRun(ctx) // tools tambahan
    case 'dateplus131': return bulkRun(ctx) // tools tambahan
    case 'dateplus136': return bulkRun(ctx) // tools tambahan
    case 'dateplus141': return bulkRun(ctx) // tools tambahan
    case 'dateplus146': return bulkRun(ctx) // tools tambahan
    case 'dateplus151': return bulkRun(ctx) // tools tambahan
    case 'dateplus156': return bulkRun(ctx) // tools tambahan
    case 'dateplus161': return bulkRun(ctx) // tools tambahan
    case 'dateplus166': return bulkRun(ctx) // tools tambahan
    case 'dateplus171': return bulkRun(ctx) // tools tambahan
    case 'dateplus176': return bulkRun(ctx) // tools tambahan
    case 'dateplus181': return bulkRun(ctx) // tools tambahan
    case 'dateplus186': return bulkRun(ctx) // tools tambahan
    case 'dateplus191': return bulkRun(ctx) // tools tambahan
    case 'dateplus196': return bulkRun(ctx) // tools tambahan
    case 'dateplus201': return bulkRun(ctx) // tools tambahan
    case 'dateplus206': return bulkRun(ctx) // tools tambahan
    case 'dateplus211': return bulkRun(ctx) // tools tambahan
    case 'dateplus216': return bulkRun(ctx) // tools tambahan
    case 'dateplus221': return bulkRun(ctx) // tools tambahan
    case 'dateplus226': return bulkRun(ctx) // tools tambahan
    case 'dateplus231': return bulkRun(ctx) // tools tambahan
    case 'dateplus236': return bulkRun(ctx) // tools tambahan
    case 'dateplus241': return bulkRun(ctx) // tools tambahan
    case 'dateplus246': return bulkRun(ctx) // tools tambahan
    case 'dateplus251': return bulkRun(ctx) // tools tambahan
    case 'dateplus256': return bulkRun(ctx) // tools tambahan
    case 'dateplus261': return bulkRun(ctx) // tools tambahan
    case 'dateplus266': return bulkRun(ctx) // tools tambahan
    case 'dateplus271': return bulkRun(ctx) // tools tambahan
    case 'dateplus276': return bulkRun(ctx) // tools tambahan
    case 'dateplus281': return bulkRun(ctx) // tools tambahan
    case 'dateplus286': return bulkRun(ctx) // tools tambahan
    case 'dateplus291': return bulkRun(ctx) // tools tambahan
    case 'dateplus296': return bulkRun(ctx) // tools tambahan
    case 'dateplus301': return bulkRun(ctx) // tools tambahan
    case 'dateplus306': return bulkRun(ctx) // tools tambahan
    case 'dateplus311': return bulkRun(ctx) // tools tambahan
    case 'dateplus316': return bulkRun(ctx) // tools tambahan
    case 'dateplus321': return bulkRun(ctx) // tools tambahan
    case 'dateplus326': return bulkRun(ctx) // tools tambahan
    case 'dateplus331': return bulkRun(ctx) // tools tambahan
    case 'dateplus336': return bulkRun(ctx) // tools tambahan
    case 'dateplus341': return bulkRun(ctx) // tools tambahan
    case 'dateplus346': return bulkRun(ctx) // tools tambahan
    case 'dateplus351': return bulkRun(ctx) // tools tambahan
    case 'dateplus356': return bulkRun(ctx) // tools tambahan
    case 'dateplus361': return bulkRun(ctx) // tools tambahan
    case 'dateminus31': return bulkRun(ctx) // tools tambahan
    case 'dateminus36': return bulkRun(ctx) // tools tambahan
    case 'dateminus41': return bulkRun(ctx) // tools tambahan
    case 'dateminus46': return bulkRun(ctx) // tools tambahan
    case 'dateminus51': return bulkRun(ctx) // tools tambahan
    case 'dateminus56': return bulkRun(ctx) // tools tambahan
    case 'dateminus61': return bulkRun(ctx) // tools tambahan
    case 'dateminus66': return bulkRun(ctx) // tools tambahan
    case 'dateminus71': return bulkRun(ctx) // tools tambahan
    case 'dateminus76': return bulkRun(ctx) // tools tambahan
    case 'dateminus81': return bulkRun(ctx) // tools tambahan
    case 'dateminus86': return bulkRun(ctx) // tools tambahan
    case 'dateminus91': return bulkRun(ctx) // tools tambahan
    case 'dateminus96': return bulkRun(ctx) // tools tambahan
    case 'dateminus101': return bulkRun(ctx) // tools tambahan
    case 'dateminus106': return bulkRun(ctx) // tools tambahan
    case 'dateminus111': return bulkRun(ctx) // tools tambahan
    case 'dateminus116': return bulkRun(ctx) // tools tambahan
    case 'dateminus121': return bulkRun(ctx) // tools tambahan
    case 'dateminus126': return bulkRun(ctx) // tools tambahan
    case 'dateminus131': return bulkRun(ctx) // tools tambahan
    case 'dateminus136': return bulkRun(ctx) // tools tambahan
    case 'dateminus141': return bulkRun(ctx) // tools tambahan
    case 'dateminus146': return bulkRun(ctx) // tools tambahan
    case 'dateminus151': return bulkRun(ctx) // tools tambahan
    case 'dateminus156': return bulkRun(ctx) // tools tambahan
    case 'dateminus161': return bulkRun(ctx) // tools tambahan
    case 'dateminus166': return bulkRun(ctx) // tools tambahan
    case 'dateminus171': return bulkRun(ctx) // tools tambahan
    default:
      return false // perintah tidak dikenal -> diabaikan
  }
}
