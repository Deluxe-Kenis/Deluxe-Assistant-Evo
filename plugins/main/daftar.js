// .daftar Nama,Umur — wajib sebelum pakai fitur lain (kalau requireRegister = true)
import register from '../../lib/register.js'

export default {
  name: 'daftar',
  alias: ['register', 'reg'],
  category: 'main',
  desc: 'Daftar supaya bisa pakai bot (Nama,Umur)',

  async run(ctx) {
    const { text, reply, prefix } = ctx
    if (register.already(ctx)) return
    // Nama,Umur | Nama.Umur | Nama#Umur | Nama-Umur | Nama Umur
    const match = /^(.+?)\s*[,.#\-\s]\s*(\d{1,3})$/.exec(text.trim())
    const name = match?.[1].trim()
    const age = Number(match?.[2])
    if (!name || name.length < 2 || age < 5 || age > 100) {
      return reply(`Format salah. Umur 5 - 100.\nContoh: ${prefix}daftar Budi, 18`)
    }
    if (name.length > 40) return reply('Nama maksimal 40 karakter.')
    return register.complete(ctx, name, age)
  }
}
