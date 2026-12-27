// .send 628xxx|teks            -> kirim teks ke nomor/JID
// .send vn 628xxx|https://x.mp3 atau reply audio + .send 628xxx  (.sendvn = sama, paksa VN)
import _m152 from 'child_process'
const { spawn } = _m152
import _m153 from '../../lib/hm/ffm.js'
const { resolveBin } = _m153

function toOpus(input) {
  return new Promise((resolve, reject) => {
    const ff = spawn(resolveBin('ffmpeg'), ['-v', 'error', '-i', 'pipe:0', '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ac', '1', '-ar', '48000', '-f', 'ogg', 'pipe:1'])
    const out = []
    let err = ''
    ff.stdout.on('data', (d) => out.push(d))
    ff.stderr.on('data', (d) => { err += d })
    ff.on('error', reject)
    ff.on('close', (code) => {
      const buf = Buffer.concat(out)
      if (code === 0 && buf.length) resolve(buf)
      else reject(new Error(err.trim() || `ffmpeg exit ${code}`))
    })
    ff.stdin.on('error', () => {})
    ff.stdin.end(input)
  })
}

async function sendVN(sock, jid, source) {
  try {
    await sock.sendMessage(jid, { audio: await toOpus(source), mimetype: 'audio/ogg; codecs=opus', ptt: true })
  } catch (e) {
    console.error('[send] Konversi VN gagal, kirim sebagai audio biasa:', e.message)
    await sock.sendMessage(jid, { audio: source, mimetype: 'audio/mpeg', ptt: false })
  }
}

function toJid(target) {
  if (target.endsWith('@g.us') || target.endsWith('@s.whatsapp.net')) return target
  const n = target.replace(/[^0-9]/g, '')
  return n ? n + '@s.whatsapp.net' : null
}

export default {
  platform: 'whatsapp',
  name: 'send',
  alias: ['sendvn'],
  category: 'owner',
  owner: true,
  desc: 'Kirim pesan / VN ke nomor lain (.send 628xx|pesan)',

  async run({ sock, m, text, reply, prefix, command }) {
    let input = String(text || '').trim()
    let vn = command === 'sendvn'
    if (/^vn(\s|$)/i.test(input)) { vn = true; input = input.replace(/^vn\s*/i, '') }

    const quotedAudio = m.quoted && ['audioMessage', 'videoMessage'].includes(m.quoted.type) ? m.quoted : null
    if (!vn && quotedAudio && input && !input.includes('|')) vn = true

    if (!input) {
      return reply(`*Send (owner)*\n• ${prefix}send 628xxx|Halo bang  → kirim teks\n• ${prefix}send vn 628xxx|https://link-audio.mp3  → kirim VN dari link\n• Reply audio + ${prefix}send 628xxx  → kirim VN`)
    }

    const [rawTarget, ...rest] = input.split('|')
    const content = rest.join('|').trim()
    const jid = toJid(rawTarget.trim())
    if (!jid) return reply('Nomor/JID tidak valid.')

    try {
      if (jid.endsWith('@s.whatsapp.net') && !(await sock.onWhatsApp(jid))?.[0]?.exists) return reply('Nomor tersebut tidak terdaftar di WhatsApp.')

      if (!vn) {
        if (!content) return reply(`Pesan tidak boleh kosong.\nContoh: ${prefix}send 628xxx|Halo bang`)
        await sock.sendMessage(jid, { text: content })
        return reply(`Berhasil mengirim pesan ke:\n${jid}`)
      }

      let source
      if (/^https?:\/\//i.test(content)) {
        const res = await fetch(content)
        if (!res.ok) return reply(`Download audio gagal (${res.status}).`)
        source = Buffer.from(await res.arrayBuffer())
      } else {
        if (!quotedAudio) return reply('Kirim link audio setelah tanda |, atau reply sebuah audio.')
        source = await quotedAudio.download()
      }
      if (!source?.length) return reply('Audio kosong atau gagal diunduh.')
      await sendVN(sock, jid, source)
      return reply(`Berhasil mengirim VN ke:\n${jid}`)
    } catch (e) {
      console.error('[send]', e)
      return reply(`Gagal mengirim ${vn ? 'VN' : 'pesan'}.\n\n${e.message}`)
    }
  }
}
