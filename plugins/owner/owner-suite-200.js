// HAIMIYA MD - 200 Owner Utilities
// Semua command bersifat owner-only melalui metadata plugin.owner.

import os from 'os'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import _m151 from 'url'
const { URL } = _m151
const COMMANDS = [
  { name: "owninfo", desc: "Ringkasan informasi bot", category: "system" },
  { name: "ownuptime", desc: "Lihat uptime bot", category: "system" },
  { name: "ownmemory", desc: "Lihat penggunaan memori", category: "system" },
  { name: "owncpu", desc: "Info proses Node.js", category: "system" },
  { name: "ownplatform", desc: "Info platform runtime", category: "system" },
  { name: "ownnode", desc: "Versi Node.js", category: "system" },
  { name: "ownnpm", desc: "Info versi npm", category: "system" },
  { name: "ownpid", desc: "Lihat process ID", category: "system" },
  { name: "owncwd", desc: "Lihat direktori kerja", category: "system" },
  { name: "ownenv", desc: "Ringkasan environment aman", category: "system" },
  { name: "ownclock", desc: "Waktu server", category: "system" },
  { name: "owndate", desc: "Tanggal server", category: "system" },
  { name: "ownweekday", desc: "Hari server", category: "system" },
  { name: "owntimezone", desc: "Zona waktu server", category: "system" },
  { name: "ownload", desc: "Info beban proses", category: "system" },
  { name: "ownheap", desc: "Detail heap memory", category: "system" },
  { name: "ownrss", desc: "Detail RSS memory", category: "system" },
  { name: "ownuptimebot", desc: "Uptime format ringkas", category: "system" },
  { name: "ownhealth", desc: "Pemeriksaan kesehatan dasar", category: "system" },
  { name: "ownruntime", desc: "Ringkasan runtime", category: "system" },
  { name: "ownconfig", desc: "Lihat ringkasan konfigurasi", category: "config" },
  { name: "ownconfigkeys", desc: "Daftar key konfigurasi tersimpan", category: "config" },
  { name: "owngetmode", desc: "Lihat mode bot", category: "config" },
  { name: "ownsetpublic", desc: "Set mode public", category: "config" },
  { name: "ownsetself", desc: "Set mode self", category: "config" },
  { name: "ownsetprefix", desc: "Lihat prefix bot", category: "config" },
  { name: "ownsetbotname", desc: "Lihat nama bot", category: "config" },
  { name: "ownsetownername", desc: "Lihat nama owner", category: "config" },
  { name: "ownsetlimit", desc: "Lihat limit harian", category: "config" },
  { name: "ownsettimezone", desc: "Lihat zona waktu", category: "config" },
  { name: "ownconfigexport", desc: "Ekspor konfigurasi non-rahasia", category: "config" },
  { name: "ownconfigcheck", desc: "Validasi file konfigurasi", category: "config" },
  { name: "ownconfigresetmode", desc: "Reset override mode", category: "config" },
  { name: "ownconfigresetname", desc: "Reset override nama bot", category: "config" },
  { name: "ownconfigresetowner", desc: "Reset override nama owner", category: "config" },
  { name: "ownconfigresetprefix", desc: "Reset override prefix", category: "config" },
  { name: "ownconfigresetlimit", desc: "Reset override limit", category: "config" },
  { name: "ownconfighelp", desc: "Panduan konfigurasi owner", category: "config" },
  { name: "ownconfigbackup", desc: "Salin konfigurasi ke teks", category: "config" },
  { name: "ownconfigstatus", desc: "Status override konfigurasi", category: "config" },
  { name: "ownupper", desc: "Ubah teks ke huruf besar", category: "text" },
  { name: "ownlower", desc: "Ubah teks ke huruf kecil", category: "text" },
  { name: "owntitle", desc: "Ubah teks ke Title Case", category: "text" },
  { name: "ownreverse", desc: "Balik teks", category: "text" },
  { name: "ownwordcount", desc: "Hitung kata", category: "text" },
  { name: "owncharcount", desc: "Hitung karakter", category: "text" },
  { name: "ownlinecount", desc: "Hitung baris", category: "text" },
  { name: "owntrim", desc: "Rapikan spasi", category: "text" },
  { name: "ownslug", desc: "Buat slug teks", category: "text" },
  { name: "owninitial", desc: "Ambil inisial", category: "text" },
  { name: "ownnumberlines", desc: "Nomori setiap baris", category: "text" },
  { name: "owndedupe", desc: "Hapus baris duplikat", category: "text" },
  { name: "ownsortaz", desc: "Urutkan baris A-Z", category: "text" },
  { name: "ownsortza", desc: "Urutkan baris Z-A", category: "text" },
  { name: "ownvowels", desc: "Hitung huruf vokal", category: "text" },
  { name: "ownconsonants", desc: "Hitung konsonan", category: "text" },
  { name: "ownremoveemoji", desc: "Hapus emoji", category: "text" },
  { name: "ownremoveangka", desc: "Hapus angka", category: "text" },
  { name: "owntextpreview", desc: "Pratinjau teks", category: "text" },
  { name: "owntexthelp", desc: "Panduan alat teks", category: "text" },
  { name: "ownjsonpretty", desc: "Format JSON", category: "json" },
  { name: "ownjsonmin", desc: "Minify JSON", category: "json" },
  { name: "ownjsoncheck", desc: "Validasi JSON", category: "json" },
  { name: "ownjsonkeys", desc: "Lihat key JSON", category: "json" },
  { name: "ownjsonvalues", desc: "Lihat value JSON", category: "json" },
  { name: "ownjsonarray", desc: "Hitung item array JSON", category: "json" },
  { name: "ownjsonsort", desc: "Urutkan key JSON", category: "json" },
  { name: "ownjsonescape", desc: "Escape string JSON", category: "json" },
  { name: "ownjsonunescape", desc: "Unescape string JSON", category: "json" },
  { name: "ownjsontype", desc: "Deteksi tipe JSON", category: "json" },
  { name: "ownjsonlength", desc: "Hitung panjang JSON", category: "json" },
  { name: "ownjsonclone", desc: "Salin JSON terformat", category: "json" },
  { name: "ownjsonhelp", desc: "Panduan alat JSON", category: "json" },
  { name: "ownjsonsample", desc: "Contoh format JSON", category: "json" },
  { name: "ownjsonobject", desc: "Buat objek JSON kosong", category: "json" },
  { name: "ownjsonarraynew", desc: "Buat array JSON kosong", category: "json" },
  { name: "ownjsonnull", desc: "Tampilkan nilai null JSON", category: "json" },
  { name: "ownjsontrue", desc: "Tampilkan boolean true", category: "json" },
  { name: "ownjsonfalse", desc: "Tampilkan boolean false", category: "json" },
  { name: "ownjsonvalidate", desc: "Periksa sintaks JSON", category: "json" },
  { name: "ownb64enc", desc: "Encode Base64", category: "encode" },
  { name: "ownb64dec", desc: "Decode Base64", category: "encode" },
  { name: "ownhexenc", desc: "Encode Hex", category: "encode" },
  { name: "ownhexdec", desc: "Decode Hex", category: "encode" },
  { name: "ownurlenc", desc: "Encode URL", category: "encode" },
  { name: "ownurldec", desc: "Decode URL", category: "encode" },
  { name: "ownhtmlenc", desc: "Encode HTML", category: "encode" },
  { name: "ownhtmldec", desc: "Decode HTML", category: "encode" },
  { name: "ownbinaryenc", desc: "Encode biner", category: "encode" },
  { name: "ownbinarydec", desc: "Decode biner", category: "encode" },
  { name: "ownsha256", desc: "Hash SHA-256", category: "encode" },
  { name: "ownsha1", desc: "Hash SHA-1", category: "encode" },
  { name: "ownmd5", desc: "Hash MD5", category: "encode" },
  { name: "ownutf8len", desc: "Panjang byte UTF-8", category: "encode" },
  { name: "ownascii", desc: "Kode karakter", category: "encode" },
  { name: "ownmorse", desc: "Encode Morse", category: "encode" },
  { name: "ownmorsedec", desc: "Decode Morse", category: "encode" },
  { name: "ownrot13", desc: "Encode ROT13", category: "encode" },
  { name: "ownencodehelp", desc: "Panduan encoding", category: "encode" },
  { name: "ownrandomtoken", desc: "Buat token acak lokal", category: "encode" },
  { name: "ownsum", desc: "Jumlahkan angka", category: "math" },
  { name: "ownmultiply", desc: "Kalikan angka", category: "math" },
  { name: "ownaverage", desc: "Rata-rata angka", category: "math" },
  { name: "ownmedian", desc: "Median angka", category: "math" },
  { name: "ownmin", desc: "Nilai terkecil", category: "math" },
  { name: "ownmax", desc: "Nilai terbesar", category: "math" },
  { name: "ownpercent", desc: "Hitung persentase", category: "math" },
  { name: "owndiscount", desc: "Hitung harga diskon", category: "math" },
  { name: "owntax", desc: "Hitung harga + pajak", category: "math" },
  { name: "ownfactorial", desc: "Hitung faktorial", category: "math" },
  { name: "ownfibonacci", desc: "Deret Fibonacci", category: "math" },
  { name: "ownprime", desc: "Cek bilangan prima", category: "math" },
  { name: "owngcd", desc: "FPB dua angka", category: "math" },
  { name: "ownlcm", desc: "KPK dua angka", category: "math" },
  { name: "ownround", desc: "Pembulatan angka", category: "math" },
  { name: "ownceil", desc: "Pembulatan ke atas", category: "math" },
  { name: "ownfloor", desc: "Pembulatan ke bawah", category: "math" },
  { name: "ownrandom", desc: "Angka acak", category: "math" },
  { name: "owndiceroll", desc: "Lempar dadu", category: "math" },
  { name: "ownmathhelp", desc: "Panduan kalkulator", category: "math" },
  { name: "owntime", desc: "Waktu lokal server", category: "time" },
  { name: "owndatetime", desc: "Tanggal dan waktu", category: "time" },
  { name: "ownday", desc: "Nama hari", category: "time" },
  { name: "ownmonth", desc: "Nama bulan", category: "time" },
  { name: "ownyear", desc: "Tahun sekarang", category: "time" },
  { name: "ownduration", desc: "Ubah detik ke durasi", category: "time" },
  { name: "owndatediff", desc: "Selisih dua tanggal", category: "time" },
  { name: "ownleapyear", desc: "Cek tahun kabisat", category: "time" },
  { name: "owndaysmonth", desc: "Jumlah hari dalam bulan", category: "time" },
  { name: "ownunix", desc: "Unix timestamp", category: "time" },
  { name: "ownunixms", desc: "Unix timestamp milidetik", category: "time" },
  { name: "owniso", desc: "Waktu ISO", category: "time" },
  { name: "ownwib", desc: "Waktu WIB", category: "time" },
  { name: "ownwita", desc: "Waktu WITA", category: "time" },
  { name: "ownwit", desc: "Waktu WIT", category: "time" },
  { name: "owntimehelp", desc: "Panduan alat waktu", category: "time" },
  { name: "owncalendar", desc: "Kalender bulan ini", category: "time" },
  { name: "ownweek", desc: "Nomor minggu tahun ini", category: "time" },
  { name: "ownagecalc", desc: "Hitung usia dari tanggal", category: "time" },
  { name: "owncountdown", desc: "Hitung sisa hari ke tanggal", category: "time" },
  { name: "owngroupinfo", desc: "Info grup saat ini", category: "group" },
  { name: "owngrouptotal", desc: "Jumlah anggota grup", category: "group" },
  { name: "owngroupadmins", desc: "Daftar admin grup", category: "group" },
  { name: "owngroupmembers", desc: "Daftar anggota grup", category: "group" },
  { name: "owngroupname", desc: "Nama grup saat ini", category: "group" },
  { name: "owngroupdesc", desc: "Deskripsi grup", category: "group" },
  { name: "owngroupid", desc: "ID grup saat ini", category: "group" },
  { name: "owngrouplink", desc: "Info tautan undangan grup", category: "group" },
  { name: "owngroupbotrole", desc: "Cek status bot di grup", category: "group" },
  { name: "owngroupparticipants", desc: "Ringkasan peserta grup", category: "group" },
  { name: "owngroupowner", desc: "Info pembuat grup", category: "group" },
  { name: "owngroupcreated", desc: "Info metadata grup", category: "group" },
  { name: "owngrouphelp", desc: "Panduan utilitas grup", category: "group" },
  { name: "owngroupmention", desc: "Format mention grup", category: "group" },
  { name: "owngroupannounce", desc: "Template pengumuman grup", category: "group" },
  { name: "owngrouprules", desc: "Template peraturan grup", category: "group" },
  { name: "owngroupwelcome", desc: "Template pesan welcome", category: "group" },
  { name: "owngroupgoodbye", desc: "Template pesan goodbye", category: "group" },
  { name: "owngroupaudit", desc: "Audit metadata grup", category: "group" },
  { name: "owngroupstatus", desc: "Status konteks grup", category: "group" },
  { name: "ownuserhelp", desc: "Panduan utilitas user", category: "user" },
  { name: "ownuserjid", desc: "Lihat JID pengirim", category: "user" },
  { name: "ownusernumber", desc: "Ambil nomor pengirim", category: "user" },
  { name: "ownusername", desc: "Lihat nama pengirim", category: "user" },
  { name: "ownuserquoted", desc: "Info pesan yang direply", category: "user" },
  { name: "ownusermention", desc: "Format mention user", category: "user" },
  { name: "ownuserlink", desc: "Buat tautan WhatsApp", category: "user" },
  { name: "ownusercheck", desc: "Validasi format nomor", category: "user" },
  { name: "ownuserclean", desc: "Bersihkan format nomor", category: "user" },
  { name: "ownusercountry", desc: "Deteksi awalan nomor", category: "user" },
  { name: "ownuserprofile", desc: "Info profil pengirim yang tersedia", category: "user" },
  { name: "ownusermessage", desc: "Ringkasan pesan saat ini", category: "user" },
  { name: "ownuserlength", desc: "Panjang pesan saat ini", category: "user" },
  { name: "ownuserwords", desc: "Jumlah kata pesan saat ini", category: "user" },
  { name: "ownuserhash", desc: "Hash identitas pengirim", category: "user" },
  { name: "ownuserdate", desc: "Tanggal pesan", category: "user" },
  { name: "ownuserchat", desc: "ID chat saat ini", category: "user" },
  { name: "ownuserplatform", desc: "Platform chat saat ini", category: "user" },
  { name: "ownuserisgroup", desc: "Cek apakah chat grup", category: "user" },
  { name: "ownuserisowner", desc: "Cek status owner sesi", category: "user" },
  { name: "ownhelp200", desc: "Daftar kategori menu owner tambahan", category: "maintenance" },
  { name: "ownpluginstatus", desc: "Status loader plugin", category: "maintenance" },
  { name: "owncasehelp", desc: "Panduan pengelolaan case", category: "maintenance" },
  { name: "ownreloadhelp", desc: "Panduan reload bot", category: "maintenance" },
  { name: "ownbackuphelp", desc: "Panduan backup project", category: "maintenance" },
  { name: "ownrestorehelp", desc: "Panduan restore backup", category: "maintenance" },
  { name: "ownloghelp", desc: "Panduan log bot", category: "maintenance" },
  { name: "ownsecurityhelp", desc: "Checklist keamanan bot", category: "maintenance" },
  { name: "ownpermissionhelp", desc: "Panduan izin bot", category: "maintenance" },
  { name: "ownstorage", desc: "Info ruang proses tersedia", category: "maintenance" },
  { name: "ownfilecheck", desc: "Cek file konfigurasi utama", category: "maintenance" },
  { name: "owndbcheck", desc: "Cek folder database", category: "maintenance" },
  { name: "owntmpcheck", desc: "Cek folder temporary", category: "maintenance" },
  { name: "ownpluginlist", desc: "Daftar plugin owner", category: "maintenance" },
  { name: "owncommandcount", desc: "Jumlah command menu owner tambahan", category: "maintenance" },
  { name: "ownmenustatus", desc: "Status parser menu", category: "maintenance" },
  { name: "ownbotstatus", desc: "Ringkasan status bot", category: "maintenance" },
  { name: "ownsupport", desc: "Template informasi dukungan", category: "maintenance" },
  { name: "ownreportformat", desc: "Format laporan error", category: "maintenance" },
  { name: "ownmaintenancemode", desc: "Template pengumuman maintenance", category: "maintenance" }
]
const MORSE = {a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'}
const html = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const safe = v => v === undefined ? '(belum disetel)' : typeof v === 'string' ? v : JSON.stringify(v)
const parseNums = t => { const a=String(t).split(/[\s,]+/).filter(Boolean).map(Number); if(!a.length||a.some(x=>!Number.isFinite(x))) throw Error('Masukkan angka valid, pisahkan dengan koma/spasi.'); return a }
const date = (tz='Asia/Jakarta',opts={}) => new Date().toLocaleString('id-ID',{timeZone:tz,...opts})
async function runCommand(ctx) {
 const {command, text='', args=[], reply, m, sock, config, isGroup, prefix='.'}=ctx
 const input=String(text||'').trim(), lower=input.toLowerCase(), now=new Date()
 const cmd=COMMANDS.find(x=>x.name===command)
 if(!cmd) return false
 const say = value => reply(String(value).slice(0,3500))
 const help=`*${command}*\n${cmd.desc}\n${input?'':'Gunakan: '+prefix+command+' [input jika diperlukan]'}`
 try {
  switch(command) {
   case 'owninfo': return say(`*REZE OWNER INFO*\nNode: ${process.version}\nPlatform: ${process.platform}\nUptime: ${Math.floor(process.uptime())} detik\nPID: ${process.pid}\nMemori RSS: ${Math.round(process.memoryUsage().rss/1048576)} MB`)
   case 'ownuptime': case 'ownuptimebot': return say(`${Math.floor(process.uptime()/86400)} hari ${Math.floor(process.uptime()/3600)%24} jam ${Math.floor(process.uptime()/60)%60} menit`)
   case 'ownmemory': case 'ownheap': case 'ownrss': return say(Object.entries(process.memoryUsage()).map(([k,v])=>`${k}: ${(v/1048576).toFixed(2)} MB`).join('\n'))
   case 'owncpu': return say(`CPU: ${os.cpus()[0]?.model||'unknown'}\nCore: ${os.cpus().length}\nLoad: ${os.loadavg().map(x=>x.toFixed(2)).join(' / ')}`)
   case 'ownplatform': case 'ownruntime': return say(`OS: ${os.type()} ${os.release()}\nArch: ${os.arch()}\nNode: ${process.version}\nPlatform: ${process.platform}`)
   case 'ownnode': return say(process.version)
   case 'ownnpm': return say('Versi npm dapat dicek dari terminal panel: npm -v')
   case 'ownpid': return say(String(process.pid))
   case 'owncwd': return say(process.cwd())
   case 'ownenv': return say(`NODE_ENV: ${process.env.NODE_ENV||'tidak disetel'}\nTZ: ${process.env.TZ||'default server'}\nVariabel rahasia tidak ditampilkan.`)
   case 'ownclock': case 'owntime': case 'owndatetime': case 'ownwib': return say(date('Asia/Jakarta'))
   case 'owndate': return say(date('Asia/Jakarta',{dateStyle:'full'}))
   case 'ownweekday': case 'ownday': return say(date('Asia/Jakarta',{weekday:'long'}))
   case 'ownmonth': return say(date('Asia/Jakarta',{month:'long'}))
   case 'ownyear': return say(String(now.getFullYear()))
   case 'owntimezone': return say('WIB UTC+7\nWITA UTC+8\nWIT UTC+9')
   case 'ownwita': return say(date('Asia/Makassar'))
   case 'ownwit': return say(date('Asia/Jayapura'))
   case 'ownload': return say(`Load average: ${os.loadavg().join(', ')}\nCPU core: ${os.cpus().length}`)
   case 'ownhealth': case 'ownbotstatus': return say(`Runtime: aktif\nUptime: ${Math.floor(process.uptime())} detik\nMemori: ${(process.memoryUsage().rss/1048576).toFixed(1)} MB\nPlatform: ${process.platform}`)
   case 'ownconfig': case 'ownconfigstatus': return say(['botName','ownerName','mode','prefix','limitHarian','timezone'].map(k=>`${k}: ${safe(config?.get?.(k))}`).join('\n'))
   case 'ownconfigkeys': return say('Key konfigurasi umum: botName, ownerName, mode, prefix, limitHarian, timezone, packname, author')
   case 'owngetmode': return say(`Mode: ${safe(config?.get?.('mode'))}`)
   case 'ownsetpublic': config?.set?.('mode','public'); return say('Mode bot disetel ke public.')
   case 'ownsetself': config?.set?.('mode','self'); return say('Mode bot disetel ke self.')
   case 'ownsetprefix': return say(`Prefix: ${safe(config?.get?.('prefix'))}`)
   case 'ownsetbotname': return say(`Nama bot: ${safe(config?.get?.('botName'))}`)
   case 'ownsetownername': return say(`Nama owner: ${safe(config?.get?.('ownerName'))}`)
   case 'ownsetlimit': return say(`Limit harian: ${safe(config?.get?.('limitHarian'))}`)
   case 'ownsettimezone': return say(`Timezone: ${safe(config?.get?.('timezone'))}`)
   case 'ownconfigexport': { const obj={}; for(const k of ['botName','ownerName','mode','prefix','limitHarian','timezone','packname','author']) obj[k]=config?.get?.(k); return say(JSON.stringify(obj,null,2)) }
   case 'ownconfigcheck': return say('Config helper tersedia: '+String(!!config?.get&&!!config?.set)+'\nFile override: database/config.json')
   case 'ownconfigresetmode': config?.unset?.('mode'); return say('Override mode dihapus.')
   case 'ownconfigresetname': config?.unset?.('botName'); return say('Override botName dihapus.')
   case 'ownconfigresetowner': config?.unset?.('ownerName'); return say('Override ownerName dihapus.')
   case 'ownconfigresetprefix': config?.unset?.('prefix'); return say('Override prefix dihapus.')
   case 'ownconfigresetlimit': config?.unset?.('limitHarian'); return say('Override limitHarian dihapus.')
   case 'ownconfighelp': case 'ownconfigbackup': return say('Gunakan .set [key] [nilai] untuk mengubah pengaturan. Backup project dilakukan dari panel/terminal, bukan melalui chat.')
   case 'ownupper': return say(input.toUpperCase())
   case 'ownlower': return say(input.toLowerCase())
   case 'owntitle': return say(input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()))
   case 'ownreverse': return say([...input].reverse().join(''))
   case 'ownwordcount': case 'ownuserwords': return say(String((input.match(/\S+/g)||[]).length))
   case 'owncharcount': case 'ownuserlength': return say(String(input.length))
   case 'ownlinecount': return say(String(input.split(/\r?\n/).length))
   case 'owntrim': case 'owntextpreview': return say(input.trim().replace(/[ \t]+/g,' ').slice(0,3000))
   case 'ownslug': return say(input.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))
   case 'owninitial': return say(input.split(/\s+/).filter(Boolean).map(x=>x[0].toUpperCase()).join(''))
   case 'ownnumberlines': return say(input.split(/\r?\n/).map((x,i)=>`${i+1}. ${x}`).join('\n'))
   case 'owndedupe': return say([...new Set(input.split(/\r?\n/))].join('\n'))
   case 'ownsortaz': return say(input.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join('\n'))
   case 'ownsortza': return say(input.split(/\r?\n/).sort((a,b)=>b.localeCompare(a)).join('\n'))
   case 'ownvowels': return say(String((input.match(/[aiueo]/gi)||[]).length))
   case 'ownconsonants': return say(String((input.match(/[b-df-hj-np-tv-z]/gi)||[]).length))
   case 'ownremoveemoji': return say(input.replace(/\p{Extended_Pictographic}/gu,''))
   case 'ownremoveangka': return say(input.replace(/[0-9]/g,''))
   case 'ownjsonpretty': case 'ownjsonvalidate': case 'ownjsonclone': return say(JSON.stringify(JSON.parse(input),null,2))
   case 'ownjsonmin': return say(JSON.stringify(JSON.parse(input)))
   case 'ownjsoncheck': return say((JSON.parse(input),'JSON valid.'))
   case 'ownjsonkeys': {const o=JSON.parse(input);return say(Array.isArray(o)?'JSON berupa array.':Object.keys(o).join('\n')||'(tidak ada key)')}
   case 'ownjsonvalues': return say(Object.values(JSON.parse(input)).map(v=>JSON.stringify(v)).join('\n'))
   case 'ownjsonarray': return say(String(JSON.parse(input).length ?? 'Input bukan array'))
   case 'ownjsonsort': {const o=JSON.parse(input);return say(JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a],[b])=>a.localeCompare(b))),null,2))}
   case 'ownjsonescape': return say(JSON.stringify(input))
   case 'ownjsonunescape': return say(JSON.parse(input))
   case 'ownjsontype': return say(Array.isArray(JSON.parse(input))?'array':typeof JSON.parse(input))
   case 'ownjsonlength': return say(String(input.length))
   case 'ownjsonhelp': return say('Kirim JSON setelah command. Contoh: .ownjsonpretty {"nama":"Haimiya"}')
   case 'ownjsonsample': return say('{\n  "botName": "HAIMIYA MD",\n  "mode": "public"\n}')
   case 'ownjsonobject': return say('{}')
   case 'ownjsonarraynew': return say('[]')
   case 'ownjsonnull': return say('null')
   case 'ownjsontrue': return say('true')
   case 'ownjsonfalse': return say('false')
   case 'ownb64enc': return say(Buffer.from(input).toString('base64'))
   case 'ownb64dec': return say(Buffer.from(input,'base64').toString('utf8'))
   case 'ownhexenc': return say(Buffer.from(input).toString('hex'))
   case 'ownhexdec': return say(Buffer.from(input,'hex').toString('utf8'))
   case 'ownurlenc': return say(encodeURIComponent(input))
   case 'ownurldec': return say(decodeURIComponent(input))
   case 'ownhtmlenc': return say(html(input))
   case 'ownhtmldec': return say(input.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&'))
   case 'ownbinaryenc': return say([...Buffer.from(input)].map(b=>b.toString(2).padStart(8,'0')).join(' '))
   case 'ownbinarydec': return say(Buffer.from(input.trim().split(/\s+/).map(x=>parseInt(x,2))).toString('utf8'))
   case 'ownsha256': case 'ownsha1': case 'ownmd5': return say(crypto.createHash(command.slice(3)).update(input).digest('hex'))
   case 'ownutf8len': return say(String(Buffer.byteLength(input,'utf8')))
   case 'ownascii': return say([...input].map(c=>`${c}: U+${c.codePointAt(0).toString(16).toUpperCase()}`).join('\n'))
   case 'ownmorse': return say(input.toLowerCase().split('').map(c=>c===' '?' / ':MORSE[c]||'').join(' '))
   case 'ownmorsedec': {const rev=Object.fromEntries(Object.entries(MORSE).map(([k,v])=>[v,k]));return say(input.trim().split(/\s*\/\s*|\s{2,}/).map(x=>rev[x]||'').join(''))}
   case 'ownrot13': return say(input.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))))
   case 'ownencodehelp': return say('Contoh: .ownb64enc teks | .ownurlenc teks | .ownsha256 teks')
   case 'ownrandomtoken': return say(crypto.randomBytes(18).toString('hex'))
   case 'ownsum': return say(String(parseNums(input).reduce((a,b)=>a+b,0)))
   case 'ownmultiply': return say(String(parseNums(input).reduce((a,b)=>a*b,1)))
   case 'ownaverage': {const a=parseNums(input);return say(String(a.reduce((x,y)=>x+y,0)/a.length))}
   case 'ownmedian': {const a=parseNums(input).sort((x,y)=>x-y),i=Math.floor(a.length/2);return say(String(a.length%2?a[i]:(a[i-1]+a[i])/2))}
   case 'ownmin': return say(String(Math.min(...parseNums(input))))
   case 'ownmax': return say(String(Math.max(...parseNums(input))))
   case 'ownpercent': {const a=parseNums(input);if(a.length!==2||!a[1])throw Error('Format: nilai,total');return say((a[0]/a[1]*100).toFixed(2)+'%')}
   case 'owndiscount': case 'owntax': {const a=parseNums(input);if(a.length!==2)throw Error('Format: harga,persen');const v=command==='owndiscount'?a[0]*(1-a[1]/100):a[0]*(1+a[1]/100);return say('Rp '+Math.round(v).toLocaleString('id-ID'))}
   case 'ownfactorial': {let n=Number(input);if(!Number.isInteger(n)||n<0||n>170)throw Error('Masukkan bilangan bulat 0-170');let v=1;for(let i=2;i<=n;i++)v*=i;return say(String(v))}
   case 'ownfibonacci': {let n=Number(input);if(!Number.isInteger(n)||n<1||n>40)throw Error('Masukkan jumlah suku 1-40');let a=0,b=1,r=[];for(let i=0;i<n;i++){r.push(a);[a,b]=[b,a+b]}return say(r.join(', '))}
   case 'ownprime': {let n=Number(input),p=Number.isInteger(n)&&n>1;for(let i=2;i<=Math.sqrt(n)&&p;i++)if(n%i===0)p=false;return say(p?'Bilangan prima':'Bukan bilangan prima')}
   case 'owngcd': case 'ownlcm': {let [a,b]=parseNums(input);if(!Number.isInteger(a)||!Number.isInteger(b))throw Error('Gunakan dua bilangan bulat');let x=Math.abs(a),y=Math.abs(b),aa=x,bb=y;while(bb)[aa,bb]=[bb,aa%bb];return say(String(command==='owngcd'?aa:(aa?Math.abs(x*y)/aa:0)))}
   case 'ownround': return say(String(Math.round(Number(input))))
   case 'ownceil': return say(String(Math.ceil(Number(input))))
   case 'ownfloor': return say(String(Math.floor(Number(input))))
   case 'ownrandom': return say(String(Math.floor(Math.random()*100)+1))
   case 'owndiceroll': return say('🎲 '+(1+Math.floor(Math.random()*6)))
   case 'ownmathhelp': return say('Pisahkan angka dengan koma. Contoh: .ownsum 2,3,4')
   case 'ownduration': {let n=Number(input);if(!Number.isFinite(n)||n<0)throw Error('Masukkan detik');n=Math.floor(n);return say([Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':'))}
   case 'owndatediff': {const a=input.split(/\s+/);if(a.length!==2)throw Error('Format: YYYY-MM-DD YYYY-MM-DD');const ds=a.map(x=>new Date(x+'T00:00:00Z'));if(ds.some(x=>isNaN(x)))throw Error('Tanggal tidak valid');return say(Math.abs(Math.round((ds[1]-ds[0])/86400000))+' hari')}
   case 'ownleapyear': {const y=Number(input);return say(Number.isInteger(y)&&((y%4===0&&y%100!==0)||y%400===0)?'Tahun kabisat':'Bukan tahun kabisat')}
   case 'owndaysmonth': {const [y,m]=parseNums(input);return say(String(new Date(y,m,0).getDate())+' hari')}
   case 'ownunix': return say(String(Math.floor(Date.now()/1000)))
   case 'ownunixms': return say(String(Date.now()))
   case 'owniso': return say(now.toISOString())
   case 'owntimehelp': return say('Contoh: .ownduration 3661 | .owndatediff 2026-01-01 2026-12-31')
   case 'owncalendar': return say(`${date('Asia/Jakarta',{month:'long',year:'numeric'})}\n${Array.from({length:new Date(now.getFullYear(),now.getMonth()+1,0).getDate()},(_,i)=>i+1).join('  ')}`)
   case 'ownweek': return say(String(Math.ceil((((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(now.getFullYear(),0,1))/86400000)+new Date(now.getFullYear(),now.getMonth(),now.getDate()).getUTCDay()+1)/7)))
   case 'ownagecalc': {const d=new Date(input),n=new Date();if(!/^\d{4}-\d{2}-\d{2}$/.test(input)||isNaN(d))throw Error('Format YYYY-MM-DD');let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return say(a+' tahun')}
   case 'owncountdown': {const d=new Date(input+'T00:00:00');if(isNaN(d))throw Error('Format YYYY-MM-DD');return say(Math.ceil((d-new Date())/86400000)+' hari')}
   case 'owngroupinfo': case 'owngrouptotal': case 'owngroupadmins': case 'owngroupmembers': case 'owngroupname': case 'owngroupdesc': case 'owngroupid': case 'owngrouplink': case 'owngroupbotrole': case 'owngroupparticipants': case 'owngroupowner': case 'owngroupcreated': case 'owngroupaudit': case 'owngroupstatus': {
    if(!isGroup) return say('Gunakan command ini di dalam grup WhatsApp.')
    const meta=await sock.groupMetadata(m.chat);const parts=meta.participants||[];const admins=parts.filter(p=>p.admin)
    if(command==='owngrouptotal')return say(`Anggota: ${parts.length}`)
    if(command==='owngroupadmins')return say('Admin grup:\n'+admins.map(p=>'• @'+p.id.split('@')[0]).join('\n'),{mentions:admins.map(p=>p.id)})
    if(command==='owngroupmembers')return say('Anggota grup: '+parts.length+'\n'+parts.slice(0,80).map(p=>'• '+p.id.split('@')[0]).join('\n'))
    if(command==='owngroupname')return say(meta.subject||'-')
    if(command==='owngroupdesc')return say(meta.desc||'Tidak ada deskripsi.')
    if(command==='owngroupid')return say(m.chat)
    if(command==='owngrouplink')return say('Gunakan pengaturan grup WhatsApp untuk melihat atau mengatur ulang tautan undangan.')
    if(command==='owngroupbotrole')return say(parts.find(p=>p.id===sock.user?.id)?.admin?'Bot adalah admin.':'Bot bukan admin.')
    if(command==='owngroupowner')return say(meta.owner||'Informasi pembuat tidak tersedia.')
    return say(`Nama: ${meta.subject}\nID: ${m.chat}\nAnggota: ${parts.length}\nAdmin: ${admins.length}\nDeskripsi: ${meta.desc||'-'}`)
   }
   case 'owngrouphelp': return say('Perintah metadata grup hanya dapat dipakai di dalam grup. Tidak ada perubahan pengaturan grup yang dilakukan.')
   case 'owngroupmention': return say('Format mention: @nomor (gunakan fitur tag pada pesan).')
   case 'owngroupannounce': return say('*PENGUMUMAN GRUP*\n\nIsi pengumuman:\n\nMohon diperhatikan oleh seluruh anggota.')
   case 'owngrouprules': return say('*PERATURAN GRUP*\n1. Saling menghormati\n2. Hindari spam\n3. Patuhi admin\n4. Jaga privasi anggota')
   case 'owngroupwelcome': return say('Selamat datang @user di grup *{group}*. Jangan lupa baca deskripsi dan peraturan grup.')
   case 'owngroupgoodbye': return say('Terima kasih telah menjadi bagian dari grup ini. Semoga sukses selalu!')
   case 'ownuserjid': return say(m.sender||'JID tidak tersedia')
   case 'ownusernumber': return say((m.sender||'').split('@')[0])
   case 'ownusername': return say(m.pushName||'Nama tidak tersedia')
   case 'ownuserquoted': return say(m.quoted?`Pesan reply tersedia. Pengirim: ${m.quoted.sender||'-'}\nTipe: ${m.quoted.mtype||'-'}`:'Tidak ada pesan yang direply.')
   case 'ownusermention': return say('Mention pengirim: @'+(m.sender||'').split('@')[0])
   case 'ownuserlink': return say('https://wa.me/'+(m.sender||'').split('@')[0].replace(/\D/g,''))
   case 'ownusercheck': case 'ownuserclean': {const n=input.replace(/\D/g,'');return say(n.length>=8&&n.length<=15?'Nomor terlihat valid: '+n:'Nomor tidak valid. Gunakan kode negara, misalnya 62812xxxx.')}
   case 'ownusercountry': {const n=(m.sender||'').split('@')[0];return say(n.startsWith('62')?'Awalan Indonesia (+62)':n.startsWith('1')?'Awalan +1':n.startsWith('44')?'Awalan +44':'Awalan tidak dikenali')}
   case 'ownuserprofile': return say(`Nama: ${m.pushName||'-'}\nJID: ${m.sender||'-'}`)
   case 'ownusermessage': return say(`Panjang pesan: ${(m.body||m.text||'').length} karakter`)
   case 'ownuserdate': return say(new Date(m.messageTimestamp?Number(m.messageTimestamp)*1000:Date.now()).toLocaleString('id-ID'))
   case 'ownuserchat': return say(m.chat||m.from||'-')
   case 'ownuserplatform': return say(ctx.platform||'whatsapp')
   case 'ownuserisgroup': return say(isGroup?'Ya, chat grup':'Bukan grup')
   case 'ownuserisowner': return say(ctx.isOwner?'Ya, sesi owner':'Tidak')
   case 'ownuserhash': return say(crypto.createHash('sha256').update(String(m.sender||'')).digest('hex').slice(0,24))
   case 'ownuserhelp': return say('Utilitas user hanya menampilkan metadata pesan dan pengirim yang tersedia pada event saat ini.')
   case 'ownhelp200': return say('Kategori menu owner tambahan: system, config, text, json, encode, math, time, group, user, maintenance. Gunakan .menuowner untuk melihat daftar lengkap jika tersedia.')
   case 'ownpluginstatus': return say('Loader plugin tersedia. Untuk memuat ulang plugin gunakan command .reload yang sudah ada.')
   case 'owncasehelp': return say('Kelola case melalui command owner yang sudah tersedia: .listcase, .getcase, .addcase, .delcase. Backup file sebelum mengedit.')
   case 'ownreloadhelp': return say('Gunakan .reload untuk memuat ulang plugin/case jika command tersebut tersedia di build ini.')
   case 'ownbackuphelp': case 'ownrestorehelp': return say('Backup/restore project dilakukan dari panel atau terminal. Simpan salinan ZIP sebelum mengubah file; jangan kirim file session/token ke orang lain.')
   case 'ownloghelp': return say('Periksa log melalui console panel. Jangan membagikan token, password, atau isi file .env.')
   case 'ownsecurityhelp': return say('Checklist: ganti password default, batasi akses panel, jangan unggah session/.env, audit plugin, dan simpan backup offline.')
   case 'ownpermissionhelp': return say('Pastikan bot hanya diberi izin WhatsApp yang diperlukan. Tinjau izin grup sebelum memberi peran admin.')
   case 'ownstorage': return say(`Free memory: ${(os.freemem()/1048576).toFixed(0)} MB\nTotal memory: ${(os.totalmem()/1048576).toFixed(0)} MB`)
   case 'ownfilecheck': return say(['settings.js','handler.js','case.js','lib/loader.js','database'].map(f=>`${f}: ${fs.existsSync(path.join(process.cwd(),f))?'ada':'tidak ditemukan'}`).join('\n'))
   case 'owndbcheck': return say(`Folder database: ${fs.existsSync(path.join(process.cwd(),'database'))?'ada':'tidak ditemukan'}`)
   case 'owntmpcheck': return say(`Folder tmp: ${fs.existsSync(path.join(process.cwd(),'tmp'))?'ada':'tidak ditemukan'}`)
   case 'ownpluginlist': {const dir=path.join(process.cwd(),'plugins','owner');return say(fs.existsSync(dir)?fs.readdirSync(dir).filter(x=>x.endsWith('.js')).join('\n'):'Folder plugins/owner tidak ditemukan')}
   case 'owncommandcount': return say('200 command owner tambahan terdaftar pada plugin ini.')
   case 'ownmenustatus': return say('Plugin memakai category=owner, multi=true, owner=true sehingga hanya tampil untuk owner.')
   case 'ownsupport': return say('HAIMIYA MD Support\nSertakan versi bot, command yang digunakan, dan potongan error yang sudah disensor.')
   case 'ownreportformat': return say('*LAPORAN ERROR*\nVersi bot:\nCommand:\nWaktu:\nPesan error:\nLangkah sebelum error:')
   case 'ownmaintenancemode': return say('*PEMBERITAHUAN MAINTENANCE*\nBot sedang dalam pemeliharaan. Beberapa fitur mungkin tidak tersedia sementara waktu. Terima kasih atas pengertiannya.')
   default: return say(help)
  }
 } catch(e) { return say(`Gagal menjalankan ${command}: ${e.message||e}`) }
}
export default {
 name: COMMANDS[0].name,
 command: COMMANDS.map(x=>x.name),
 multi: true,
 category: 'owner',
 owner: true,
 desc: '200 utilitas khusus owner HAIMIYA MD',
 descs: Object.fromEntries(COMMANDS.map(x=>[x.name,x.desc])),
 run: runCommand
}
