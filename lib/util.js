const MAP = {
  a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',
  n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
}
const smallcaps = (s) => String(s).toLowerCase().replace(/[a-z]/g, (c) => MAP[c])

function runtime(sec) {
  sec = Math.floor(sec)
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60), s = sec % 60
  return [d && d + 'h', h && h + 'j', m && m + 'm', s + 'd'].filter(Boolean).join(' ')
}

function greeting(tz) {
  let h = 12
  try {
    h = parseInt(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }).format(new Date()), 10)
  } catch {}
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const digits = (s) => String(s || '').replace(/\D/g, '')

const _exports = { smallcaps, runtime, greeting, digits }

export default _exports
export { _exports as 'module.exports' }
