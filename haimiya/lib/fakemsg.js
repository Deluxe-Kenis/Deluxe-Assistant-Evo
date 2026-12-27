// cr: haimiya md saca
// fakemsg: ganti isi pesan target (by id) lewat edit-relay — mekanisme yang sama dengan perintah .fakemsg / .fmsg.
// Dipakai fitur bungkam untuk mengganti pesan member yang dibungkam dengan teks tetap.
'use strict'

async function fakemsg(sock, jid, stanzaId, text) {
  if (!jid || !stanzaId) throw new Error('jid / id pesan kosong')
  const tempId = await sock.relayMessage(jid, { extendedTextMessage: { text: '', contextInfo: { isGroupStatus: true } } }, {})
  let tempId2
  try {
    tempId2 = await sock.relayMessage(jid, {
      protocolMessage: {
        key: { jid, fromMe: true, id: tempId },
        type: 14, // MESSAGE_EDIT
        editedMessage: { extendedTextMessage: { text, contextInfo: { isGroupStatus: false } } }
      }
    }, { messageId: stanzaId })
  } finally {
    await Promise.allSettled([
      sock.sendMessage(jid, { delete: { remoteJid: jid, id: tempId, fromMe: true } }),
      tempId2 ? sock.sendMessage(jid, { delete: { remoteJid: jid, id: tempId2, fromMe: true } }) : null
    ].filter(Boolean))
  }
  return true
}

module.exports = { fakemsg }
