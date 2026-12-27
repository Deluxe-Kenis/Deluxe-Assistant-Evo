// HAIMIYA MD - 200 utilidades de owner
// Todos los comandos son solo para owner mediante los metadatos plugin.owner.

import os from 'os'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import _m151 from 'url'
const { URL } = _m151
const COMMANDS = [
  { name: "owninfo", desc: "Resumen de información del bot", category: "system" },
  { name: "ownuptime", desc: "Ver tiempo activo del bot", category: "system" },
  { name: "ownmemory", desc: "Ver uso de memoria", category: "system" },
  { name: "owncpu", desc: "Info del proceso Node.js", category: "system" },
  { name: "ownplatform", desc: "Info de la plataforma de ejecución", category: "system" },
  { name: "ownnode", desc: "Versión de Node.js", category: "system" },
  { name: "ownnpm", desc: "Info de la versión de npm", category: "system" },
  { name: "ownpid", desc: "Ver ID de proceso", category: "system" },
  { name: "owncwd", desc: "Ver directorio de trabajo", category: "system" },
  { name: "ownenv", desc: "Resumen seguro del entorno", category: "system" },
  { name: "ownclock", desc: "Hora del servidor", category: "system" },
  { name: "owndate", desc: "Fecha del servidor", category: "system" },
  { name: "ownweekday", desc: "Día del servidor", category: "system" },
  { name: "owntimezone", desc: "Zona horaria del servidor", category: "system" },
  { name: "ownload", desc: "Info de carga del proceso", category: "system" },
  { name: "ownheap", desc: "Detalle de memoria heap", category: "system" },
  { name: "ownrss", desc: "Detalle de memoria RSS", category: "system" },
  { name: "ownuptimebot", desc: "Tiempo activo en formato breve", category: "system" },
  { name: "ownhealth", desc: "Verificación básica de estado", category: "system" },
  { name: "ownruntime", desc: "Resumen del entorno de ejecución", category: "system" },
  { name: "ownconfig", desc: "Ver resumen de configuración", category: "config" },
  { name: "ownconfigkeys", desc: "Lista de claves de configuración guardadas", category: "config" },
  { name: "owngetmode", desc: "Ver modo del bot", category: "config" },
  { name: "ownsetpublic", desc: "Establecer modo público", category: "config" },
  { name: "ownsetself", desc: "Establecer modo self", category: "config" },
  { name: "ownsetprefix", desc: "Ver prefijo del bot", category: "config" },
  { name: "ownsetbotname", desc: "Ver nombre del bot", category: "config" },
  { name: "ownsetownername", desc: "Ver nombre del owner", category: "config" },
  { name: "ownsetlimit", desc: "Ver límite diario", category: "config" },
  { name: "ownsettimezone", desc: "Ver zona horaria", category: "config" },
  { name: "ownconfigexport", desc: "Exportar configuración no secreta", category: "config" },
  { name: "ownconfigcheck", desc: "Validar archivo de configuración", category: "config" },
  { name: "ownconfigresetmode", desc: "Restablecer override de modo", category: "config" },
  { name: "ownconfigresetname", desc: "Restablecer override del nombre del bot", category: "config" },
  { name: "ownconfigresetowner", desc: "Restablecer override del nombre del owner", category: "config" },
  { name: "ownconfigresetprefix", desc: "Restablecer override del prefijo", category: "config" },
  { name: "ownconfigresetlimit", desc: "Restablecer override del límite", category: "config" },
  { name: "ownconfighelp", desc: "Guía de configuración de owner", category: "config" },
  { name: "ownconfigbackup", desc: "Copiar configuración a texto", category: "config" },
  { name: "ownconfigstatus", desc: "Estado de overrides de configuración", category: "config" },
  { name: "ownupper", desc: "Convertir texto a mayúsculas", category: "text" },
  { name: "ownlower", desc: "Convertir texto a minúsculas", category: "text" },
  { name: "owntitle", desc: "Convertir texto a Title Case", category: "text" },
  { name: "ownreverse", desc: "Invertir texto", category: "text" },
  { name: "ownwordcount", desc: "Contar palabras", category: "text" },
  { name: "owncharcount", desc: "Contar caracteres", category: "text" },
  { name: "ownlinecount", desc: "Contar líneas", category: "text" },
  { name: "owntrim", desc: "Limpiar espacios", category: "text" },
  { name: "ownslug", desc: "Crear slug de texto", category: "text" },
  { name: "owninitial", desc: "Obtener iniciales", category: "text" },
  { name: "ownnumberlines", desc: "Numerar cada línea", category: "text" },
  { name: "owndedupe", desc: "Eliminar líneas duplicadas", category: "text" },
  { name: "ownsortaz", desc: "Ordenar líneas A-Z", category: "text" },
  { name: "ownsortza", desc: "Ordenar líneas Z-A", category: "text" },
  { name: "ownvowels", desc: "Contar vocales", category: "text" },
  { name: "ownconsonants", desc: "Contar consonantes", category: "text" },
  { name: "ownremoveemoji", desc: "Eliminar emojis", category: "text" },
  { name: "ownremoveangka", desc: "Eliminar números", category: "text" },
  { name: "owntextpreview", desc: "Vista previa de texto", category: "text" },
  { name: "owntexthelp", desc: "Guía de herramientas de texto", category: "text" },
  { name: "ownjsonpretty", desc: "Formatear JSON", category: "json" },
  { name: "ownjsonmin", desc: "Minificar JSON", category: "json" },
  { name: "ownjsoncheck", desc: "Validar JSON", category: "json" },
  { name: "ownjsonkeys", desc: "Ver claves de JSON", category: "json" },
  { name: "ownjsonvalues", desc: "Ver valores de JSON", category: "json" },
  { name: "ownjsonarray", desc: "Contar elementos de array JSON", category: "json" },
  { name: "ownjsonsort", desc: "Ordenar claves de JSON", category: "json" },
  { name: "ownjsonescape", desc: "Escapar cadena JSON", category: "json" },
  { name: "ownjsonunescape", desc: "Desescapar cadena JSON", category: "json" },
  { name: "ownjsontype", desc: "Detectar tipo de JSON", category: "json" },
  { name: "ownjsonlength", desc: "Contar longitud de JSON", category: "json" },
  { name: "ownjsonclone", desc: "Copiar JSON formateado", category: "json" },
  { name: "ownjsonhelp", desc: "Guía de herramientas JSON", category: "json" },
  { name: "ownjsonsample", desc: "Ejemplo de formato JSON", category: "json" },
  { name: "ownjsonobject", desc: "Crear objeto JSON vacío", category: "json" },
  { name: "ownjsonarraynew", desc: "Crear array JSON vacío", category: "json" },
  { name: "ownjsonnull", desc: "Mostrar valor null de JSON", category: "json" },
  { name: "ownjsontrue", desc: "Mostrar booleano true", category: "json" },
  { name: "ownjsonfalse", desc: "Mostrar booleano false", category: "json" },
  { name: "ownjsonvalidate", desc: "Verificar sintaxis de JSON", category: "json" },
  { name: "ownb64enc", desc: "Codificar Base64", category: "encode" },
  { name: "ownb64dec", desc: "Decodificar Base64", category: "encode" },
  { name: "ownhexenc", desc: "Codificar Hex", category: "encode" },
  { name: "ownhexdec", desc: "Decodificar Hex", category: "encode" },
  { name: "ownurlenc", desc: "Codificar URL", category: "encode" },
  { name: "ownurldec", desc: "Decodificar URL", category: "encode" },
  { name: "ownhtmlenc", desc: "Codificar HTML", category: "encode" },
  { name: "ownhtmldec", desc: "Decodificar HTML", category: "encode" },
  { name: "ownbinaryenc", desc: "Codificar binario", category: "encode" },
  { name: "ownbinarydec", desc: "Decodificar binario", category: "encode" },
  { name: "ownsha256", desc: "Hash SHA-256", category: "encode" },
  { name: "ownsha1", desc: "Hash SHA-1", category: "encode" },
  { name: "ownmd5", desc: "Hash MD5", category: "encode" },
  { name: "ownutf8len", desc: "Longitud en bytes UTF-8", category: "encode" },
  { name: "ownascii", desc: "Código de caracteres", category: "encode" },
  { name: "ownmorse", desc: "Codificar Morse", category: "encode" },
  { name: "ownmorsedec", desc: "Decodificar Morse", category: "encode" },
  { name: "ownrot13", desc: "Codificar ROT13", category: "encode" },
  { name: "ownencodehelp", desc: "Guía de codificación", category: "encode" },
  { name: "ownrandomtoken", desc: "Crear token aleatorio local", category: "encode" },
  { name: "ownsum", desc: "Sumar números", category: "math" },
  { name: "ownmultiply", desc: "Multiplicar números", category: "math" },
  { name: "ownaverage", desc: "Promedio de números", category: "math" },
  { name: "ownmedian", desc: "Mediana de números", category: "math" },
  { name: "ownmin", desc: "Valor mínimo", category: "math" },
  { name: "ownmax", desc: "Valor máximo", category: "math" },
  { name: "ownpercent", desc: "Calcular porcentaje", category: "math" },
  { name: "owndiscount", desc: "Calcular precio con descuento", category: "math" },
  { name: "owntax", desc: "Calcular precio + impuesto", category: "math" },
  { name: "ownfactorial", desc: "Calcular factorial", category: "math" },
  { name: "ownfibonacci", desc: "Serie Fibonacci", category: "math" },
  { name: "ownprime", desc: "Verificar número primo", category: "math" },
  { name: "owngcd", desc: "MCD de dos números", category: "math" },
  { name: "ownlcm", desc: "MCM de dos números", category: "math" },
  { name: "ownround", desc: "Redondear número", category: "math" },
  { name: "ownceil", desc: "Redondear hacia arriba", category: "math" },
  { name: "ownfloor", desc: "Redondear hacia abajo", category: "math" },
  { name: "ownrandom", desc: "Número aleatorio", category: "math" },
  { name: "owndiceroll", desc: "Lanzar dado", category: "math" },
  { name: "ownmathhelp", desc: "Guía de calculadora", category: "math" },
  { name: "owntime", desc: "Hora local del servidor", category: "time" },
  { name: "owndatetime", desc: "Fecha y hora", category: "time" },
  { name: "ownday", desc: "Nombre del día", category: "time" },
  { name: "ownmonth", desc: "Nombre del mes", category: "time" },
  { name: "ownyear", desc: "Año actual", category: "time" },
  { name: "ownduration", desc: "Convertir segundos a duración", category: "time" },
  { name: "owndatediff", desc: "Diferencia entre dos fechas", category: "time" },
  { name: "ownleapyear", desc: "Verificar año bisiesto", category: "time" },
  { name: "owndaysmonth", desc: "Cantidad de días del mes", category: "time" },
  { name: "ownunix", desc: "Marca de tiempo Unix", category: "time" },
  { name: "ownunixms", desc: "Marca de tiempo Unix en milisegundos", category: "time" },
  { name: "owniso", desc: "Hora ISO", category: "time" },
  { name: "ownwib", desc: "Hora WIB", category: "time" },
  { name: "ownwita", desc: "Hora WITA", category: "time" },
  { name: "ownwit", desc: "Hora WIT", category: "time" },
  { name: "owntimehelp", desc: "Guía de herramientas de tiempo", category: "time" },
  { name: "owncalendar", desc: "Calendario de este mes", category: "time" },
  { name: "ownweek", desc: "Número de semana del año", category: "time" },
  { name: "ownagecalc", desc: "Calcular edad desde una fecha", category: "time" },
  { name: "owncountdown", desc: "Contar días restantes hasta una fecha", category: "time" },
  { name: "owngroupinfo", desc: "Info del grupo actual", category: "group" },
  { name: "owngrouptotal", desc: "Cantidad de miembros del grupo", category: "group" },
  { name: "owngroupadmins", desc: "Lista de administradores del grupo", category: "group" },
  { name: "owngroupmembers", desc: "Lista de miembros del grupo", category: "group" },
  { name: "owngroupname", desc: "Nombre del grupo actual", category: "group" },
  { name: "owngroupdesc", desc: "Descripción del grupo", category: "group" },
  { name: "owngroupid", desc: "ID del grupo actual", category: "group" },
  { name: "owngrouplink", desc: "Info del enlace de invitación del grupo", category: "group" },
  { name: "owngroupbotrole", desc: "Ver estado del bot en el grupo", category: "group" },
  { name: "owngroupparticipants", desc: "Resumen de participantes del grupo", category: "group" },
  { name: "owngroupowner", desc: "Info del creador del grupo", category: "group" },
  { name: "owngroupcreated", desc: "Info de metadatos del grupo", category: "group" },
  { name: "owngrouphelp", desc: "Guía de utilidades de grupo", category: "group" },
  { name: "owngroupmention", desc: "Formato de mención de grupo", category: "group" },
  { name: "owngroupannounce", desc: "Plantilla de anuncio de grupo", category: "group" },
  { name: "owngrouprules", desc: "Plantilla de reglas de grupo", category: "group" },
  { name: "owngroupwelcome", desc: "Plantilla de mensaje de bienvenida", category: "group" },
  { name: "owngroupgoodbye", desc: "Plantilla de mensaje de despedida", category: "group" },
  { name: "owngroupaudit", desc: "Auditoría de metadatos del grupo", category: "group" },
  { name: "owngroupstatus", desc: "Estado del contexto del grupo", category: "group" },
  { name: "ownuserhelp", desc: "Guía de utilidades de usuario", category: "user" },
  { name: "ownuserjid", desc: "Ver JID del remitente", category: "user" },
  { name: "ownusernumber", desc: "Obtener número del remitente", category: "user" },
  { name: "ownusername", desc: "Ver nombre del remitente", category: "user" },
  { name: "ownuserquoted", desc: "Info del mensaje respondido", category: "user" },
  { name: "ownusermention", desc: "Formato de mención de usuario", category: "user" },
  { name: "ownuserlink", desc: "Crear enlace de WhatsApp", category: "user" },
  { name: "ownusercheck", desc: "Validar formato de número", category: "user" },
  { name: "ownuserclean", desc: "Limpiar formato de número", category: "user" },
  { name: "ownusercountry", desc: "Detectar prefijo del número", category: "user" },
  { name: "ownuserprofile", desc: "Info del perfil del remitente disponible", category: "user" },
  { name: "ownusermessage", desc: "Resumen del mensaje actual", category: "user" },
  { name: "ownuserlength", desc: "Longitud del mensaje actual", category: "user" },
  { name: "ownuserwords", desc: "Cantidad de palabras del mensaje actual", category: "user" },
  { name: "ownuserhash", desc: "Hash de identidad del remitente", category: "user" },
  { name: "ownuserdate", desc: "Fecha del mensaje", category: "user" },
  { name: "ownuserchat", desc: "ID del chat actual", category: "user" },
  { name: "ownuserplatform", desc: "Plataforma del chat actual", category: "user" },
  { name: "ownuserisgroup", desc: "Verificar si el chat es un grupo", category: "user" },
  { name: "ownuserisowner", desc: "Verificar estado de owner de la sesión", category: "user" },
  { name: "ownhelp200", desc: "Lista de categorías de menú owner adicionales", category: "maintenance" },
  { name: "ownpluginstatus", desc: "Estado del cargador de plugins", category: "maintenance" },
  { name: "owncasehelp", desc: "Guía de gestión de cases", category: "maintenance" },
  { name: "ownreloadhelp", desc: "Guía de recarga del bot", category: "maintenance" },
  { name: "ownbackuphelp", desc: "Guía de respaldo del proyecto", category: "maintenance" },
  { name: "ownrestorehelp", desc: "Guía de restauración de respaldo", category: "maintenance" },
  { name: "ownloghelp", desc: "Guía de logs del bot", category: "maintenance" },
  { name: "ownsecurityhelp", desc: "Lista de verificación de seguridad del bot", category: "maintenance" },
  { name: "ownpermissionhelp", desc: "Guía de permisos del bot", category: "maintenance" },
  { name: "ownstorage", desc: "Info de espacio disponible del proceso", category: "maintenance" },
  { name: "ownfilecheck", desc: "Verificar archivos de configuración principales", category: "maintenance" },
  { name: "owndbcheck", desc: "Verificar carpeta database", category: "maintenance" },
  { name: "owntmpcheck", desc: "Verificar carpeta temporal", category: "maintenance" },
  { name: "ownpluginlist", desc: "Lista de plugins de owner", category: "maintenance" },
  { name: "owncommandcount", desc: "Cantidad de comandos adicionales del menú owner", category: "maintenance" },
  { name: "ownmenustatus", desc: "Estado del parser de menú", category: "maintenance" },
  { name: "ownbotstatus", desc: "Resumen de estado del bot", category: "maintenance" },
  { name: "ownsupport", desc: "Plantilla de información de soporte", category: "maintenance" },
  { name: "ownreportformat", desc: "Formato de reporte de error", category: "maintenance" },
  { name: "ownmaintenancemode", desc: "Plantilla de aviso de mantenimiento", category: "maintenance" }
]
const MORSE = {a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'}
const html = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const safe = v => v === undefined ? '(no establecido)' : typeof v === 'string' ? v : JSON.stringify(v)
const parseNums = t => { const a=String(t).split(/[\s,]+/).filter(Boolean).map(Number); if(!a.length||a.some(x=>!Number.isFinite(x))) throw Error('Ingresa números válidos, sepáralos con coma/espacio.'); return a }
const date = (tz='Asia/Jakarta',opts={}) => new Date().toLocaleString('es-ES',{timeZone:tz,...opts})
async function runCommand(ctx) {
 const {command, text='', args=[], reply, m, sock, config, isGroup, prefix='.'}=ctx
 const input=String(text||'').trim(), lower=input.toLowerCase(), now=new Date()
 const cmd=COMMANDS.find(x=>x.name===command)
 if(!cmd) return false
 const say = value => reply(String(value).slice(0,3500))
 const help=`*${command}*\n${cmd.desc}\n${input?'':'Usa: '+prefix+command+' [entrada si es necesaria]'}`
 try {
  switch(command) {
   case 'owninfo': return say(`*INFO DEL OWNER REZE*\nNode: ${process.version}\nPlataforma: ${process.platform}\nTiempo activo: ${Math.floor(process.uptime())} segundos\nPID: ${process.pid}\nMemoria RSS: ${Math.round(process.memoryUsage().rss/1048576)} MB`)
   case 'ownuptime': case 'ownuptimebot': return say(`${Math.floor(process.uptime()/86400)} días ${Math.floor(process.uptime()/3600)%24} horas ${Math.floor(process.uptime()/60)%60} minutos`)
   case 'ownmemory': case 'ownheap': case 'ownrss': return say(Object.entries(process.memoryUsage()).map(([k,v])=>`${k}: ${(v/1048576).toFixed(2)} MB`).join('\n'))
   case 'owncpu': return say(`CPU: ${os.cpus()[0]?.model||'desconocido'}\nNúcleos: ${os.cpus().length}\nCarga: ${os.loadavg().map(x=>x.toFixed(2)).join(' / ')}`)
   case 'ownplatform': case 'ownruntime': return say(`SO: ${os.type()} ${os.release()}\nArquitectura: ${os.arch()}\nNode: ${process.version}\nPlataforma: ${process.platform}`)
   case 'ownnode': return say(process.version)
   case 'ownnpm': return say('La versión de npm se puede consultar desde la terminal del panel: npm -v')
   case 'ownpid': return say(String(process.pid))
   case 'owncwd': return say(process.cwd())
   case 'ownenv': return say(`NODE_ENV: ${process.env.NODE_ENV||'no establecido'}\nTZ: ${process.env.TZ||'predeterminado del servidor'}\nLas variables secretas no se muestran.`)
   case 'ownclock': case 'owntime': case 'owndatetime': case 'ownwib': return say(date('Asia/Jakarta'))
   case 'owndate': return say(date('Asia/Jakarta',{dateStyle:'full'}))
   case 'ownweekday': case 'ownday': return say(date('Asia/Jakarta',{weekday:'long'}))
   case 'ownmonth': return say(date('Asia/Jakarta',{month:'long'}))
   case 'ownyear': return say(String(now.getFullYear()))
   case 'owntimezone': return say('WIB UTC+7\nWITA UTC+8\nWIT UTC+9')
   case 'ownwita': return say(date('Asia/Makassar'))
   case 'ownwit': return say(date('Asia/Jayapura'))
   case 'ownload': return say(`Carga promedio: ${os.loadavg().join(', ')}\nNúcleos CPU: ${os.cpus().length}`)
   case 'ownhealth': case 'ownbotstatus': return say(`Entorno: activo\nTiempo activo: ${Math.floor(process.uptime())} segundos\nMemoria: ${(process.memoryUsage().rss/1048576).toFixed(1)} MB\nPlataforma: ${process.platform}`)
   case 'ownconfig': case 'ownconfigstatus': return say(['botName','ownerName','mode','prefix','limitHarian','timezone'].map(k=>`${k}: ${safe(config?.get?.(k))}`).join('\n'))
   case 'ownconfigkeys': return say('Claves de configuración comunes: botName, ownerName, mode, prefix, limitHarian, timezone, packname, author')
   case 'owngetmode': return say(`Modo: ${safe(config?.get?.('mode'))}`)
   case 'ownsetpublic': config?.set?.('mode','public'); return say('Modo del bot establecido en public.')
   case 'ownsetself': config?.set?.('mode','self'); return say('Modo del bot establecido en self.')
   case 'ownsetprefix': return say(`Prefijo: ${safe(config?.get?.('prefix'))}`)
   case 'ownsetbotname': return say(`Nombre del bot: ${safe(config?.get?.('botName'))}`)
   case 'ownsetownername': return say(`Nombre del owner: ${safe(config?.get?.('ownerName'))}`)
   case 'ownsetlimit': return say(`Límite diario: ${safe(config?.get?.('limitHarian'))}`)
   case 'ownsettimezone': return say(`Zona horaria: ${safe(config?.get?.('timezone'))}`)
   case 'ownconfigexport': { const obj={}; for(const k of ['botName','ownerName','mode','prefix','limitHarian','timezone','packname','author']) obj[k]=config?.get?.(k); return say(JSON.stringify(obj,null,2)) }
   case 'ownconfigcheck': return say('Ayudante de configuración disponible: '+String(!!config?.get&&!!config?.set)+'\nArchivo override: database/config.json')
   case 'ownconfigresetmode': config?.unset?.('mode'); return say('Override de modo eliminado.')
   case 'ownconfigresetname': config?.unset?.('botName'); return say('Override de botName eliminado.')
   case 'ownconfigresetowner': config?.unset?.('ownerName'); return say('Override de ownerName eliminado.')
   case 'ownconfigresetprefix': config?.unset?.('prefix'); return say('Override de prefix eliminado.')
   case 'ownconfigresetlimit': config?.unset?.('limitHarian'); return say('Override de limitHarian eliminado.')
   case 'ownconfighelp': case 'ownconfigbackup': return say('Usa #set [clave] [valor] para cambiar la configuración. El respaldo del proyecto se realiza desde el panel/terminal, no por chat.')
   case 'ownupper': return say(input.toUpperCase())
   case 'ownlower': return say(input.toLowerCase())
   case 'owntitle': return say(input.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()))
   case 'ownreverse': return say([...input].reverse().join(''))
   case 'ownwordcount': case 'ownuserwords': return say(String((input.match(/\S+/g)||[]).length))
   case 'owncharcount': case 'ownuserlength': return say(String(input.length))
   case 'ownlinecount': return say(String(input.split(/\r?\n/).length))
   case 'owntrim': case 'owntextpreview': return say(input.trim().replace(/[ \t]+/g,' ').slice(0,3000))
   case 'ownslug': return say(input.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))
   case 'owninitial': return say(input.split(/\s+/).filter(Boolean).map(x=>x[0].toUpperCase()).join(''))
   case 'ownnumberlines': return say(input.split(/\r?\n/).map((x,i)=>`${i+1}. ${x}`).join('\n'))
   case 'owndedupe': return say([...new Set(input.split(/\r?\n/))].join('\n'))
   case 'ownsortaz': return say(input.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join('\n'))
   case 'ownsortza': return say(input.split(/\r?\n/).sort((a,b)=>b.localeCompare(a)).join('\n'))
   case 'ownvowels': return say(String((input.match(/[aiueo]/gi)||[]).length))
   case 'ownconsonants': return say(String((input.match(/[b-df-hj-np-tv-z]/gi)||[]).length))
   case 'ownremoveemoji': return say(input.replace(/\p{Extended_Pictographic}/gu,''))
   case 'ownremoveangka': return say(input.replace(/[0-9]/g,''))
   case 'ownjsonpretty': case 'ownjsonvalidate': case 'ownjsonclone': return say(JSON.stringify(JSON.parse(input),null,2))
   case 'ownjsonmin': return say(JSON.stringify(JSON.parse(input)))
   case 'ownjsoncheck': return say((JSON.parse(input),'JSON válido.'))
   case 'ownjsonkeys': {const o=JSON.parse(input);return say(Array.isArray(o)?'JSON es un array.':Object.keys(o).join('\n')||'(sin claves)')}
   case 'ownjsonvalues': return say(Object.values(JSON.parse(input)).map(v=>JSON.stringify(v)).join('\n'))
   case 'ownjsonarray': return say(String(JSON.parse(input).length ?? 'La entrada no es un array'))
   case 'ownjsonsort': {const o=JSON.parse(input);return say(JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a],[b])=>a.localeCompare(b))),null,2))}
   case 'ownjsonescape': return say(JSON.stringify(input))
   case 'ownjsonunescape': return say(JSON.parse(input))
   case 'ownjsontype': return say(Array.isArray(JSON.parse(input))?'array':typeof JSON.parse(input))
   case 'ownjsonlength': return say(String(input.length))
   case 'ownjsonhelp': return say('Envía JSON después del comando. Ejemplo: #ownjsonpretty {"nombre":"Haimiya"}')
   case 'ownjsonsample': return say('{\n  "botName": "HAIMIYA MD",\n  "mode": "public"\n}')
   case 'ownjsonobject': return say('{}')
   case 'ownjsonarraynew': return say('[]')
   case 'ownjsonnull': return say('null')
   case 'ownjsontrue': return say('true')
   case 'ownjsonfalse': return say('false')
   case 'ownb64enc': return say(Buffer.from(input).toString('base64'))
   case 'ownb64dec': return say(Buffer.from(input,'base64').toString('utf8'))
   case 'ownhexenc': return say(Buffer.from(input).toString('hex'))
   case 'ownhexdec': return say(Buffer.from(input,'hex').toString('utf8'))
   case 'ownurlenc': return say(encodeURIComponent(input))
   case 'ownurldec': return say(decodeURIComponent(input))
   case 'ownhtmlenc': return say(html(input))
   case 'ownhtmldec': return say(input.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&'))
   case 'ownbinaryenc': return say([...Buffer.from(input)].map(b=>b.toString(2).padStart(8,'0')).join(' '))
   case 'ownbinarydec': return say(Buffer.from(input.trim().split(/\s+/).map(x=>parseInt(x,2))).toString('utf8'))
   case 'ownsha256': case 'ownsha1': case 'ownmd5': return say(crypto.createHash(command.slice(3)).update(input).digest('hex'))
   case 'ownutf8len': return say(String(Buffer.byteLength(input,'utf8')))
   case 'ownascii': return say([...input].map(c=>`${c}: U+${c.codePointAt(0).toString(16).toUpperCase()}`).join('\n'))
   case 'ownmorse': return say(input.toLowerCase().split('').map(c=>c===' '?' / ':MORSE[c]||'').join(' '))
   case 'ownmorsedec': {const rev=Object.fromEntries(Object.entries(MORSE).map(([k,v])=>[v,k]));return say(input.trim().split(/\s*\/\s*|\s{2,}/).map(x=>rev[x]||'').join(''))}
   case 'ownrot13': return say(input.replace(/[a-z]/gi,c=>String.fromCharCode(c.charCodeAt(0)+(c.toLowerCase()<'n'?13:-13))))
   case 'ownencodehelp': return say('Ejemplo: #ownb64enc texto | #ownurlenc texto | #ownsha256 texto')
   case 'ownrandomtoken': return say(crypto.randomBytes(18).toString('hex'))
   case 'ownsum': return say(String(parseNums(input).reduce((a,b)=>a+b,0)))
   case 'ownmultiply': return say(String(parseNums(input).reduce((a,b)=>a*b,1)))
   case 'ownaverage': {const a=parseNums(input);return say(String(a.reduce((x,y)=>x+y,0)/a.length))}
   case 'ownmedian': {const a=parseNums(input).sort((x,y)=>x-y),i=Math.floor(a.length/2);return say(String(a.length%2?a[i]:(a[i-1]+a[i])/2))}
   case 'ownmin': return say(String(Math.min(...parseNums(input))))
   case 'ownmax': return say(String(Math.max(...parseNums(input))))
   case 'ownpercent': {const a=parseNums(input);if(a.length!==2||!a[1])throw Error('Formato: valor,total');return say((a[0]/a[1]*100).toFixed(2)+'%')}
   case 'owndiscount': case 'owntax': {const a=parseNums(input);if(a.length!==2)throw Error('Formato: precio,porcentaje');const v=command==='owndiscount'?a[0]*(1-a[1]/100):a[0]*(1+a[1]/100);return say('Rp '+Math.round(v).toLocaleString('id-ID'))}
   case 'ownfactorial': {let n=Number(input);if(!Number.isInteger(n)||n<0||n>170)throw Error('Ingresa un número entero de 0 a 170');let v=1;for(let i=2;i<=n;i++)v*=i;return say(String(v))}
   case 'ownfibonacci': {let n=Number(input);if(!Number.isInteger(n)||n<1||n>40)throw Error('Ingresa la cantidad de términos 1-40');let a=0,b=1,r=[];for(let i=0;i<n;i++){r.push(a);[a,b]=[b,a+b]}return say(r.join(', '))}
   case 'ownprime': {let n=Number(input),p=Number.isInteger(n)&&n>1;for(let i=2;i<=Math.sqrt(n)&&p;i++)if(n%i===0)p=false;return say(p?'Es un número primo':'No es un número primo')}
   case 'owngcd': case 'ownlcm': {let [a,b]=parseNums(input);if(!Number.isInteger(a)||!Number.isInteger(b))throw Error('Usa dos números enteros');let x=Math.abs(a),y=Math.abs(b),aa=x,bb=y;while(bb)[aa,bb]=[bb,aa%bb];return say(String(command==='owngcd'?aa:(aa?Math.abs(x*y)/aa:0)))}
   case 'ownround': return say(String(Math.round(Number(input))))
   case 'ownceil': return say(String(Math.ceil(Number(input))))
   case 'ownfloor': return say(String(Math.floor(Number(input))))
   case 'ownrandom': return say(String(Math.floor(Math.random()*100)+1))
   case 'owndiceroll': return say('🎲 '+(1+Math.floor(Math.random()*6)))
   case 'ownmathhelp': return say('Separa los números con comas. Ejemplo: #ownsum 2,3,4')
   case 'ownduration': {let n=Number(input);if(!Number.isFinite(n)||n<0)throw Error('Ingresa los segundos');n=Math.floor(n);return say([Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,'0')).join(':'))}
   case 'owndatediff': {const a=input.split(/\s+/);if(a.length!==2)throw Error('Formato: YYYY-MM-DD YYYY-MM-DD');const ds=a.map(x=>new Date(x+'T00:00:00Z'));if(ds.some(x=>isNaN(x)))throw Error('Fecha no válida');return say(Math.abs(Math.round((ds[1]-ds[0])/86400000))+' días')}
   case 'ownleapyear': {const y=Number(input);return say(Number.isInteger(y)&&((y%4===0&&y%100!==0)||y%400===0)?'Año bisiesto':'No es año bisiesto')}
   case 'owndaysmonth': {const [y,m]=parseNums(input);return say(String(new Date(y,m,0).getDate())+' días')}
   case 'ownunix': return say(String(Math.floor(Date.now()/1000)))
   case 'ownunixms': return say(String(Date.now()))
   case 'owniso': return say(now.toISOString())
   case 'owntimehelp': return say('Ejemplo: #ownduration 3661 | #owndatediff 2026-01-01 2026-12-31')
   case 'owncalendar': return say(`${date('Asia/Jakarta',{month:'long',year:'numeric'})}\n${Array.from({length:new Date(now.getFullYear(),now.getMonth()+1,0).getDate()},(_,i)=>i+1).join('  ')}`)
   case 'ownweek': return say(String(Math.ceil((((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(now.getFullYear(),0,1))/86400000)+new Date(now.getFullYear(),now.getMonth(),now.getDate()).getUTCDay()+1)/7)))
   case 'ownagecalc': {const d=new Date(input),n=new Date();if(!/^\d{4}-\d{2}-\d{2}$/.test(input)||isNaN(d))throw Error('Formato YYYY-MM-DD');let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return say(a+' años')}
   case 'owncountdown': {const d=new Date(input+'T00:00:00');if(isNaN(d))throw Error('Formato YYYY-MM-DD');return say(Math.ceil((d-new Date())/86400000)+' días')}
   case 'owngroupinfo': case 'owngrouptotal': case 'owngroupadmins': case 'owngroupmembers': case 'owngroupname': case 'owngroupdesc': case 'owngroupid': case 'owngrouplink': case 'owngroupbotrole': case 'owngroupparticipants': case 'owngroupowner': case 'owngroupcreated': case 'owngroupaudit': case 'owngroupstatus': {
    if(!isGroup) return say('Usa este comando dentro de un grupo de WhatsApp.')
    const meta=await sock.groupMetadata(m.chat);const parts=meta.participants||[];const admins=parts.filter(p=>p.admin)
    if(command==='owngrouptotal')return say(`Miembros: ${parts.length}`)
    if(command==='owngroupadmins')return say('Administradores del grupo:\n'+admins.map(p=>'• @'+p.id.split('@')[0]).join('\n'),{mentions:admins.map(p=>p.id)})
    if(command==='owngroupmembers')return say('Miembros del grupo: '+parts.length+'\n'+parts.slice(0,80).map(p=>'• '+p.id.split('@')[0]).join('\n'))
    if(command==='owngroupname')return say(meta.subject||'-')
    if(command==='owngroupdesc')return say(meta.desc||'No hay descripción.')
    if(command==='owngroupid')return say(m.chat)
    if(command==='owngrouplink')return say('Usa la configuración del grupo de WhatsApp para ver o restablecer el enlace de invitación.')
    if(command==='owngroupbotrole')return say(parts.find(p=>p.id===sock.user?.id)?.admin?'El bot es administrador.':'El bot no es administrador.')
    if(command==='owngroupowner')return say(meta.owner||'Información del creador no disponible.')
    return say(`Nombre: ${meta.subject}\nID: ${m.chat}\nMiembros: ${parts.length}\nAdministradores: ${admins.length}\nDescripción: ${meta.desc||'-'}`)
   }
   case 'owngrouphelp': return say('Los comandos de metadatos de grupo solo se pueden usar dentro de un grupo. No se realizan cambios en la configuración del grupo.')
   case 'owngroupmention': return say('Formato de mención: @número (usa la función de etiqueta en el mensaje).')
   case 'owngroupannounce': return say('*ANUNCIO DE GRUPO*\n\nContenido del anuncio:\n\nPor favor, presten atención todos los miembros.')
   case 'owngrouprules': return say('*REGLAS DEL GRUPO*\n1. Respetarse mutuamente\n2. Evitar el spam\n3. Obedecer a los administradores\n4. Cuidar la privacidad de los miembros')
   case 'owngroupwelcome': return say('Bienvenido @user al grupo *{group}*. No olvides leer la descripción y las reglas del grupo.')
   case 'owngroupgoodbye': return say('Gracias por ser parte de este grupo. ¡Mucho éxito siempre!')
   case 'ownuserjid': return say(m.sender||'JID no disponible')
   case 'ownusernumber': return say((m.sender||'').split('@')[0])
   case 'ownusername': return say(m.pushName||'Nombre no disponible')
   case 'ownuserquoted': return say(m.quoted?`Mensaje respondido disponible. Remitente: ${m.quoted.sender||'-'}\nTipo: ${m.quoted.mtype||'-'}`:'No hay mensaje respondido.')
   case 'ownusermention': return say('Mención del remitente: @'+(m.sender||'').split('@')[0])
   case 'ownuserlink': return say('https://wa.me/'+(m.sender||'').split('@')[0].replace(/\D/g,''))
   case 'ownusercheck': case 'ownuserclean': {const n=input.replace(/\D/g,'');return say(n.length>=8&&n.length<=15?'Número parece válido: '+n:'Número no válido. Usa el código de país, por ejemplo 62812xxxx.')}
   case 'ownusercountry': {const n=(m.sender||'').split('@')[0];return say(n.startsWith('62')?'Prefijo de Indonesia (+62)':n.startsWith('1')?'Prefijo +1':n.startsWith('44')?'Prefijo +44':'Prefijo no reconocido')}
   case 'ownuserprofile': return say(`Nombre: ${m.pushName||'-'}\nJID: ${m.sender||'-'}`)
   case 'ownusermessage': return say(`Longitud del mensaje: ${(m.body||m.text||'').length} caracteres`)
   case 'ownuserdate': return say(new Date(m.messageTimestamp?Number(m.messageTimestamp)*1000:Date.now()).toLocaleString('es-ES'))
   case 'ownuserchat': return say(m.chat||m.from||'-')
   case 'ownuserplatform': return say(ctx.platform||'whatsapp')
   case 'ownuserisgroup': return say(isGroup?'Sí, chat grupal':'No es un grupo')
   case 'ownuserisowner': return say(ctx.isOwner?'Sí, sesión owner':'No')
   case 'ownuserhash': return say(crypto.createHash('sha256').update(String(m.sender||'')).digest('hex').slice(0,24))
   case 'ownuserhelp': return say('Las utilidades de usuario solo muestran los metadatos del mensaje y del remitente disponibles en el evento actual.')
   case 'ownhelp200': return say('Categorías de menú owner adicionales: system, config, text, json, encode, math, time, group, user, maintenance. Usa #menuowner para ver la lista completa si está disponible.')
   case 'ownpluginstatus': return say('El cargador de plugins está disponible. Para recargar plugins usa el comando #reload existente.')
   case 'owncasehelp': return say('Gestiona los cases mediante los comandos de owner existentes: #listcase, #getcase, #addcase, #delcase. Respalda el archivo antes de editar.')
   case 'ownreloadhelp': return say('Usa #reload para recargar plugins/cases si ese comando está disponible en esta compilación.')
   case 'ownbackuphelp': case 'ownrestorehelp': return say('El respaldo/restauración del proyecto se realiza desde el panel o terminal. Guarda una copia ZIP antes de modificar archivos; no envíes archivos de sesión/token a otras personas.')
   case 'ownloghelp': return say('Revisa los registros mediante la consola del panel. No compartas tokens, contraseñas ni el contenido de archivos .env.')
   case 'ownsecurityhelp': return say('Lista de verificación: cambia la contraseña predeterminada, limita el acceso al panel, no subas session/.env, audita los plugins y guarda respaldos sin conexión.')
   case 'ownpermissionhelp': return say('Asegúrate de dar al bot solo los permisos de WhatsApp necesarios. Revisa los permisos de grupo antes de otorgar el rol de administrador.')
   case 'ownstorage': return say(`Memoria libre: ${(os.freemem()/1048576).toFixed(0)} MB\nMemoria total: ${(os.totalmem()/1048576).toFixed(0)} MB`)
   case 'ownfilecheck': return say(['settings.js','handler.js','case.js','lib/loader.js','database'].map(f=>`${f}: ${fs.existsSync(path.join(process.cwd(),f))?'existe':'no encontrado'}`).join('\n'))
   case 'owndbcheck': return say(`Carpeta database: ${fs.existsSync(path.join(process.cwd(),'database'))?'existe':'no encontrada'}`)
   case 'owntmpcheck': return say(`Carpeta tmp: ${fs.existsSync(path.join(process.cwd(),'tmp'))?'existe':'no encontrada'}`)
   case 'ownpluginlist': {const dir=path.join(process.cwd(),'plugins','owner');return say(fs.existsSync(dir)?fs.readdirSync(dir).filter(x=>x.endsWith('.js')).join('\n'):'Carpeta plugins/owner no encontrada')}
   case 'owncommandcount': return say('200 comandos owner adicionales registrados en este plugin.')
   case 'ownmenustatus': return say('El plugin usa category=owner, multi=true, owner=true, por lo que solo se muestra al owner.')
   case 'ownsupport': return say('Soporte de HAIMIYA MD\nIncluye la versión del bot, el comando usado y un fragmento del error censurado.')
   case 'ownreportformat': return say('*REPORTE DE ERROR*\nVersión del bot:\nComando:\nHora:\nMensaje de error:\nPasos antes del error:')
   case 'ownmaintenancemode': return say('*AVISO DE MANTENIMIENTO*\nEl bot está en mantenimiento. Algunas funciones pueden no estar disponibles temporalmente. Gracias por la comprensión.')
   default: return say(help)
  }
 } catch(e) { return say(`No se pudo ejecutar ${command}: ${e.message||e}`) }
}
export default {
 name: COMMANDS[0].name,
 command: COMMANDS.map(x=>x.name),
 multi: true,
 category: 'owner',
 owner: true,
 desc: '200 utilidades exclusivas para owner de HAIMIYA MD',
 descs: Object.fromEntries(COMMANDS.map(x=>[x.name,x.desc])),
 run: runCommand
}
