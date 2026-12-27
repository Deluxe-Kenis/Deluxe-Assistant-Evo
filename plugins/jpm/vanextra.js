/*
 * Fitur JPM & pushkontak tambahan dari reze (khusus owner), dipasang di atas lib/group/jpm.js:
 *   .jpmslide [kartu]              JPM carousel/slide ke semua grup (kartu: judul|isi|tombol|link, satu per baris)
 *   .setdelayjpm <ms>              jeda JPM (alias: delayjpm, jedajpm, setjedajpm)
 *   .setjedapush <ms>              jeda pushkontak (alias: setdelaypushkontak)
 *   .pushkontak2 <pesan>|<nama>    push ke member grup + kartu kontak owner bernama <nama>
 *   .kelolapush                    lihat/ubah pengaturan pushkontak
 *   .autovcf_on/_off  .vcftarget_private/_group  .skipadmin_on/_off
 * Jeda minimal 1 detik. Kirim massal tetap berisiko dibatasi/diban WhatsApp — pakai jeda aman.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import jpm from '../../lib/group/jpm.js'

const ROOT = path.join(__dirname, '..', '..')
const TOGGLES = {
  autovcf_on: ['pushAutoVcf', true], autovcf_off: ['pushAutoVcf', false],
  vcftarget_private: ['pushVcfTarget', 'private'], vcftarget_group: ['pushVcfTarget', 'group'],
  skipadmin_on: ['pushSkipAdmin', true], skipadmin_off: ['pushSkipAdmin', false]
}

async function thumb() {
  const t = String(global.thumbnail || './assets/thumbnail.jpg')
  if (/^https?:\/\//i.test(t)) return { url: t }
  const f = path.resolve(ROOT, t)
  return fs.existsSync(f) ? fs.readFileSync(f) : null
}

function parseCards(text, owner, link) {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)
  const custom = lines.map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 4 && /^https?:\/\//i.test(p[3])).slice(0, 8)
  if (custom.length) return custom.map(([title, caption, button, url]) => ({ title, caption: caption.replace(/\\n/g, '\n'), button, url }))
  return [
    { title: `${owner} Menyediakan`, caption: 'Layanan & informasi terbaru.\nGeser kartu untuk melihat semuanya.', button: 'Hubungi Owner', url: link.owner },
    { title: 'Informasi', caption: 'Ikuti saluran untuk update dan pengumuman.', button: 'Buka Channel', url: link.channel },
  ]
}

const fmtSettings = (prefix) => {
  const o = jpm.pushOpts()
  return `*KELOLA PUSHKONTAK*\n\n• Auto VCF   : ${o.autoVcf ? '✓ ON' : '✗ OFF'}  (${prefix}autovcf_on / ${prefix}autovcf_off)\n• Target VCF : ${o.vcfTarget === 'group' ? 'Grup' : 'Private (chat owner)'}  (${prefix}vcftarget_private / ${prefix}vcftarget_group)\n• Skip admin : ${o.skipAdmin ? '✓ ON' : '✗ OFF'}  (${prefix}skipadmin_on / ${prefix}skipadmin_off)\n• Jeda       : ${o.delay} ms  (${prefix}setjedapush <ms>)\n\nMulai: ${prefix}pushkontak <pesan>  |  ${prefix}pushkontak2 <pesan>|<nama>\nHentikan: ${prefix}stoppush`
}

const flow = require('../../lib/flowpanel')
const onoff = (v) => (v ? '✓ ON' : '✗ OFF')

function kelolaPanel(prefix) {
  const o = jpm.pushOpts()
  return {
    text: fmtSettings(prefix) + `\n\n_Tombol bisa dimatikan: ${prefix}setmode button off_`,
    footer: 'Pushkontak • owner only',
    list: {
      title: 'Kelola Push Kontak',
      sections: [
        { title: 'Auto VCF', rows: [{ title: `Auto VCF: ${o.autoVcf ? 'Matikan' : 'Nyalakan'}`, id: `${prefix}${o.autoVcf ? 'autovcf_off' : 'autovcf_on'}`, description: 'Kirim file kontak setelah push selesai' }] },
        { title: 'Target VCF', rows: [
          { title: `${o.vcfTarget === 'private' ? '✓' : '□'} Kirim ke chat pribadi owner`, id: `${prefix}vcftarget_private` },
          { title: `${o.vcfTarget === 'group' ? '✓' : '□'} Kirim ke grup`, id: `${prefix}vcftarget_group` }] },
        { title: 'Skip Admin', rows: [{ title: `Skip admin: ${o.skipAdmin ? 'Matikan' : 'Nyalakan'}`, id: `${prefix}${o.skipAdmin ? 'skipadmin_off' : 'skipadmin_on'}`, description: 'Lewati admin grup saat push' }] },
        { title: `Jeda push (${o.delay / 1000}s)`, rows: [3000, 5000, 10000, 15000, 30000].map((ms) => ({ title: `${ms / 1000} detik`, id: `${prefix}setjedapush ${ms}`, description: ms <= 3000 ? 'Cepat, risiko dibatasi lebih tinggi' : ms >= 10000 ? 'Lebih aman' : 'Normal' })) }
      ]
    },
    quick: [{ label: 'Mulai Push', id: `${prefix}isi pushkontak` }, { label: 'Stop Push', id: `${prefix}stoppush` }]
  }
}

function jedaPanel(prefix, command, push) {
  const c = jpm.cfg(), key = push ? 'delayPush' : 'delayJpm'
  const opts = push ? [3000, 5000, 10000, 15000, 30000] : [3000, 5000, 8000, 10000, 15000, 30000]
  return {
    text: `*JEDA ${push ? 'PUSHKONTAK' : 'JPM'}*\nSaat ini: ${c[key]} ms (${c[key] / 1000} detik)\n\nContoh: ${prefix}${command} 5000\n(1 detik = 1000 ms)`,
    footer: 'Makin kecil jeda, makin cepat tapi risiko dibatasi WhatsApp makin tinggi',
    list: { title: 'Pilih Jeda', sections: [{ title: 'Rekomendasi', rows: opts.map((ms) => ({ title: `${ms / 1000} detik`, id: `${prefix}${command} ${ms}`, description: ms <= 3000 ? 'Cepat, risiko lebih tinggi' : ms >= 10000 ? 'Lebih aman' : 'Normal' })) }] }
  }
}

export default {
  platform: 'whatsapp',
  name: 'jpmslide',
  alias: ['setdelayjpm', 'delayjpm', 'jedajpm', 'setjedajpm', 'setjedapush', 'setdelaypushkontak',
    'pushkontak2', 'puskontak2', 'push2', 'kelolapush', ...Object.keys(TOGGLES)],
  category: 'jpm',
  owner: true,
  input: false,
  desc: 'JPM slide, atur jeda, pushkontak2 & kelola pushkontak (.jpmslide, .setdelayjpm, .pushkontak2, .kelolapush)',

  async run(ctx) {
    const { sock, m, command, text, reply, prefix, config } = ctx
    // ── jeda ──
    if (['setdelayjpm', 'delayjpm', 'jedajpm', 'setjedajpm', 'setjedapush', 'setdelaypushkontak'].includes(command)) {
      const push = command === 'setjedapush' || command === 'setdelaypushkontak'
      const key = push ? 'delayPush' : 'delayJpm'
      const c = jpm.cfg()
      const ms = parseInt(text.trim(), 10)
      if (!ms) return flow.send(ctx, jedaPanel(prefix, command, push))
      const max = push ? 30000 : 60000
      if (ms < jpm.MIN_DELAY || ms > max) return reply(`❌ Jeda harus ${jpm.MIN_DELAY}–${max} ms.`)
      jpm.setCfg(key, ms)
      return reply(`✅ Jeda ${push ? 'pushkontak' : 'JPM'} = ${ms} ms (${ms / 1000} detik).`)
    }

    // ── pengaturan pushkontak ──
    if (command === 'kelolapush') return flow.send(ctx, kelolaPanel(prefix))
    if (TOGGLES[command]) {
      const [k, v] = TOGGLES[command]
      jpm.setCfg(k, v)
      await reply('✅ Tersimpan.')
      return flow.send(ctx, kelolaPanel(prefix))
    }

    // ── pushkontak2: pesan + kartu kontak owner dengan nama pilihan ──
    if (['pushkontak2', 'puskontak2', 'push2'].includes(command)) {
      if (!m.isGroup) return reply('Perintah ini dipakai di dalam grup.')
      const bar = text.indexOf('|')
      const body = (bar > 0 ? text.slice(0, bar) : '').trim()
      const nama = (bar > 0 ? text.slice(bar + 1) : '').trim()
      if (!body || !nama) return reply(`Format: ${prefix}${command} <pesan>|<nama kontak>\nContoh: ${prefix}${command} Halo semuanya!|TokoBaru`)
      if (!jpm.begin('pushkontak2')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm* untuk menghentikan.`)
      try {
        const meta = await sock.groupMetadata(m.chat).catch(() => null)
        if (!meta) return reply('❌ Gagal mengambil data grup.')
        const owners = [].concat(config.get('owner') || global.owner || []).map((x) => String(x).replace(/\D/g, ''))
        const opt = jpm.pushOpts()
        const { jids, skipped } = jpm.memberJids(meta, [jpm.num(sock.user?.id), ...owners], { skipAdmin: opt.skipAdmin })
        if (!jids.length) return reply('❌ Tidak ada member yang bisa dituju.')
        const delay = opt.delay
        await reply(`*PUSHKONTAK 2*\n• Pesan : ${body.slice(0, 50)}${body.length > 50 ? '…' : ''}\n• Nama kontak : ${nama}\n• Target : ${jids.length} member${skipped ? ` (${skipped} dilewati, nomor tidak terbaca)` : ''}\n• Jeda : ${delay} ms\n• Estimasi : ${jpm.fmtMs(jids.length * Math.max(delay, jpm.MIN_DELAY))}\n\nHentikan dengan *${prefix}stoppush*`)
        const ownerNum = owners[0] || ''
        const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${nama}\nTEL;type=CELL;type=VOICE;waid=${ownerNum}:+${ownerNum}\nEND:VCARD`
        const reached = []
        const res = await jpm.loop(jids, delay, async (jid) => {
          await sock.sendMessage(jid, { text: body })
          await sock.sendMessage(jid, { contacts: { displayName: nama, contacts: [{ displayName: nama, vcard }] } })
          reached.push(jid)
        })
        if (opt.autoVcf && reached.length) await jpm.sendVcf(sock, opt.vcfTarget === 'group' ? m.chat : m.sender, reached, meta.subject).catch((e) => console.error('[pushkontak2:vcf]', e.message))
        return reply(`*PUSHKONTAK 2 ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok}\n• Gagal    : ${res.fail}\n• Dilewati : ${res.total - res.done}`)
      } finally { jpm.end() }
    }

    // ── jpmslide ──
    const { generateWAMessageFromContent, generateWAMessage, proto } = require('@whiskeysockets/baileys')
    const img = await thumb()
    if (!img) return reply('❌ Thumbnail belum tersedia (set global.thumbnail di settings.js atau .setthumb).')
    const ownerName = config.get('ownerName') || 'Owner'
    const ownerNum = String([].concat(config.get('owner') || global.owner || [])[0] || '').replace(/\D/g, '')
    const cards = parseCards(text, ownerName, { owner: `https://wa.me/${ownerNum}`, channel: global.linkChannel || 'https://whatsapp.com/' })
    if (!jpm.begin('jpmslide')) return reply(`❌ Proses *${jpm.state.running}* masih berjalan. Ketik *${prefix}stopjpm* untuk menghentikan.`)
    try {
      const targets = await jpm.groups(sock)
      if (!targets.length) return reply('❌ Tidak ada grup yang bisa dituju.')
      const delay = jpm.cfg().delayJpm
      await reply(`*JPM SLIDE*\n• Target : ${targets.length} grup\n• Kartu  : ${cards.length}\n• Jeda   : ${delay} ms\n• Estimasi : ${jpm.fmtMs(targets.length * Math.max(delay, jpm.MIN_DELAY))}\n\nHentikan dengan *${prefix}stopjpm*\n_Kartu kustom: satu per baris → judul|isi|teks tombol|https://link_`)
      const res = await jpm.loop(targets, delay, async (g) => {
        const built = []
        for (const c of cards) {
          const im = await generateWAMessage(g.id, { image: img }, { upload: sock.waUploadToServer })
          built.push({
            body: proto.Message.InteractiveMessage.Body.fromObject({ text: c.caption }),
            header: proto.Message.InteractiveMessage.Header.fromObject({ title: c.title, hasMediaAttachment: true, imageMessage: im.message.imageMessage }),
            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({ buttons: [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: c.button, url: c.url }) }] })
          })
        }
        const msg = generateWAMessageFromContent(g.id, {
          viewOnceMessage: { message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: proto.Message.InteractiveMessage.fromObject({
              body: proto.Message.InteractiveMessage.Body.create({ text: '*Informasi Terbaru*\nGeser kartu di bawah untuk melihat semuanya.' }),
              header: proto.Message.InteractiveMessage.Header.create({ hasMediaAttachment: false }),
              carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({ cards: built })
            })
          } }
        }, { userJid: m.sender })
        await sock.relayMessage(g.id, msg.message, { messageId: msg.key.id })
      })
      return reply(`*JPM SLIDE ${res.stopped ? 'DIHENTIKAN' : 'SELESAI'}*\n• Berhasil : ${res.ok} grup\n• Gagal    : ${res.fail} grup\n• Dilewati : ${res.total - res.done} grup`)
    } finally { jpm.end() }
  }
}
