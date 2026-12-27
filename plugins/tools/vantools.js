/*
 * Tools dari reze yang belum ada di Haimiya (ditulis ulang, tanpa API luar):
 *   .biner <teks|biner>  (alias binary, ebinary, dbinary, debiner)   teks ⇄ biner 8-bit
 *   .fliptext <teks>     (alias baliktext)                            balik urutan teks
 *   .usernamegen <nama> | [tema] (alias genuser, genusername)          ide username (generator lokal)
 *   .lonjong / .gepeng   (reply gambar)                              melarkan / memipihkan gambar
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const THEMES = {
  action: ['Strike', 'Blitz', 'Rogue', 'Viper', 'Havoc', 'Ranger', 'Breaker', 'Fury'],
  adventure: ['Wanderer', 'Pathfinder', 'Nomad', 'Voyager', 'Trailblazer', 'Explorer', 'Drifter'],
  fantasy: ['Dragonborn', 'Elven', 'Mystic', 'Arcane', 'Wyvern', 'Sorcerer', 'Phoenix'],
  historical: ['Samurai', 'Spartan', 'Centurion', 'Viking', 'Pharaoh', 'Ronin', 'Templar'],
  horror: ['Phantom', 'Wraith', 'Nightmare', 'Reaper', 'Specter', 'Hollow', 'Banshee'],
  mythology: ['Olympus', 'Valkyrie', 'Titan', 'Anubis', 'Odin', 'Hydra', 'Atlas'],
  nature: ['Willow', 'Storm', 'Ember', 'Moss', 'Tide', 'Cedar', 'Aurora'],
  'sci-fi': ['Cyber', 'Quantum', 'Nova', 'Photon', 'Android', 'Nebula', 'Vector'],
  strategy: ['Tactician', 'Warlord', 'Checkmate', 'Vanguard', 'Sentinel', 'Marshal', 'Gambit']
}
const rnd = (a) => a[Math.floor(Math.random() * a.length)]
const leet = (s) => s.replace(/a/gi, '4').replace(/e/gi, '3').replace(/i/gi, '1').replace(/o/gi, '0')
const MAXBIN = 1500

async function downloadImage(m) {
  const b = require('@whiskeysockets/baileys')
  const img = b.normalizeMessageContent(m.quoted?.message || m.message)?.imageMessage
  if (!img) return null
  const chunks = []; for await (const c of await b.downloadContentFromMessage(img, 'image')) chunks.push(c)
  return Buffer.concat(chunks)
}

export default {
  platform: 'whatsapp',
  name: 'biner',
  alias: ['binary', 'ebinary', 'encodebinary', 'text2binary', 'dbinary', 'decodebinary', 'binary2text', 'debiner', 'bintotext', 'bin2teks', 'decodebiner',
    'fliptext', 'baliktext', 'usernamegen', 'genuser', 'genusername', 'lonjong', 'stretch', 'melar', 'gepeng'],
  category: 'tools',
  desc: 'Biner, fliptext, usernamegen, lonjong/gepeng (.biner, .fliptext, .usernamegen, .lonjong, .gepeng)',

  async run({ sock, m, command, text, reply, prefix }) {
    const input = (text || m.quoted?.text || '').trim()

    if (['biner', 'binary', 'ebinary', 'encodebinary', 'text2binary', 'dbinary', 'decodebinary', 'binary2text', 'debiner', 'bintotext', 'bin2teks', 'decodebiner'].includes(command)) {
      if (!input) return reply(`Masukkan teks atau biner (atau reply pesan).\nContoh: ${prefix}biner halo`)
      if (input.length > MAXBIN) return reply(`Teks terlalu panjang (maks ${MAXBIN} karakter).`)
      const decode = /^(dbinary|decodebinary|binary2text|debiner|bintotext|bin2teks|decodebiner)$/.test(command)
      const encode = /^(ebinary|encodebinary|text2binary)$/.test(command)
      const looksBin = /^[01]{1,32}(\s+[01]{1,32})*$/.test(input)
      if (decode || (!encode && looksBin)) {
        const parts = input.split(/\s+/)
        if (!parts.every((x) => /^[01]+$/.test(x))) return reply('✗ Biner hanya boleh berisi 0 dan 1, dipisahkan spasi.')
        try { return reply(`◈ ${parts.map((x) => String.fromCodePoint(parseInt(x, 2))).join('')}`) } catch { return reply('✗ Biner tidak valid.') }
      }
      return reply([...input].map((c) => c.codePointAt(0).toString(2).padStart(8, '0')).join(' '))
    }

    if (command === 'fliptext' || command === 'baliktext') {
      if (!input) return reply(`Contoh: ${prefix}fliptext halo dunia`)
      return reply(`「 FLIP TEXT 」\n\n• Normal :\n${input}\n\n• Flip :\n${[...input].reverse().join('')}`)
    }

    if (['usernamegen', 'genuser', 'genusername'].includes(command)) {
      if (!input) return reply(`✦ *USERNAME GENERATOR*\n\n${prefix}${command} <nama> | <tema>\nTema: ${Object.keys(THEMES).join(', ')}\n\nContoh: ${prefix}${command} geto | mythology`)
      const [nameRaw, themeRaw] = input.split('|').map((v) => v.trim())
      const name = (nameRaw || 'geto').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 14) || 'geto'
      const theme = THEMES[(themeRaw || '').toLowerCase()] ? themeRaw.toLowerCase() : rnd(Object.keys(THEMES))
      const set = new Set()
      while (set.size < 10) {
        const w = rnd(THEMES[theme]), n = Math.floor(Math.random() * 99) + 1
        set.add(rnd([`${name}${w}`, `${w}${name}`, `${name}_${w.toLowerCase()}`, `${name}.${w.toLowerCase()}`, `x${name}${w}x`, `${leet(name)}${w}`, `${name}${n}`, `${w}_${name}${n}`]))
      }
      return reply(`✦ *USERNAME GENERATOR*\nNama: ${name} • Tema: ${theme}\n\n${[...set].map((u, i) => `${i + 1}. ${u}`).join('\n')}`)
    }

    // lonjong / gepeng
    const buf = await downloadImage(m)
    if (!buf) return reply(`Reply gambar dengan ${prefix}${command}, atau kirim gambar dengan caption itu.`)
    const sharp = require('sharp')
    const { width = 0, height = 0 } = await sharp(buf).metadata()
    if (!width || !height) return reply('✗ Gambar tidak terbaca.')
    const tall = command === 'lonjong' || command === 'stretch' || command === 'melar'
    let w = tall ? width : width * 2, h = tall ? height * 2 : height
    const k = Math.min(1, 2048 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k)
    const out = await sharp(buf).resize(w, h, { fit: 'fill' }).jpeg({ quality: 90 }).toBuffer()
    return sock.sendMessage(m.chat, { image: out, caption: tall ? 'Lonjong ✦' : 'Gepeng ✦' }, { quoted: m.msg })
  }
}
