// Añadir Meta AI al grupo (owner, solo grupos, el bot debe ser admin).
//   .addmeta  |  .addai
// Adaptado del plugin ESM (run(a, e)) al formato reze-md (run(ctx)).
import mod from '../../lib/group/moderation.js'

const META_AI_JID = '867051314767696@bot'

export default {
  platform: 'whatsapp',
  name: 'addmeta',
  alias: ['addai'],
  category: 'group',
  owner: true,
  group: true,
  desc: 'Añadir Meta AI al grupo (owner, el bot debe ser admin)',

  async run({ sock, m, reply }) {
    if (typeof sock?.groupParticipantsUpdate !== 'function') {
      return reply('✗ La función para añadir miembros no está disponible en el socket del bot.')
    }

    // Owner ya pasó el filtro del handler; aquí solo se comprueba que el bot sea admin.
    const check = await mod.requireAdmin(sock, m, true)
    if (check.error) return reply(`✗ ${check.error}`)
    if (!check.botAdmin) return reply('✗ El bot primero debe ser admin del grupo.')

    try {
      await reply('⏳ Intentando añadir Meta AI al grupo...')
      const res = await sock.groupParticipantsUpdate(m.chat, [META_AI_JID], 'add')
      const ok = (Array.isArray(res) ? res : [res]).some((r) => Number(r?.status) === 200)
      const detail = JSON.stringify(res, null, 2)

      const text = ok
        ? `✓ *Solicitud para añadir a Meta AI enviada correctamente.*\n\nJID: \`${META_AI_JID}\`\n\nResultado:\n${detail}`
        : `✗ *Meta AI no se ha podido añadir todavía.*\n\nResultado:\n${detail || 'WhatsApp no dio detalles.'}`
      return sock.sendMessage(m.chat, { text }, { quoted: m.msg })
    } catch (e) {
      console.error('[ADDMETA ERROR]', e)
      return reply(`✗ No se pudo añadir a Meta AI.\n\nCausa: ${String(e?.message || e)}`)
    }
  }
}
