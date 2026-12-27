// #daftar Nombre,Edad — obligatorio antes de usar otras funciones (si requireRegister = true)
import register from '../../lib/register.js'

export default {
  name: 'daftar',
  alias: ['register', 'reg'],
  category: 'main',
  desc: 'Regístrate para poder usar el bot (Nombre,Edad)',

  async run(ctx) {
    const { text, reply, prefix } = ctx
    if (register.already(ctx)) return
    // Nombre,Edad | Nombre.Edad | Nombre#Edad | Nombre-Edad | Nombre Edad
    const match = /^(.+?)\s*[,.#\-\s]\s*(\d{1,3})$/.exec(text.trim())
    const name = match?.[1].trim()
    const age = Number(match?.[2])
    if (!name || name.length < 2 || age < 5 || age > 100) {
      return reply(`Formato incorrecto. Edad 5 - 100.\nEjemplo: ${prefix}daftar Budi, 18`)
    }
    if (name.length > 40) return reply('El nombre debe tener máximo 40 caracteres.')
    return register.complete(ctx, name, age)
  }
}
