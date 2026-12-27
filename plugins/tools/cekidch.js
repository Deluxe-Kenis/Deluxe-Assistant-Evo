// .cekidch <link channel> | alias .idch / .cekid
import _m180 from '../../lib/menustyle.js'
const { relay } = _m180
import _m181 from '../../lib/channel.js'
const { getChannel, pageName } = _m181

// nama channel: dari metadata dulu, kalau kosong ambil dari halaman publik
async function resolveName(data, code) {
  const meta = data.thread_metadata || {}
  const fromMeta = [data.name, meta.name, data.name?.text, meta.name?.text].find((v) => typeof v === 'string' && v.trim())
  return fromMeta?.trim() || (await pageName(code)) || 'WhatsApp Channel'
}

async function sendId(ctx, body, id) {
  try {
    await relay(ctx, {
      interactiveMessage: {
        body: { text: body },
        nativeFlowMessage: {
          buttons: [{ name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: 'Salin ID Channel', copy_code: id }) }],
          messageParamsJson: '{}'
        }
      }
    })
  } catch (e) {
    console.error('[cekidch:send]', e?.stack || e)
    await ctx.reply(body)
  }
}

function getNewsletterId(data) {
  if (!data || typeof data !== 'object') return null
  return data.id || data.jid || data.newsletterJid ||
    data.thread_metadata?.id || data.thread_metadata?.jid || null
}

export default {
  platform: 'whatsapp',
  name: 'cekidch',
  alias: ['idch', 'cekid', 'channelid'],
  category: 'tools',
  desc: 'Cek ID channel WhatsApp',

  async run(ctx) {
    const { sock, m, text, reply, prefix } = ctx
    const input = `${text || ''} ${m.quoted?.text || ''}`
    const code = input.match(/(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i)?.[1]

    if (code) {
      if (typeof sock.newsletterMetadata !== 'function') {
        return reply('Fitur cek ID channel belum didukung oleh versi Baileys yang sedang terpasang. Perbarui dependency Baileys lalu restart bot.')
      }

      let data
      try {
        data = await getChannel(sock, 'invite', code)
      } catch (e) {
        console.error('[cekidch:metadata]', e?.stack || e)
        return reply(`Gagal mengambil metadata channel dari WhatsApp. Detail: ${e?.message || 'unknown error'}\nPastikan bot sudah terhubung dan coba lagi.`)
      }

      const id = getNewsletterId(data)
      if (!id) {
        console.error('[cekidch:empty]', JSON.stringify(data)?.slice(0, 2000) || data)
        return reply('WhatsApp tidak mengembalikan ID channel. Coba reply pesan yang diteruskan dari channel dengan perintah .idch.')
      }

      const meta = data.thread_metadata || {}
      const name = await resolveName(data, code)
      const subs = data.subscribers ?? meta.subscribers_count
      return sendId(ctx, [
        '╭┈┈⬡「 CEK ID CHANNEL 」',
        `┃ Nama : ${name}`,
        subs !== undefined ? `┃ Pengikut : ${subs}` : null,
        `┃ ID : ${id}`,
        '╰┈┈┈┈┈┈┈┈⬡'
      ].filter(Boolean).join('\n'), id)
    }

    const q = m.quoted?.message
    const forwardedInfo = (q && Object.values(q).find((v) => v?.contextInfo?.forwardedNewsletterMessageInfo)?.contextInfo ||
      m.contextInfo)?.forwardedNewsletterMessageInfo
    if (forwardedInfo?.newsletterJid) {
      const id = forwardedInfo.newsletterJid
      return sendId(ctx, `Nama : ${forwardedInfo.newsletterName || '-'}\nID : ${id}`, id)
    }

    return reply(`Contoh: ${prefix}idch https://whatsapp.com/channel/xxxx\nAtau reply pesan terusan dari channel dengan ${prefix}idch`)
  }
}
