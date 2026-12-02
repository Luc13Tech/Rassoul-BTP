import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Génère la facture en PDF A4 (Times), avec le logo de l'entreprise,
 * tableau paginé automatiquement, totaux et montant en lettres.
 * Toutes les données viennent de la facture enregistrée par le serveur.
 */

const A4 = [595.28, 841.89];
const M = 42; // marge
const BROWN = rgb(0.29, 0.18, 0.1);
const INK = rgb(0.14, 0.11, 0.09);
const MUTED = rgb(0.42, 0.38, 0.35);
const LINE = rgb(0.86, 0.82, 0.77);
const ZEBRA = rgb(0.98, 0.96, 0.93);
const WHITE = rgb(1, 1, 1);

function hexToRgb(hex, fallback = rgb(0.91, 0.44, 0.1)) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

// Caractères acceptés par l'encodage WinAnsi des polices standard
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
function safe(text) {
  return String(text ?? '')
    .replace(/[   ]/g, ' ')
    .replace(/[‐‑−]/g, '-')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/¹/g, '1')
    .replace(/\t/g, '    ')
    .split('')
    .map((ch) => {
      const c = ch.charCodeAt(0);
      if (ch === '\n') return ch;
      if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || CP1252_EXTRA.includes(ch)) return ch;
      const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      return base && base.charCodeAt(0) < 0x7f ? base : '';
    })
    .join('');
}

const fmt = (n, lang) =>
  safe(new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR', { maximumFractionDigits: 2 }).format(Number(n) || 0)).replace(/ /g, ' ');

const fmtDate = (d, lang) =>
  d
    ? safe(new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)))
    : '';

/** Découpe un texte en lignes tenant dans la largeur donnée */
function wrap(text, font, size, width) {
  const out = [];
  for (const para of safe(text).split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) <= width) line = test;
      else {
        if (line) out.push(line);
        // mot plus long que la largeur : coupe forcée
        let rest = w;
        while (font.widthOfTextAtSize(rest, size) > width) {
          let i = rest.length;
          while (i > 1 && font.widthOfTextAtSize(rest.slice(0, i), size) > width) i--;
          out.push(rest.slice(0, i));
          rest = rest.slice(i);
        }
        line = rest;
      }
    }
    out.push(line);
  }
  return out;
}

async function loadLogo(pdf, url) {
  if (!url) return null;
  try {
    const abs = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    const res = await fetch(abs, { mode: 'cors' });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const type = res.headers.get('content-type') || '';
    const bytes = new Uint8Array(buf);
    const isPng = type.includes('png') || (bytes[0] === 0x89 && bytes[1] === 0x50);
    return isPng ? await pdf.embedPng(buf) : await pdf.embedJpg(buf);
  } catch {
    return null;
  }
}

export async function buildInvoicePdf(inv, labels, lang = 'fr') {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${labels.title} ${inv.number}`);
  pdf.setAuthor(safe(inv.company?.name || 'RASSOUL BTP Services'));
  pdf.setCreator('rassoul-btp-services.com');
  pdf.setCreationDate(new Date(inv.createdAt || Date.now()));

  const font = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const accent = hexToRgb(inv.company?.accentColor);
  const logo = await loadLogo(pdf, inv.company?.logoUrl);
  const cur = inv.currency || 'FCFA';
  const W = A4[0];
  const contentW = W - 2 * M;

  const pages = [];
  let page;
  let y;

  const text = (s, x, yy, { f = font, size = 10, color = INK, align = 'left', maxW } = {}) => {
    const str = safe(s);
    const w = f.widthOfTextAtSize(str, size);
    let xx = x;
    if (align === 'right') xx = x - w;
    if (align === 'center') xx = x - w / 2;
    page.drawText(str, { x: xx, y: yy, size, font: f, color, maxWidth: maxW });
    return w;
  };

  const newPage = (first) => {
    page = pdf.addPage(A4);
    pages.push(page);
    page.drawRectangle({ x: 0, y: A4[1] - 6, width: W, height: 6, color: accent });
    page.drawRectangle({ x: 0, y: A4[1] - 9, width: W, height: 3, color: BROWN });
    y = A4[1] - M - 6;
    if (!first) {
      text(`${inv.company?.name || ''} — ${labels.title} ${inv.number}`, M, y, { f: bold, size: 10, color: BROWN });
      y -= 22;
    }
  };

  /* ─── En-tête ─── */
  newPage(true);
  const top = y;
  let leftY = top;
  if (logo) {
    const scale = Math.min(150 / logo.width, 92 / logo.height);
    const lw = logo.width * scale;
    const lh = logo.height * scale;
    page.drawImage(logo, { x: M, y: top - lh, width: lw, height: lh });
    leftY = top - lh - 18;
  } else {
    text(inv.company?.name || '', M, top - 18, { f: bold, size: 18, color: BROWN });
    leftY = top - 32;
  }
  const companyLines = [
    [inv.company?.name, bold, 11, BROWN],
    [inv.company?.slogan, italic, 9, accent],
    [inv.company?.rc ? `RC : ${inv.company.rc}` : '', font, 9, MUTED],
    [inv.company?.ninea ? `NINEA : ${inv.company.ninea}` : '', font, 9, MUTED],
    [inv.company?.address, font, 9, MUTED],
    [inv.company?.phone ? `${labels.phone} : ${inv.company.phone}` : '', font, 9, MUTED],
    [inv.company?.email ? `${labels.email} : ${inv.company.email}` : '', font, 9, MUTED],
  ].filter(([s]) => s);
  for (const [s, f, size, color] of companyLines) {
    for (const l of wrap(s, f, size, 250)) {
      text(l, M, leftY, { f, size, color });
      leftY -= size + 3.5;
    }
  }

  // Bloc titre à droite
  const rx = W - M;
  text(labels.title.toUpperCase(), rx, top - 26, { f: bold, size: 26, color: BROWN, align: 'right' });
  page.drawRectangle({ x: rx - 120, y: top - 36, width: 120, height: 2, color: accent });
  let ry = top - 56;
  const meta = [
    [labels.number, inv.number],
    [labels.emission, fmtDate(inv.emissionDate, lang)],
    [labels.due, fmtDate(inv.dueDate, lang)],
  ].filter(([, v]) => v);
  for (const [k, v] of meta) {
    text(`${k} :`, rx - 105, ry, { f: font, size: 9.5, color: MUTED, align: 'right' });
    text(v, rx, ry, { f: bold, size: 10, align: 'right' });
    ry -= 15;
  }

  // Client
  const boxTop = Math.min(ry - 10, top - 120);
  const clientLines = [
    ...wrap(inv.client?.name || '', bold, 11, 215).map((l) => [l, bold, 11]),
    ...wrap(inv.client?.address || '', font, 9.5, 215).map((l) => [l, font, 9.5]),
    ...(inv.client?.contact ? wrap(inv.client.contact, font, 9.5, 215).map((l) => [l, font, 9.5]) : []),
    ...(inv.client?.ninea ? [[`NINEA : ${inv.client.ninea}`, font, 9.5]] : []),
  ];
  const boxH = 26 + clientLines.length * 13.5;
  const bx = W - M - 240;
  page.drawRectangle({ x: bx, y: boxTop - boxH, width: 240, height: boxH, color: ZEBRA, borderColor: LINE, borderWidth: 0.8 });
  page.drawRectangle({ x: bx, y: boxTop - boxH, width: 3, height: boxH, color: accent });
  text(labels.billedTo.toUpperCase(), bx + 14, boxTop - 16, { f: bold, size: 8.5, color: accent });
  let cy = boxTop - 31;
  for (const [l, f, size] of clientLines) {
    text(l, bx + 14, cy, { f, size });
    cy -= 13.5;
  }

  y = Math.min(leftY, boxTop - boxH) - 22;

  if (inv.object) {
    text(`${labels.object} :`, M, y, { f: bold, size: 10.5, color: BROWN });
    const ow = bold.widthOfTextAtSize(safe(`${labels.object} : `), 10.5);
    const lines = wrap(inv.object, font, 10.5, contentW - ow);
    lines.forEach((l, i) => {
      text(l, M + ow, y, { size: 10.5 });
      if (i < lines.length - 1) y -= 14;
    });
    y -= 22;
  }

  /* ─── Tableau ─── */
  const cols = [
    { key: 'description', label: labels.description, w: contentW * 0.5, align: 'left' },
    { key: 'quantity', label: labels.quantity, w: contentW * 0.12, align: 'right' },
    { key: 'unitPrice', label: labels.unitPrice, w: contentW * 0.19, align: 'right' },
    { key: 'total', label: labels.total, w: contentW * 0.19, align: 'right' },
  ];
  const drawHeader = () => {
    page.drawRectangle({ x: M, y: y - 22, width: contentW, height: 22, color: BROWN });
    let x = M;
    for (const c of cols) {
      const tx = c.align === 'right' ? x + c.w - 8 : x + 8;
      text(c.label, tx, y - 15, { f: bold, size: 9, color: WHITE, align: c.align });
      x += c.w;
    }
    y -= 22;
  };
  drawHeader();

  const FOOT_SPACE = 70;
  inv.lines.forEach((line, idx) => {
    const descLines = wrap(line.description, font, 9.5, cols[0].w - 16);
    const h = Math.max(20, descLines.length * 12.5 + 8);
    if (y - h < M + FOOT_SPACE) {
      newPage(false);
      drawHeader();
    }
    if (idx % 2 === 1) page.drawRectangle({ x: M, y: y - h, width: contentW, height: h, color: ZEBRA });
    let x = M;
    descLines.forEach((l, i) => text(l, x + 8, y - 13.5 - i * 12.5, { size: 9.5 }));
    x += cols[0].w;
    const vals = [fmt(line.quantity, lang), fmt(line.unitPrice, lang), fmt(line.total, lang)];
    vals.forEach((v, i) => {
      const c = cols[i + 1];
      text(v, x + c.w - 8, y - 13.5, { size: 9.5, align: 'right', f: i === 2 ? bold : font });
      x += c.w;
    });
    y -= h;
    page.drawLine({ start: { x: M, y }, end: { x: M + contentW, y }, thickness: 0.5, color: LINE });
  });

  /* ─── Totaux ─── */
  const totalsH = 3 * 20 + 6;
  if (y - totalsH - 120 < M + 30) {
    newPage(false);
  }
  y -= 14;
  const tw = 230;
  const tx = W - M - tw;
  const rows = [
    [labels.subtotal, `${fmt(inv.subtotal, lang)} ${cur}`, false],
    [`${labels.tva} (${fmt(inv.tvaRate, lang)} %)`, `${fmt(inv.tva, lang)} ${cur}`, false],
    [labels.totalTtc, `${fmt(inv.total, lang)} ${cur}`, true],
  ];
  rows.forEach(([k, v, strong]) => {
    if (strong) {
      page.drawRectangle({ x: tx, y: y - 24, width: tw, height: 26, color: BROWN });
      text(k, tx + 10, y - 16, { f: bold, size: 11, color: WHITE });
      text(v, tx + tw - 10, y - 16, { f: bold, size: 12, color: WHITE, align: 'right' });
      y -= 30;
    } else {
      text(k, tx + 10, y - 12, { size: 10, color: MUTED });
      text(v, tx + tw - 10, y - 12, { f: bold, size: 10, align: 'right' });
      page.drawLine({ start: { x: tx, y: y - 18 }, end: { x: tx + tw, y: y - 18 }, thickness: 0.5, color: LINE });
      y -= 20;
    }
  });

  // Montant en lettres
  y -= 10;
  const words = `${labels.inWords} : ${inv.totalInWords || ''}.`;
  for (const l of wrap(words, italic, 10, contentW)) {
    text(l, M, y, { f: italic, size: 10 });
    y -= 13.5;
  }

  /* ─── Conditions ─── */
  y -= 10;
  const blocks = [];
  if (inv.company?.paymentTerms) blocks.push([labels.terms, inv.company.paymentTerms]);
  const methods = [];
  if (inv.company?.bankDetails) methods.push(`• ${labels.bank} : ${inv.company.bankDetails}`);
  if (inv.company?.mobileMoney) methods.push(`• ${labels.mobileMoney} : ${inv.company.mobileMoney}`);
  if (methods.length) blocks.push([labels.paymentMethods, methods.join('\n')]);
  for (const [title, body] of blocks) {
    const lines = wrap(body, font, 9.5, contentW - 20);
    if (y - (lines.length * 12.5 + 20) < M + 40) newPage(false);
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: M, y: y - lines.length * 12.5 - 10 }, thickness: 2, color: accent });
    text(title, M + 10, y - 6, { f: bold, size: 10, color: BROWN });
    y -= 20;
    lines.forEach((l) => {
      text(l, M + 10, y, { size: 9.5, color: INK });
      y -= 12.5;
    });
    y -= 10;
  }

  if (inv.company?.thanks) {
    if (y < M + 50) newPage(false);
    y -= 6;
    text(inv.company.thanks, W / 2, y, { f: bold, size: 11, color: BROWN, align: 'center' });
    y -= 14;
    if (inv.company?.slogan) text(inv.company.slogan, W / 2, y, { f: italic, size: 9.5, color: accent, align: 'center' });
  }

  /* ─── Pied de page ─── */
  pages.forEach((p, i) => {
    page = p;
    page.drawLine({ start: { x: M, y: M - 4 }, end: { x: W - M, y: M - 4 }, thickness: 0.5, color: LINE });
    const legal = inv.company?.legalMentions ? `${inv.company.legalMentions} · ` : '';
    text(`${legal}${inv.company?.name || ''}${inv.company?.ninea ? ` · NINEA ${inv.company.ninea}` : ''}`, M, M - 17, { size: 7.5, color: MUTED, maxW: contentW - 120 });
    text(`${inv.number} · ${labels.page} ${i + 1}/${pages.length}`, W - M, M - 17, { size: 7.5, color: MUTED, align: 'right' });
  });

  return pdf.save();
}

export function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
