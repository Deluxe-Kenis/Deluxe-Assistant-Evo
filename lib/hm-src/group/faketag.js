// cr: rzplus md kureza
// plugin: faketag — kirim pesan dengan fake group mention (nama bebas, bukan member nyata)
// original: JoooTzyh | Modified for Haimiya MD
// no hapus sumber
// channel: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
// command: .faketag @NamaFake | pesan           → satu fake tag
//          .faketag @Nama1\n@Nama2\npesan lain  → multi baris
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const { generateMessageIDV2 } = require('@whiskeysockets/baileys')

/** Generate fake group JID unik per index */
function fakeGroupJid(idx) {
  return `120363${Date.now().toString().slice(-10)}${String(idx + 1).padStart(2, '0')}@g.us`
}

let handler = async (m, { KUREZA, text, Reply, prefix }) => {
  const p   = prefix || '.'
  const jid = m.chat

  if (!jid?.endsWith('@g.us')) return Reply('✗ Fitur ini hanya bisa digunakan di grup.')

  const r = String(text || '').trim()
  if (!r) {
    return Reply(
      `✗ Format salah!\n\n` +
      `Contoh (satu tag):\n> ${p}faketag @JoooTzyh | hai semua\n\n` +
      `Contoh (multi baris):\n> ${p}faketag @Jokowi\n> @Prabowo\n> teks bebas di sini`
    )
  }

  const names = []   // nama-nama fake
  let   outText = '' // teks output yang akan dikirim

  if (!r.includes('\n') && r.includes('|')) {
    // mode satu baris: @Nama | pesan
    const [tagPart, ...rest] = r.split('|')
    const match = tagPart.trim().match(/^@(.+)$/)
    if (match?.[1]?.trim()) {
      names.push(match[1].trim())
      const msg = rest.join('|').trim()
      outText = `@${fakeGroupJid(0)}${msg ? ` ${msg}` : ''}`
    }
  } else {
    // mode multi baris
    const parts = []
    for (const line of r.split(/\r?\n/)) {
      const match = line.match(/^(\s*)@(.+?)\s*$/)
      if (match && match[2].trim()) {
        const idx = names.length
        names.push(match[2].trim())
        parts.push(`${match[1]}@${fakeGroupJid(idx)}`)
      } else {
        parts.push(line)
      }
    }
    outText = parts.join('\n')
  }

  if (!names.length) {
    return Reply(
      '✗ Tidak ada fake tag valid.\nNama wajib diawali @ dan ditulis satu nama per baris.\n\nContoh: ' + p + 'faketag @Jokowi'
    )
  }

  try {
    const meta         = await KUREZA.groupMetadata(jid)
    const memberJids   = (meta?.participants || []).map(p => p.id).filter(Boolean)
    const groupMentions = names.map((name, idx) => ({
      groupJid:     fakeGroupJid(idx),
      groupSubject: name
    }))

    // rebuild outText dengan JID final yang konsisten
    if (r.includes('\n') || !r.includes('|')) {
      let idx = 0
      outText = r.split(/\r?\n/).map(line => {
        const match = line.match(/^(\s*)@(.+?)\s*$/)
        if (match && match[2].trim()) {
          return `${match[1]}@${groupMentions[idx++].groupJid}`
        }
        return line
      }).join('\n')
    } else {
      const msg = r.split('|').slice(1).join('|').trim()
      outText = `@${groupMentions[0].groupJid}${msg ? ` ${msg}` : ''}`
    }

    await KUREZA.relayMessage(jid, {
      extendedTextMessage: {
        text: outText,
        contextInfo: {
          previewType:   'NONE',
          mentionedJid:  memberJids,
          groupMentions
        }
      }
    }, {
      messageId: generateMessageIDV2(KUREZA.user?.id)
    })

  } catch (err) {
    console.error('[FAKETAG]', err)
    return Reply(`✗ Gagal mengirim FakeTag: ${err?.message || err}`)
  }
}

handler.command  = ['faketag', 'ftag']
handler.help     = ['faketag @Nama | pesan', 'faketag @Nama1\\n@Nama2']
handler.tags     = ['group']
handler.group    = true

const _exports = handler

export default _exports
export { _exports as 'module.exports' }
