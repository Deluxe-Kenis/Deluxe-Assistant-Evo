import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

let createCanvas, loadImage, GlobalFonts;
try {
    const napi = require('@napi-rs/canvas');
    createCanvas = napi.createCanvas;
    loadImage = napi.loadImage;
    GlobalFonts = napi.GlobalFonts;
} catch (_) {
    const c = require('canvas');
    createCanvas = c.createCanvas;
    loadImage = c.loadImage;
    GlobalFonts = c.GlobalFonts;
}

if (GlobalFonts) {
    const fontFiles = [
        { file: 'assets/fonts/Poppins-Bold.ttf', name: 'PoppinsBold' },
        { file: 'assets/fonts/Poppins-Medium.ttf', name: 'PoppinsMed' },
        { file: 'assets/fonts/Poppins-Regular.ttf', name: 'PoppinsReg' },
        { file: 'assets/fonts/Inter-Bold.ttf', name: 'InterBold' },
        { file: 'assets/fonts/Inter-Medium.ttf', name: 'InterMed' }
    ];
    for (const f of fontFiles) {
        const fullPath = path.resolve(__dirname, '..', f.file);
        if (fs.existsSync(fullPath)) {
            try { GlobalFonts.registerFromPath(fullPath, f.name); } catch (_) {}
        }
    }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
    ctx.lineTo(x + radius, y + h);
    ctx.arcTo(x, y + h, x, y + h - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
}

function drawNeoCard(ctx, x, y, w, h, r, fillColor, borderColor = '#111827', borderWidth = 4, shadowOffset = 7, shadowColor = '#111827') {
    if (shadowOffset > 0) {
        ctx.fillStyle = shadowColor;
        drawRoundedRect(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
        ctx.fill();
    }
    ctx.fillStyle = fillColor;
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fill();
    if (borderWidth > 0) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = borderWidth;
        drawRoundedRect(ctx, x, y, w, h, r);
        ctx.stroke();
    }
}

async function drawUserAvatar(ctx, ppUrl, x, y, size, r, isVerified = false) {
    drawNeoCard(ctx, x, y, size, size, r, '#ffffff', '#111827', 3.5, 5, '#111827');

    let img = null;
    if (ppUrl && typeof ppUrl === 'string') {
        try {
            img = await loadImage(ppUrl);
        } catch (_) {
            img = null;
        }
    }

    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, r);
    ctx.clip();

    if (img) {
        ctx.drawImage(img, x, y, size, size);
    } else {
        const grad = ctx.createLinearGradient(x, y, x + size, y + size);
        grad.addColorStop(0, '#6366f1');
        grad.addColorStop(1, '#8b5cf6');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, size, size);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size * 0.38, size * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size * 0.95, size * 0.42, Math.PI, 0, false);
        ctx.fill();
    }
    ctx.restore();

    if (isVerified) {
        const badgeSize = 34;
        const bx = x + size - badgeSize / 2 - 4;
        const by = y + size - badgeSize / 2 - 4;

        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(bx + badgeSize / 2 + 2, by + badgeSize / 2 + 2, badgeSize / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(bx + badgeSize / 2, by + badgeSize / 2, badgeSize / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + badgeSize * 0.28, by + badgeSize * 0.52);
        ctx.lineTo(bx + badgeSize * 0.44, by + badgeSize * 0.68);
        ctx.lineTo(bx + badgeSize * 0.72, by + badgeSize * 0.36);
        ctx.stroke();
    }
}

async function generateAccessDeniedCanvas(userData = {}) {
    const width = 1200;
    const height = 630;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    const cleanName = (userData.nama || 'User').replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '').trim() || 'User';
    const cleanPhone = (userData.nomor || '').replace(/[^0-9]/g, '');

    let tglWib = userData.tanggal;
    let jamWib = userData.waktu;
    try {
        const moment = require('moment-timezone');
        const nowWib = moment().tz('Asia/Jakarta');
        if (!tglWib || !tglWib.includes(nowWib.format('YYYY'))) {
            tglWib = nowWib.locale('id').format('dddd, DD MMMM YYYY');
        }
        if (!jamWib || jamWib.includes('NaN')) {
            jamWib = `${nowWib.format('HH:mm:ss')} WIB`;
        }
    } catch (_) {
        const d = new Date();
        if (!tglWib) tglWib = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        if (!jamWib) jamWib = `${d.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB`;
    }
    if (!jamWib.includes('WIB')) jamWib = `${jamWib} WIB`;

    ctx.fillStyle = '#f8f4eb';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(17, 24, 39, 0.08)';
    for (let gx = 20; gx < width; gx += 28) {
        for (let gy = 20; gy < height; gy += 28) {
            ctx.beginPath();
            ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawNeoCard(ctx, 40, 35, 1120, 560, 26, '#ffffff', '#111827', 4, 8, '#111827');

    drawNeoCard(ctx, 68, 60, 1064, 76, 18, '#ef4444', '#111827', 3.5, 5, '#111827');

    drawNeoCard(ctx, 90, 77, 140, 42, 12, '#fef08a', '#111827', 2.5, 0);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 18px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ERROR 403', 160, 98);

    const timeBadgeW = 165;
    const timeBadgeX = 68 + 1064 - timeBadgeW - 20;
    drawNeoCard(ctx, timeBadgeX, 77, timeBadgeW, 42, 12, '#fee2e2', '#111827', 2.5, 0);
    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 16px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(jamWib, timeBadgeX + timeBadgeW / 2, 98);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('AKSES DITOLAK • REGISTRASI DIPERLUKAN', 250, 98);

    const avatarX = 72;
    const avatarY = 162;
    const avatarSize = 130;
    await drawUserAvatar(ctx, userData.ppUrl, avatarX, avatarY, avatarSize, 20, false);

    const textX = avatarX + avatarSize + 26;
    ctx.textAlign = 'left';

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 30px PoppinsBold, Arial, sans-serif';
    ctx.fillText('KAMU BELUM TERDAFTAR DI SISTEM', textX, 194);

    ctx.fillStyle = '#4b5563';
    ctx.font = '500 18px PoppinsMed, Arial, sans-serif';
    ctx.fillText('Silakan lakukan pendaftaran terlebih dahulu untuk mengakses seluruh fitur bot.', textX, 224);

    const pillW = Math.min(480, ctx.measureText(`PENGGUNA: @${cleanPhone || cleanName} • STATUS: BELUM TERDAFTAR`).width + 36);
    drawNeoCard(ctx, textX, 246, pillW, 34, 10, '#fef2f2', '#111827', 2, 2, '#111827');
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    ctx.fillText(`PENGGUNA: @${cleanPhone || cleanName} • STATUS: BELUM TERDAFTAR`, textX + 14, 263);

    const datePillX = textX + pillW + 14;
    const datePillText = `${tglWib} • ${jamWib}`;
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    const datePillW = Math.min(380, ctx.measureText(datePillText).width + 30);
    drawNeoCard(ctx, datePillX, 246, datePillW, 34, 10, '#fffbeb', '#111827', 2, 2, '#111827');
    ctx.fillStyle = '#92400e';
    ctx.fillText(datePillText, datePillX + 14, 263);

    const cardY = 312;
    const cardH = 175;
    const cardW = 518;

    const p1X = 68;
    drawNeoCard(ctx, p1X, cardY, cardW, cardH, 18, '#eef2ff', '#111827', 3.5, 5, '#111827');
    drawNeoCard(ctx, p1X + 20, cardY + 18, 160, 34, 10, '#6366f1', '#111827', 2, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARA 1 • MANUAL', p1X + 100, cardY + 35);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 18px PoppinsBold, Arial, sans-serif';
    ctx.fillText('Ketik di chat dengan format:', p1X + 22, cardY + 80);

    drawNeoCard(ctx, p1X + 22, cardY + 98, 280, 48, 12, '#ffffff', '#111827', 2.5, 3, '#111827');
    ctx.fillStyle = '#4338ca';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('.daftar Budi, 18', p1X + 42, cardY + 128);

    ctx.fillStyle = '#6b7280';
    ctx.font = '500 14px PoppinsMed, Arial, sans-serif';
    ctx.fillText('Contoh: .daftar Nama, Umur', p1X + 22, cardY + 162);

    const p2X = 614;
    drawNeoCard(ctx, p2X, cardY, cardW, cardH, 18, '#ecfdf5', '#111827', 3.5, 5, '#111827');
    drawNeoCard(ctx, p2X + 20, cardY + 18, 160, 34, 10, '#10b981', '#111827', 2, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARA 2 • INSTAN', p2X + 100, cardY + 35);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#064e3b';
    ctx.font = 'bold 18px PoppinsBold, Arial, sans-serif';
    ctx.fillText('Klik tombol di bawah pesan:', p2X + 22, cardY + 80);

    drawNeoCard(ctx, p2X + 22, cardY + 98, 280, 48, 12, '#10b981', '#111827', 2.5, 3, '#111827');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px PoppinsBold, Arial, sans-serif';
    ctx.fillText('⚡ Daftar Cepat', p2X + 50, cardY + 128);

    ctx.fillStyle = '#047857';
    ctx.font = '500 14px PoppinsMed, Arial, sans-serif';
    ctx.fillText('Otomatis daftar 1-klik menggunakan nama WhatsApp', p2X + 22, cardY + 162);

    const footerY = 512;
    drawNeoCard(ctx, 68, footerY, 1064, 52, 14, '#fffbeb', '#111827', 3, 3, '#111827');
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 16px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tombol pendaftaran interaktif tersedia tepat di bawah pesan ini', width / 2, footerY + 26);

    return canvas.toBuffer ? canvas.toBuffer('image/png') : canvas.encodeSync('png');
}

async function generateRegSuccessCanvas(userData = {}) {
    const width = 1200;
    const height = 630;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    const cleanName = (userData.nama || 'User').replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '').trim() || 'User';
    const rawPhoneStr = String(userData.nomor || '').trim();
    const cleanPhone = rawPhoneStr.replace(/[^0-9]/g, '');
    const isMaskedInput = /[*•]/.test(rawPhoneStr);
    const displayPhone = isMaskedInput
        ? rawPhoneStr
        : (userData.maskPhone && cleanPhone.length >= 7)
            ? `${cleanPhone.slice(0, 4)}****${cleanPhone.slice(-3)}`
            : cleanPhone;
    const umur = userData.umur ? `${userData.umur} Tahun` : '18 Tahun';
    const status = userData.status || 'FREE USER';
    const userKe = userData.userKe || 1;

    let tglWib = userData.tanggal;
    let jamWib = userData.waktu;
    try {
        const moment = require('moment-timezone');
        const nowWib = moment().tz('Asia/Jakarta');
        if (!tglWib || !tglWib.includes(nowWib.format('YYYY'))) {
            tglWib = nowWib.locale('id').format('dddd, DD MMMM YYYY');
        }
        if (!jamWib || jamWib.includes('NaN')) {
            jamWib = `${nowWib.format('HH:mm:ss')} WIB`;
        }
    } catch (_) {
        const d = new Date();
        if (!tglWib) tglWib = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        if (!jamWib) jamWib = `${d.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB`;
    }
    if (!jamWib.includes('WIB')) jamWib = `${jamWib} WIB`;

    ctx.fillStyle = '#f8f4eb';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(17, 24, 39, 0.08)';
    for (let gx = 20; gx < width; gx += 28) {
        for (let gy = 20; gy < height; gy += 28) {
            ctx.beginPath();
            ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawNeoCard(ctx, 40, 35, 1120, 560, 26, '#ffffff', '#111827', 4, 8, '#111827');

    drawNeoCard(ctx, 68, 60, 1064, 76, 18, '#10b981', '#111827', 3.5, 5, '#111827');

    drawNeoCard(ctx, 90, 77, 145, 42, 12, '#dcfce7', '#111827', 2.5, 0);
    ctx.fillStyle = '#064e3b';
    ctx.font = 'bold 18px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VERIFIED 200', 162, 98);

    const memBadgeW = 160;
    const memBadgeX = 68 + 1064 - memBadgeW - 20;
    drawNeoCard(ctx, memBadgeX, 77, memBadgeW, 42, 12, '#fef08a', '#111827', 2.5, 0);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 16px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`MEMBER #${userKe}`, memBadgeX + memBadgeW / 2, 98);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('REGISTRASI BERHASIL • AKUN DIAKTIFKAN', 252, 98);

    const avatarX = 72;
    const avatarY = 162;
    const avatarSize = 130;
    await drawUserAvatar(ctx, userData.ppUrl, avatarX, avatarY, avatarSize, 20, true);

    const textX = avatarX + avatarSize + 26;
    ctx.textAlign = 'left';

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 30px PoppinsBold, Arial, sans-serif';
    ctx.fillText('SELAMAT DATANG DI SISTEM!', textX, 194);

    ctx.fillStyle = '#374151';
    ctx.font = '500 18px PoppinsMed, Arial, sans-serif';
    ctx.fillText(`Halo ${cleanName.slice(0, 26)}, akun kamu kini telah resmi terverifikasi dan aktif.`, textX, 224);

    const idAccLabel = `ID AKUN: ${(userData.maskPhone ? cleanName : (displayPhone ? '@' + displayPhone : cleanName))} • STATUS: TERVERIFIKASI`;
    const idPillW = Math.min(480, ctx.measureText(idAccLabel).width + 36);
    drawNeoCard(ctx, textX, 246, idPillW, 34, 10, '#ecfdf5', '#111827', 2, 2, '#111827');
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    ctx.fillText(idAccLabel, textX + 14, 263);

    const datePillX = textX + idPillW + 14;
    const datePillText = `${tglWib} • ${jamWib}`;
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    const datePillW = Math.min(380, ctx.measureText(datePillText).width + 30);
    drawNeoCard(ctx, datePillX, 246, datePillW, 34, 10, '#f0fdf4', '#111827', 2, 2, '#111827');
    ctx.fillStyle = '#166534';
    ctx.fillText(datePillText, datePillX + 14, 263);

    const cardY = 312;
    const cardH = 178;
    const cardW = 518;

    const c1X = 68;
    drawNeoCard(ctx, c1X, cardY, cardW, cardH, 18, '#f0f9ff', '#111827', 3.5, 5, '#111827');
    drawNeoCard(ctx, c1X + 20, cardY + 14, 160, 30, 10, '#0284c7', '#111827', 2, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DATA IDENTITAS', c1X + 100, cardY + 29);

    ctx.textAlign = 'left';
    const rows1 = [
        { label: 'Nama Lengkap', val: cleanName.slice(0, 24) },
        { label: 'Umur Pengguna', val: umur },
        { label: 'Nomor WhatsApp', val: displayPhone ? `+${displayPhone}` : '-' },
        { label: 'Urutan Pendaftar', val: `Member #${userKe}` }
    ];
    let r1Y = cardY + 68;
    for (const r of rows1) {
        ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(r.label, c1X + 22, r1Y);
        ctx.fillText(':', c1X + 155, r1Y);

        ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(r.val, c1X + 170, r1Y);
        r1Y += 27;
    }

    const c2X = 614;
    drawNeoCard(ctx, c2X, cardY, cardW, cardH, 18, '#f5f3ff', '#111827', 3.5, 5, '#111827');
    drawNeoCard(ctx, c2X + 20, cardY + 14, 170, 30, 10, '#8b5cf6', '#111827', 2, 0);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STATUS & AKSES', c2X + 105, cardY + 29);

    ctx.textAlign = 'left';
    const rows2 = [
        { label: 'Tipe Keanggotaan', val: status, color: status === 'OWNER' ? '#dc2626' : status === 'PREMIUM' ? '#d97706' : '#059669' },
        { label: 'Tanggal Registrasi', val: tglWib, color: '#0f172a' },
        { label: 'Waktu Aktif (WIB)', val: jamWib, color: '#0284c7' },
        { label: 'Hak Akses Bot', val: 'Akses Penuh Terbuka', color: '#059669' }
    ];
    let r2Y = cardY + 68;
    for (const r of rows2) {
        ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(r.label, c2X + 22, r2Y);
        ctx.fillText(':', c2X + 175, r2Y);

        ctx.font = 'bold 14px PoppinsBold, Arial, sans-serif';
        ctx.fillStyle = r.color || '#0f172a';
        ctx.fillText(r.val, c2X + 190, r2Y);
        r2Y += 27;
    }

    const footerY = 512;
    drawNeoCard(ctx, 68, footerY, 1064, 52, 14, '#ecfdf5', '#111827', 3, 3, '#111827');
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 16px PoppinsBold, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ketik .menu di obrolan untuk mulai menjelajahi seluruh fitur bot', width / 2, footerY + 26);

    return canvas.toBuffer ? canvas.toBuffer('image/png') : canvas.encodeSync('png');
}

const _exports = {
    generateAccessDeniedCanvas,
    generateRegSuccessCanvas
};

export default _exports
export { _exports as 'module.exports' }
