// Build the pitch deck (16:9 PPTX) and an HTML preview of every slide for visual checks.
//
// pptxgenjs is NOT a project dependency. Install it in a scratch folder and point PPTX_DEPS at it:
//   mkdir -p /tmp/deck-deps && (cd /tmp/deck-deps && npm init -y && npm i pptxgenjs)
//   PPTX_DEPS=/tmp/deck-deps node docs/pitch/build/build-deck.mjs
// Screenshots used on the slides come from capture-screens.mjs (docs/pitch/build/shots/).
// Output: public/pitch/ramgarh-csr-connect-pitch.pptx, a copy in docs/pitch/, and
//         $PREVIEW_DIR/deck-preview.html (one 1280x720 box per slide, same coordinates as the PPTX).

import {createRequire} from 'node:module';
import {copyFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const depsDir = process.env.PPTX_DEPS ?? '/tmp/deck-deps';
const require = createRequire(path.join(depsDir, 'package.json'));
const PptxGenJS = require('pptxgenjs');

const OUT = path.join(root, 'public/pitch/ramgarh-csr-connect-pitch.pptx');
const OUT_DOCS = path.join(root, 'docs/pitch/ramgarh-csr-connect-pitch.pptx');
const PREVIEW_DIR = process.env.PREVIEW_DIR ?? path.join(os.tmpdir(), 'ramgarh-deck-preview');
const SHOT = (n) => path.join(here, 'shots', `${n}.png`);
const SHOT_RATIO = 900 / 1440; // screenshots are 1440x900 CSS px

/* ───────────── Design tokens (from src/themes/ramgarh) ───────────── */
const C = {
  acc: '0E5E4F',
  dark: '0A3D34',
  ink: '1C2321',
  muted: '56605C',
  soft: 'E5F2EE',
  line: 'D3DDD9',
  amber: 'F0B44C',
  amberSoft: 'FBF1DF',
  amberInk: '7A4F12',
  white: 'FFFFFF',
  bg: 'FFFFFF',
};
const FONT = 'Arial';
const W = 13.333;
const H = 7.5;
const M = 0.6; // outer margin

/* ───────────── Tiny scene model: each element renders to PPTX and to HTML ───────────── */
const slides = [];
function slide({dark = false, title, notes, section, kicker} = {}) {
  const s = {dark, els: [], notes, section, title};
  slides.push(s);
  if (title) {
    if (kicker) s.els.push(text({x: M, y: 0.42, w: W - 2 * M, h: 0.34, size: 14, bold: true, color: dark ? C.amber : C.acc, paras: [kicker.toUpperCase()], charSpacing: 1}));
    s.els.push(text({x: M, y: 0.74, w: W - 2 * M, h: 0.8, size: 34, bold: true, color: dark ? C.white : C.ink, paras: [title]}));
  }
  return s;
}
const rect = (o) => ({kind: 'rect', radius: 0, ...o});
const img = (o) => ({kind: 'img', ...o});
/** paras: array of strings or {runs:[{t,b,color}], bullet, align, spaceAfter, size} */
const text = (o) => ({kind: 'text', valign: 'top', align: 'left', size: 16, color: C.ink, bold: false, spaceAfter: 0, ...o});

function normParas(t) {
  return t.paras.map((p) => {
    const para = typeof p === 'string' ? {runs: [{t: p}]} : p;
    if (para.text !== undefined) para.runs = [{t: para.text}];
    return {align: t.align, spaceAfter: t.spaceAfter, size: t.size, bullet: false, ...para};
  });
}

/* PPTX rendering */
function toPptx(pres) {
  const shapes = pres.shapes ?? pres.ShapeType;
  pres.defineSlideMaster({
    title: 'Content',
    background: {color: C.bg},
    objects: [
      {text: {text: 'Ramgarh CSR Connect · Illustrative demo — not an official district system', options: {x: M, y: H - 0.42, w: 9, h: 0.28, fontFace: FONT, fontSize: 10, color: C.muted, margin: 0}}},
    ],
    slideNumber: {x: W - M - 0.6, y: H - 0.42, w: 0.6, h: 0.28, fontFace: FONT, fontSize: 10, color: C.muted, align: 'right'},
  });
  pres.defineSlideMaster({title: 'Dark', background: {color: C.dark}, objects: []});

  let currentSection = null;
  slides.forEach((s, idx) => {
    if (s.section && s.section !== currentSection) {
      pres.addSection({title: s.section});
      currentSection = s.section;
    }
    const sl = pres.addSlide({masterName: s.dark ? 'Dark' : 'Content', sectionTitle: currentSection ?? undefined});
    for (const [i, e] of s.els.entries()) {
      const name = `${e.kind}-${idx + 1}-${i + 1}`;
      if (e.kind === 'rect') {
        sl.addShape(e.radius ? shapes.ROUNDED_RECTANGLE : shapes.RECTANGLE, {
          x: e.x, y: e.y, w: e.w, h: e.h,
          fill: e.fill ? {color: e.fill} : {type: 'none'},
          line: e.line ? {color: e.line, width: e.lineWidth ?? 1} : {type: 'none'},
          ...(e.radius ? {rectRadius: e.radius} : {}),
          objectName: name,
        });
      } else if (e.kind === 'ellipse') {
        sl.addShape(shapes.OVAL, {x: e.x, y: e.y, w: e.w, h: e.h, fill: {color: e.fill}, line: {type: 'none'}, objectName: name});
      } else if (e.kind === 'img') {
        sl.addImage({path: e.path, x: e.x, y: e.y, w: e.w, h: e.h, altText: e.alt, objectName: name});
        if (e.border) sl.addShape(shapes.RECTANGLE, {x: e.x, y: e.y, w: e.w, h: e.h, fill: {type: 'none'}, line: {color: e.border, width: 1}, objectName: name + '-frame'});
      } else if (e.kind === 'text') {
        const paras = normParas(e);
        const runs = [];
        paras.forEach((p, pi) => {
          p.runs.forEach((r, ri) => {
            const last = ri === p.runs.length - 1;
            runs.push({
              text: r.t,
              options: {
                bold: r.b ?? e.bold,
                color: r.color ?? e.color,
                fontSize: r.size ?? p.size,
                align: p.align,
                paraSpaceAfter: p.spaceAfter,
                ...(p.bullet ? {bullet: p.bullet === 'num' ? {type: 'number'} : {indent: 18}} : {}),
                ...(last && pi < paras.length - 1 ? {breakLine: true} : {}),
              },
            });
          });
        });
        sl.addText(runs, {
          x: e.x, y: e.y, w: e.w, h: e.h, margin: 0, valign: e.valign, fontFace: FONT, isTextBox: true, fit: 'none',
          ...(e.charSpacing ? {charSpacing: e.charSpacing} : {}),
          objectName: name,
        });
      } else if (e.kind === 'table') {
        const rows = e.rows.map((row, ri) =>
          row.map((cell) => ({
            text: cell,
            options: {
              bold: ri === 0 || (e.boldFirstCol && cell === row[0]),
              color: ri === 0 ? C.white : C.ink,
              fill: {color: ri === 0 ? C.acc : ri % 2 ? C.white : C.soft},
              fontSize: e.size,
              fontFace: FONT,
              valign: 'middle',
              margin: [0.04, 0.1, 0.04, 0.1],
            },
          })),
        );
        sl.addTable(rows, {x: e.x, y: e.y, w: e.w, colW: e.colW, rowH: e.rowH, border: {type: 'solid', color: C.line, pt: 0.75}, objectName: name});
      }
    }
    if (s.notes) sl.addNotes(s.notes);
  });
}

/* HTML preview rendering (96 px per inch, Arial ≈ Nimbus Sans metrics) */
const px = (v) => `${(v * 96).toFixed(2)}px`;
const pt = (v) => `${((v * 96) / 72).toFixed(2)}px`;
function toHtml() {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const out = slides.map((s, idx) => {
    const els = s.els
      .map((e) => {
        const box = `left:${px(e.x)};top:${px(e.y)};width:${px(e.w)};height:${px(e.h)};`;
        if (e.kind === 'rect')
          return `<div style="${box}background:${e.fill ? '#' + e.fill : 'transparent'};border-radius:${px(e.radius)};${e.line ? `box-shadow:inset 0 0 0 ${(e.lineWidth ?? 1) * 1.33}px #${e.line};` : ''}"></div>`;
        if (e.kind === 'ellipse') return `<div style="${box}background:#${e.fill};border-radius:50%"></div>`;
        if (e.kind === 'img')
          return `<img src="${pathToFileURL(e.path).href}" style="${box}object-fit:fill;${e.border ? `outline:1.33px solid #${e.border};outline-offset:-1.33px;` : ''}">`;
        if (e.kind === 'text') {
          const ps = normParas(e)
            .map((p, i) => {
              const runs = p.runs.map((r) => `<span style="font-weight:${(r.b ?? e.bold) ? 700 : 400};color:#${r.color ?? e.color};font-size:${pt(r.size ?? p.size)}">${esc(r.t)}</span>`).join('');
              const bullet = p.bullet ? (p.bullet === 'num' ? `<span class="b">${i + 1}.</span>` : '<span class="b">•</span>') : '';
              return `<p style="text-align:${p.align};margin:0 0 ${pt(p.spaceAfter)};font-size:${pt(p.size)};${p.bullet ? 'padding-left:' + pt(18) + ';position:relative' : ''}">${bullet}${runs}</p>`;
            })
            .join('');
          const jc = {top: 'flex-start', middle: 'center', bottom: 'flex-end'}[e.valign];
          return `<div class="t" style="${box}justify-content:${jc};${e.charSpacing ? 'letter-spacing:' + e.charSpacing + 'pt;' : ''}">${ps}</div>`;
        }
        if (e.kind === 'table') {
          const cols = e.colW.map((c) => `<col style="width:${px(c)}">`).join('');
          const rows = e.rows
            .map((row, ri) => `<tr style="height:${px(e.rowH)}">${row.map((c) => `<td style="background:#${ri === 0 ? C.acc : ri % 2 ? C.white : C.soft};color:#${ri === 0 ? C.white : C.ink};font-weight:${ri === 0 || (e.boldFirstCol && c === row[0]) ? 700 : 400};font-size:${pt(e.size)}">${esc(c)}</td>`).join('')}</tr>`)
            .join('');
          return `<table style="left:${px(e.x)};top:${px(e.y)};width:${px(e.w)}"><colgroup>${cols}</colgroup>${rows}</table>`;
        }
        return '';
      })
      .join('\n');
    const footer = s.dark
      ? ''
      : `<div class="t" style="left:${px(M)};top:${px(H - 0.42)};width:${px(9)};height:${px(0.28)};font-size:${pt(10)};color:#${C.muted}"><p>Ramgarh CSR Connect · Illustrative demo — not an official district system</p></div><div class="t" style="left:${px(W - M - 0.6)};top:${px(H - 0.42)};width:${px(0.6)};height:${px(0.28)};font-size:${pt(10)};color:#${C.muted};text-align:right"><p style="text-align:right">${idx + 1}</p></div>`;
    return `<section class="slide" id="s${idx + 1}" style="background:#${s.dark ? C.dark : C.bg}">${els}${footer}</section>`;
  });
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#888;font-family:Arial,'Nimbus Sans','DejaVu Sans',sans-serif}
  .slide{position:relative;width:${px(W)};height:${px(H)};overflow:hidden;margin:0 0 20px}
  .slide>*{position:absolute;box-sizing:border-box}
  .t{display:flex;flex-direction:column;overflow:visible;line-height:1.17}
  .t p{margin:0}
  .b{position:absolute;left:0}
  table{border-collapse:collapse;table-layout:fixed}
  td{border:1px solid #${C.line};padding:${px(0.04)} ${px(0.1)};vertical-align:middle;line-height:1.17}
  </style></head><body>${out.join('\n')}</body></html>`;
}

/* ───────────── Helpers for common pieces ───────────── */
function card(s, {x, y, w, h, fill = C.soft, line}) {
  s.els.push(rect({x, y, w, h, fill, radius: 0.14, line}));
}
function badgeNum(s, {x, y, n, d = 0.5, fill = C.acc, color = C.white, size = 16}) {
  s.els.push({kind: 'ellipse', x, y, w: d, h: d, fill});
  s.els.push(text({x, y, w: d, h: d, align: 'center', valign: 'middle', size, bold: true, color, paras: [String(n)]}));
}
function shot(s, name, {x, y, w, alt, crop}) {
  const h = w * SHOT_RATIO;
  s.els.push(img({path: SHOT(name), x, y, w, h, alt, border: C.line}));
  return h;
}

/* ───────────── Slides ───────────── */

// 1. Title
{
  const s = slide({dark: true, section: 'Opening', notes: 'Namaste Sir. I am Shaswat Raj. I have built a working portal called Ramgarh CSR Connect. It puts every CSR project in the district in one place, so the district can plan, fund, track and show them. Everything you will see today uses sample data. This is a proposal for discussion.'});
  s.els.push(text({x: M, y: 0.9, w: 6.4, h: 0.4, size: 14, bold: true, color: C.amber, charSpacing: 1, paras: ['CONCEPT FOR DISCUSSION · RAMGARH DISTRICT']}));
  s.els.push(text({x: M, y: 1.45, w: 6.4, h: 1.9, size: 48, bold: true, color: C.white, paras: ['Ramgarh', 'CSR Connect']}));
  s.els.push(text({x: M, y: 3.45, w: 6.0, h: 1.1, size: 22, color: 'D6EBE5', paras: ['One place to plan, fund, track and show every CSR project in the district.']}));
  s.els.push(text({x: M, y: 4.85, w: 6.0, h: 0.9, size: 16, color: C.white, paras: [{runs: [{t: 'Prepared by '}, {t: 'Shaswat Raj', b: true}, {t: ', developer'}]}, {runs: [{t: 'For the Deputy Commissioner, Ramgarh, Jharkhand', color: 'B9D6CE'}]}], spaceAfter: 4}));
  s.els.push(rect({x: 7.35, y: 1.05, w: 5.4, h: 5.4 * SHOT_RATIO + 0.24, fill: '134F45', radius: 0.12}));
  s.els.push(img({path: SHOT('home'), x: 7.47, y: 1.17, w: 5.16, h: 5.16 * SHOT_RATIO, alt: 'Public home page of the portal'}));
  s.els.push(text({x: 7.35, y: 4.75, w: 5.4, h: 0.3, size: 12, color: 'B9D6CE', paras: ['The working portal: public home page (sample data)']}));
  s.els.push(text({x: M, y: H - 0.75, w: W - 2 * M, h: 0.4, size: 11, color: '9CC4B9', paras: ['Illustrative demo — not an official district system. All data shown is sample data. No endorsement by the district or any government body is claimed.']}));
}

// 2. Problem
{
  const s = slide({section: 'Why', kicker: 'The problem', title: 'Good projects wait. CSR money is scattered.', notes: 'Today, district projects wait for funds. Companies spend CSR money in their own way, and the district often learns late. Progress sits in letters, Excel and WhatsApp. And citizens have no single place to see what is being done.'});
  const items = [
    ['District projects lack funds', 'Real needs in schools, health centres and water schemes wait in files for a funder.'],
    ['CSR money is scattered', 'Each company picks projects its own way. The district often learns late.'],
    ['Hard to track', 'Progress and spending sit in letters, Excel sheets and WhatsApp messages.'],
    ['No single public record', 'Citizens cannot see what CSR work happens in their block.'],
  ];
  const cw = (W - 2 * M - 3 * 0.3) / 4;
  items.forEach(([t, b], i) => {
    const x = M + i * (cw + 0.3);
    card(s, {x, y: 2.0, w: cw, h: 3.6});
    badgeNum(s, {x: x + 0.3, y: 2.3, n: i + 1, d: 0.6, size: 20});
    s.els.push(text({x: x + 0.3, y: 3.1, w: cw - 0.6, h: 0.9, size: 20, bold: true, color: C.dark, paras: [t]}));
    s.els.push(text({x: x + 0.3, y: 4.05, w: cw - 0.6, h: 1.4, size: 16, color: C.ink, paras: [b]}));
  });
  s.els.push(text({x: M, y: 6.0, w: W - 2 * M, h: 0.5, size: 16, color: C.muted, paras: ['CSR = Corporate Social Responsibility. Under Section 135 of the Companies Act, 2013, larger companies must spend at least 2% of average net profit on social work (Schedule VII).']}));
}

// 3. Solution + how it works
{
  const s = slide({kicker: 'The solution', title: 'One portal for the whole district', section: 'What', notes: 'The solution is one portal. A department adds a need. The department checks it. The competent authority approves it with an order number. It is published. A company signs up to fund it. The agency does the work and reports. The district verifies it and the public can see it. The portal tracks 16 stages, so nothing gets lost.'});
  s.els.push(text({x: M, y: 1.65, w: W - 2 * M, h: 0.5, size: 18, color: C.muted, paras: ['Departments, companies, NGOs and the district office work on one system. Every step is recorded.']}));
  const steps = [
    ['Need', 'Department adds a project'],
    ['Check', 'Department verifies need and cost'],
    ['Approve', 'Authority approves with an order no.'],
    ['Publish', 'Project shows in the public list'],
    ['Fund', 'Company signs up; agreement recorded'],
    ['Deliver', 'Agency does the work and reports'],
    ['Verify', 'District checks; public sees result'],
  ];
  const gap = 0.16;
  const cw = (W - 2 * M - 6 * gap) / 7;
  steps.forEach(([t, b], i) => {
    const x = M + i * (cw + gap);
    card(s, {x, y: 2.55, w: cw, h: 2.6, fill: i === 6 ? C.acc : C.soft});
    badgeNum(s, {x: x + (cw - 0.55) / 2, y: 2.8, n: i + 1, d: 0.55, fill: i === 6 ? C.white : C.acc, color: i === 6 ? C.acc : C.white, size: 18});
    s.els.push(text({x: x + 0.1, y: 3.5, w: cw - 0.2, h: 0.45, align: 'center', size: 20, bold: true, color: i === 6 ? C.white : C.dark, paras: [t]}));
    s.els.push(text({x: x + 0.12, y: 4.0, w: cw - 0.24, h: 1.05, align: 'center', size: 14, color: i === 6 ? C.white : C.ink, paras: [b]}));
  });
  card(s, {x: M, y: 5.5, w: W - 2 * M, h: 1.2, fill: C.amberSoft});
  s.els.push(text({x: M + 0.35, y: 5.5, w: W - 2 * M - 0.7, h: 1.2, valign: 'middle', size: 18, color: C.ink, paras: [{runs: [{t: '16 stages tracked ', b: true}, {t: '— from Draft, Submitted and Under review to Published, Partnership formalized, Implementation, Completed and Closed. Each step saves who acted, when and why.'}]}]}));
}

// 4. Key features
{
  const s = slide({kicker: 'Key features', title: 'Everything the district needs in one place', notes: 'These are the main features. A project bank. Matching with companies. A 16-stage approval workflow. Monitoring of milestones, money and impact. Deep filters and analytics. A district map. Reports in PDF, Excel and CSV. Nine roles with their own access. A full audit log. And Hindi and English.'});
  const f = [
    ['Project bank', 'All district needs in one list'],
    ['Company matching', 'Filter by sector, block, budget'],
    ['16-stage approvals', 'Who, when and why — recorded'],
    ['Monitoring', 'Milestones, money and impact'],
    ['Deep analytics', 'District to block to project'],
    ['District map', 'All six blocks at a glance'],
    ['Reports', 'PDF, Excel and CSV'],
    ['9 roles', 'Each sees only what they should'],
    ['Audit log', 'Every action saved'],
    ['Hindi + English', 'Switch language in one click'],
  ];
  const cols = 5;
  const gap = 0.25;
  const cw = (W - 2 * M - (cols - 1) * gap) / cols;
  const ch = 2.3;
  f.forEach(([t, b], i) => {
    const x = M + (i % cols) * (cw + gap);
    const y = 1.8 + Math.floor(i / cols) * (ch + 0.25);
    card(s, {x, y, w: cw, h: ch});
    badgeNum(s, {x: x + 0.22, y: y + 0.22, n: i + 1, d: 0.5, size: 16});
    s.els.push(text({x: x + 0.22, y: y + 0.85, w: cw - 0.4, h: 0.62, size: 18, bold: true, color: C.dark, paras: [t]}));
    s.els.push(text({x: x + 0.22, y: y + 1.5, w: cw - 0.4, h: 0.7, size: 15, color: C.ink, paras: [b]}));
  });
}

// 5. CSR monitoring & transparency
{
  const s = slide({kicker: 'Monitoring and transparency', title: 'See every rupee: committed, released, spent, verified', notes: 'This is the most important part. For every project, the portal keeps four money figures separate. What the company committed. What it released. What the agency reports as spent. And what the district has verified. The public can see these for published projects. The portal never handles money itself.'});
  const money = [
    ['Committed', 'Promised by the company'],
    ['Released', 'Paid out by the company'],
    ['Spent', 'Reported by the agency'],
    ['Verified', 'Checked by the district'],
  ];
  money.forEach(([t, b], i) => {
    const y = 1.85 + i * 0.95;
    card(s, {x: M, y, w: 4.6, h: 0.8, fill: i === 3 ? C.acc : C.soft});
    s.els.push(text({x: M + 0.3, y, w: 1.8, h: 0.8, valign: 'middle', size: 22, bold: true, color: i === 3 ? C.white : C.dark, paras: [t]}));
    s.els.push(text({x: M + 2.15, y, w: 2.3, h: 0.8, valign: 'middle', size: 15, color: i === 3 ? C.white : C.ink, paras: [b]}));
  });
  s.els.push(text({x: M, y: 5.75, w: 4.8, h: 1.0, size: 15, color: C.ink, spaceAfter: 4, paras: [
    {bullet: true, runs: [{t: 'Public can see projects and money', b: true}]},
    {bullet: true, runs: [{t: 'Delays flagged early', b: true}]},
    {bullet: true, runs: [{t: 'No money passes through the portal', b: true}]},
  ]}));
  const h = shot(s, 'admin-dashboard', {x: 5.65, y: 1.85, w: W - M - 5.65, alt: 'Command centre showing the pipeline and financial picture'});
  s.els.push(text({x: 5.65, y: 1.85 + h + 0.1, w: W - M - 5.65, h: 0.3, size: 12, color: C.muted, paras: ['Command centre: pipeline and financial picture (sample data)']}));
}

// 6. Screens — public side
{
  const s = slide({kicker: 'The real portal · public side', title: 'Anyone can find projects and see where they are', section: 'Screens', notes: 'This is the real portal. On the left, the project bank with filters: here, education and health projects. The count and total cost update at once. On the right, the district map with all six blocks. Sensitive sites like schools are shown only at block level.'});
  const w = (W - 2 * M - 0.4) / 2;
  const h = shot(s, 'projects-filters', {x: M, y: 1.9, w, alt: 'Project directory filtered by sector'});
  shot(s, 'map', {x: M + w + 0.4, y: 1.9, w, alt: 'District project map'});
  s.els.push(text({x: M, y: 1.9 + h + 0.15, w, h: 0.7, size: 16, color: C.ink, paras: [{runs: [{t: 'Project bank with filters. ', b: true}, {t: 'Sector, block, panchayat, stage, budget and more.'}]}]}));
  s.els.push(text({x: M + w + 0.4, y: 1.9 + h + 0.15, w, h: 0.7, size: 16, color: C.ink, paras: [{runs: [{t: 'District map. ', b: true}, {t: 'Projects across the six blocks; sensitive sites at block level.'}]}]}));
}

// 7. Screens — district side
{
  const s = slide({kicker: 'The real portal · district side', title: 'The district drills down and downloads reports', notes: 'This is the district side. Analytics lets you go from district to block to panchayat to a single project, on any measure. And reports are ready in PDF, Excel or CSV for your review meetings.'});
  const w = (W - 2 * M - 0.4) / 2;
  const h = shot(s, 'admin-analytics', {x: M, y: 1.9, w, alt: 'Analytics explorer'});
  shot(s, 'admin-reports', {x: M + w + 0.4, y: 1.9, w, alt: 'Reports page'});
  s.els.push(text({x: M, y: 1.9 + h + 0.15, w, h: 0.7, size: 16, color: C.ink, paras: [{runs: [{t: 'Analytics. ', b: true}, {t: 'Click any number to see the projects behind it.'}]}]}));
  s.els.push(text({x: M + w + 0.4, y: 1.9 + h + 0.15, w, h: 0.7, size: 16, color: C.ink, paras: [{runs: [{t: 'Reports. ', b: true}, {t: 'Block, sector, department, money, impact — PDF, Excel, CSV.'}]}]}));
}

// 8. Roles
{
  const s = slide({kicker: 'Roles', title: 'Nine roles. Each person sees only their part.', section: 'How', notes: 'There are nine roles. Departments submit and review. The nodal officer runs the portal. The competent authority approves. Companies fund. NGOs implement and report. The auditor can read everything but change nothing. The system admin manages users but cannot approve projects.'});
  const roles = [
    ['Public visitor', 'Sees published projects, map and reports. No login.'],
    ['Department submitter', 'Adds project needs with documents.'],
    ['Department reviewer', 'Verifies need, site and cost.'],
    ['CSR nodal officer', 'Runs the portal; recommends and publishes.'],
    ['Competent authority', 'Approves listing with an order number.'],
    ['Company CSR team', 'Finds projects, expresses interest, follows money.'],
    ['NGO / agency', 'Reports progress, photos, money and impact.'],
    ['Auditor', 'Reads every record and the audit log. Read-only.'],
    ['System admin', 'Manages users and settings. Cannot approve.'],
  ];
  const cols = 3;
  const gap = 0.25;
  const cw = (W - 2 * M - (cols - 1) * gap) / cols;
  const ch = 1.42;
  roles.forEach(([t, b], i) => {
    const x = M + (i % cols) * (cw + gap);
    const y = 1.8 + Math.floor(i / cols) * (ch + 0.2);
    card(s, {x, y, w: cw, h: ch});
    s.els.push(text({x: x + 0.3, y: y + 0.2, w: cw - 0.6, h: 0.45, size: 19, bold: true, color: C.dark, paras: [t]}));
    s.els.push(text({x: x + 0.3, y: y + 0.68, w: cw - 0.6, h: 0.65, size: 15, color: C.ink, paras: [b]}));
  });
}

// 9. Security & hosting
{
  const s = slide({kicker: 'Security and hosting', title: 'Runs on the district’s own server — or cloud', notes: 'The portal can run on the district’s own server: NIC, the state data centre, or any Linux server with Docker and PostgreSQL. Or on cloud for a quick start. In both cases the district owns the data. Security is built in: role-based access, a full audit log, and no money handled by the portal.'});
  const colW = (W - 2 * M - 0.4) / 2;
  card(s, {x: M, y: 1.85, w: colW, h: 3.9, fill: C.acc});
  s.els.push(text({x: M + 0.4, y: 2.1, w: colW - 0.8, h: 0.5, size: 22, bold: true, color: C.white, paras: ['Hosting options']}));
  s.els.push(text({x: M + 0.4, y: 2.75, w: colW - 0.8, h: 3.7, size: 17, color: C.white, spaceAfter: 12, paras: [
    {bullet: true, runs: [{t: 'District / NIC server: ', b: true}, {t: 'NIC, the state data centre, or any Linux server with Docker and PostgreSQL.'}]},
    {bullet: true, runs: [{t: 'Cloud: ', b: true}, {t: 'fast start, daily backups, about ₹1,500–₹4,000 a month.'}]},
    {bullet: true, runs: [{t: 'The district owns ', b: true}, {t: 'all data and code in both cases.'}]},
  ]}));
  const x2 = M + colW + 0.4;
  card(s, {x: x2, y: 1.85, w: colW, h: 3.9});
  s.els.push(text({x: x2 + 0.4, y: 2.1, w: colW - 0.8, h: 0.5, size: 22, bold: true, color: C.dark, paras: ['Security built in']}));
  s.els.push(text({x: x2 + 0.4, y: 2.75, w: colW - 0.8, h: 3.7, size: 17, color: C.ink, spaceAfter: 12, paras: [
    {bullet: true, runs: [{t: 'Role-based access: ', b: true}, {t: 'checked on the server for every action.'}]},
    {bullet: true, runs: [{t: 'Audit log: ', b: true}, {t: 'who did what, when, with before/after values.'}]},
    {bullet: true, runs: [{t: 'Private documents ', b: true}, {t: 'marked Public, Internal or Restricted.'}]},
    {bullet: true, runs: [{t: 'Security testing ', b: true}, {t: 'before launch.'}]},
  ]}));
}

// 10. Timeline
{
  const s = slide({kicker: 'Timeline', title: 'Go-live in 6 to 8 weeks', section: 'Plan', notes: 'We can go live in 6 to 8 weeks. Weeks 1 and 2: requirements and real data. Weeks 3 and 4: customisation, Hindi and district branding. Weeks 5 and 6: testing with departments and training. Weeks 7 and 8: launch and handover.'});
  const t = [
    ['Week 1–2', 'Requirements and real data collection'],
    ['Week 3–4', 'Customisation, Hindi and district branding'],
    ['Week 5–6', 'Testing with departments and training'],
    ['Week 7–8', 'Launch and handover'],
  ];
  const gap = 0.3;
  const cw = (W - 2 * M - 3 * gap) / 4;
  s.els.push(rect({x: M + 0.3, y: 3.02, w: W - 2 * M - 0.6, h: 0.06, fill: C.line}));
  t.forEach(([wk, b], i) => {
    const x = M + i * (cw + gap);
    s.els.push({kind: 'ellipse', x: x + 0.05, y: 2.7, w: 0.7, h: 0.7, fill: i === 3 ? C.amber : C.acc});
    s.els.push(text({x: x + 0.05, y: 2.7, w: 0.7, h: 0.7, align: 'center', valign: 'middle', size: 18, bold: true, color: i === 3 ? C.dark : C.white, paras: [String(i + 1)]}));
    card(s, {x, y: 3.75, w: cw, h: 2.3, fill: i === 3 ? C.acc : C.soft});
    s.els.push(text({x: x + 0.3, y: 4.0, w: cw - 0.6, h: 0.5, size: 22, bold: true, color: i === 3 ? C.white : C.acc, paras: [wk]}));
    s.els.push(text({x: x + 0.3, y: 4.6, w: cw - 0.6, h: 1.3, size: 17, color: i === 3 ? C.white : C.ink, paras: [b]}));
  });
  s.els.push(text({x: M, y: 6.35, w: W - 2 * M, h: 0.4, size: 15, color: C.muted, paras: ['Start with a pilot of 2–3 departments, then open to all departments.']}));
}

// 11. Cost
{
  const s = slide({kicker: 'Cost · proposal for discussion', title: 'Simple, fixed and clear', notes: 'This is the cost, as a proposal for discussion. One-time build and launch: 3 lakh 50 thousand rupees, which includes customisation, real data, Hindi, setup, security testing, training, manuals and 3 months free support. Yearly maintenance: 1 lakh 80 thousand rupees a year, that is 15 thousand a month. Hosting at actual cost: zero on the district or NIC server. New features outside scope: 6 thousand rupees per working day, quoted in advance. Payment: 40% on work order, 40% at go-live, 20% after 30 days of stable use.'});
  const rows = [
    ['One-time build and launch', '₹3,50,000', 'Customisation, real data, Hindi, setup, security testing, training, manuals, 3 months free support'],
    ['Yearly maintenance', '₹1,80,000 / year', '₹15,000 a month: fixes, security updates, backup checks, small changes (8 hrs/month), help desk'],
    ['Hosting at actual cost', '₹0 on district/NIC', 'About ₹1,500–₹4,000 a month if on cloud'],
    ['New features outside scope', '₹6,000 / day', 'Per working day, quoted in advance'],
  ];
  rows.forEach(([t, amt, b], i) => {
    const y = 1.8 + i * 1.02;
    card(s, {x: M, y, w: W - 2 * M, h: 0.88, fill: i === 0 ? C.acc : C.soft});
    const fg = i === 0 ? C.white : C.ink;
    s.els.push(text({x: M + 0.3, y, w: 3.6, h: 0.88, valign: 'middle', size: 18, bold: true, color: i === 0 ? C.white : C.dark, paras: [t]}));
    s.els.push(text({x: M + 3.95, y, w: 2.9, h: 0.88, valign: 'middle', size: 22, bold: true, color: i === 0 ? C.amber : C.acc, paras: [amt]}));
    s.els.push(text({x: M + 6.95, y, w: W - 2 * M - 7.2, h: 0.88, valign: 'middle', size: 14, color: fg, paras: [b]}));
  });
  card(s, {x: M, y: 5.95, w: W - 2 * M, h: 0.8, fill: C.amberSoft});
  s.els.push(text({x: M + 0.3, y: 5.95, w: W - 2 * M - 0.6, h: 0.8, valign: 'middle', size: 17, color: C.ink, paras: [{runs: [{t: 'Suggested payment: ', b: true}, {t: '40% on work order · 40% at go-live · 20% after 30 days of stable use'}]}]}));
}

// 12. Freelancer's role
{
  const s = slide({kicker: 'Freelancer’s role', title: 'One point of contact, start to handover', notes: 'My role: I will understand your process, customise the portal, load the real data, set it up on your server or cloud, train every user, support and maintain it, and hand over all code, data and documents to the district.'});
  const items = [
    ['Understand', 'the district’s process with the nodal officer and departments'],
    ['Customise', 'forms, approval steps, reports and Hindi screens'],
    ['Load real data', 'the current project list and partners'],
    ['Set up', 'on district server or cloud, with backups and security checks'],
    ['Train', 'officers, departments, companies and NGOs; simple manuals'],
    ['Support and maintain', 'fixes, updates and small changes after launch'],
    ['Hand over', 'all code, data and documents to the district'],
  ];
  const colW = (W - 2 * M - 0.4) / 2;
  items.forEach(([t, b], i) => {
    const col = i < 4 ? 0 : 1;
    const row = i < 4 ? i : i - 4;
    const x = M + col * (colW + 0.4);
    const y = 1.85 + row * 1.15;
    card(s, {x, y, w: colW, h: 0.98});
    badgeNum(s, {x: x + 0.25, y: y + 0.22, n: i + 1, d: 0.54, size: 17});
    s.els.push(text({x: x + 1.0, y, w: colW - 1.2, h: 0.98, valign: 'middle', size: 17, color: C.ink, paras: [{runs: [{t: t + ' — ', b: true, color: C.dark}, {t: b}]}]}));
  });
  const x = M + colW + 0.4;
  card(s, {x, y: 1.85 + 3 * 1.15, w: colW, h: 0.98, fill: C.acc});
  s.els.push(text({x: x + 0.3, y: 1.85 + 3 * 1.15, w: colW - 0.6, h: 0.98, valign: 'middle', size: 16, color: C.white, paras: [{runs: [{t: 'Who does what: ', b: true}, {t: 'DC sponsors · nodal officer owns · departments submit · companies fund · NGOs report · auditor checks'}]}]}));
}

// 13. Demo logins
{
  const s = slide({kicker: 'Demo', title: 'Try it yourself: demo logins', section: 'Close', notes: 'You or your officers can try the portal yourselves. Open the sign-in page and use any of these emails. The password for all of them is Ramgarh@Demo2026. These accounts exist only on the demo.'});
  const rows = [
    ['Role', 'Email', 'Can do'],
    ['Super admin', 'admin@demo.ramgarh-csr.in', 'Users, settings; cannot approve'],
    ['CSR nodal officer', 'nodal@demo.ramgarh-csr.in', 'Run the portal, publish, monitor'],
    ['District authority', 'authority@demo.ramgarh-csr.in', 'Approve with an order number'],
    ['Auditor (read-only)', 'auditor@demo.ramgarh-csr.in', 'Read all records and audit log'],
    ['Department submitter', 'education@demo.ramgarh-csr.in (+ health@, water@)', 'Add project needs'],
    ['Department reviewer', 'education.review@demo.ramgarh-csr.in (+ health, water)', 'Verify or return proposals'],
    ['Company CSR partner', 'csr@damodar.demo (+ csr@koyla.demo, csr@cpgc.demo)', 'Find, fund and follow projects'],
    ['NGO / agency', 'programs@sahyog.demo (+ ops@prerna.demo)', 'Report progress and money'],
    ['Public visitor', 'No login needed', 'See projects, map, reports'],
  ];
  card(s, {x: M, y: 1.7, w: W - 2 * M, h: 0.6, fill: C.amberSoft});
  s.els.push(text({x: M + 0.3, y: 1.7, w: W - 2 * M - 0.6, h: 0.6, valign: 'middle', size: 18, color: C.ink, paras: [{runs: [{t: 'Password for all: '}, {t: 'Ramgarh@Demo2026', b: true}, {t: '   ·   ramgarh-csr-connect.campusloop.workers.dev → Sign in', color: C.muted, size: 15}]}]}));
  s.els.push({kind: 'table', x: M, y: 2.5, w: W - 2 * M, colW: [2.6, 6.1, W - 2 * M - 8.7], rowH: 0.42, size: 14, rows, boldFirstCol: true});
}

// 13b. Outcome
{
  const s = slide({kicker: 'Outcome', title: 'What Ramgarh gains', notes: 'Sir, picture the next CSR review meeting. One screen shows every project and every rupee, and every question is answered in seconds, not weeks. Money is visible at each step. Good projects get funded faster. Delays are caught early. And citizens see the work in their own block. The portal is already built, so the risk is small: a short pilot proves it, and the district owns all code and data.'});
  s.els.push(text({x: M, y: 1.6, w: W - 2 * M, h: 0.6, size: 20, color: C.dark, paras: ['Picture the next CSR review: one screen shows every project and every rupee. Answers in seconds, not weeks.']}));
  const items = [
    ['Every CSR rupee in view', 'Committed, released, spent and verified, on one record'],
    ['Projects funded faster', 'Companies pick from a ready, checked list'],
    ['No project slips quietly', 'Delays flagged before they become complaints'],
    ['Meetings run on facts', 'Reports for the state, MCA or the public in one click'],
    ['Citizens see the work', 'In their own block: trust in plain view'],
    ['A model for other districts', 'Ramgarh leads, others follow'],
  ];
  const colW = (W - 2 * M - 0.8) / 3;
  items.forEach(([t, b], i) => {
    const x = M + (i % 3) * (colW + 0.4);
    const y = 2.4 + Math.floor(i / 3) * 1.55;
    card(s, {x, y, w: colW, h: 1.35});
    s.els.push(text({x: x + 0.25, y: y + 0.15, w: colW - 0.5, h: 0.5, size: 18, bold: true, color: C.dark, paras: [t]}));
    s.els.push(text({x: x + 0.25, y: y + 0.65, w: colW - 0.5, h: 0.6, size: 15, color: C.ink, paras: [b]}));
  });
  card(s, {x: M, y: 5.6, w: W - 2 * M, h: 0.85, fill: C.acc});
  s.els.push(text({x: M + 0.3, y: 5.6, w: W - 2 * M - 0.6, h: 0.85, valign: 'middle', size: 16, color: C.white, paras: [{runs: [{t: 'Low risk, quick start: ', b: true}, {t: 'already built and running. A small pilot proves it; the district owns all code and data.'}]}]}));
}

// 14. The ask
{
  const s = slide({dark: true, notes: 'Sir, what we ask today is simple. Approval for a pilot with 2 or 3 departments. A nodal officer to work with. The current project list. And your advice on hosting. We can go live in 6 to 8 weeks. Thank you.'});
  s.els.push(text({x: M, y: 0.8, w: W - 2 * M, h: 0.4, size: 14, bold: true, color: C.amber, charSpacing: 1, paras: ['NEXT STEPS']}));
  s.els.push(text({x: M, y: 1.25, w: W - 2 * M, h: 0.9, size: 40, bold: true, color: C.white, paras: ['What we ask today']}));
  const asks = [
    ['Approve a pilot', 'with 2–3 departments'],
    ['Nominate a CSR nodal officer', 'to work with us'],
    ['Share the current project list', 'and the list of CSR partners'],
    ['Advise on hosting', 'district/NIC server or cloud'],
  ];
  const colW = (W - 2 * M - 0.4) / 2;
  asks.forEach(([t, b], i) => {
    const x = M + (i % 2) * (colW + 0.4);
    const y = 2.55 + Math.floor(i / 2) * 1.55;
    s.els.push(rect({x, y, w: colW, h: 1.3, fill: '134F45', radius: 0.14}));
    badgeNum(s, {x: x + 0.35, y: y + 0.35, n: i + 1, d: 0.6, fill: C.amber, color: C.dark, size: 20});
    s.els.push(text({x: x + 1.2, y: y + 0.18, w: colW - 1.4, h: 0.55, size: 22, bold: true, color: C.white, paras: [t]}));
    s.els.push(text({x: x + 1.2, y: y + 0.72, w: colW - 1.4, h: 0.45, size: 17, color: 'B9D6CE', paras: [b]}));
  });
  s.els.push(text({x: M, y: 5.85, w: W - 2 * M, h: 0.5, size: 18, color: C.white, paras: [{runs: [{t: 'Shaswat Raj', b: true}, {t: ' · developer, Ramgarh CSR Connect', color: 'B9D6CE'}]}]}));
  s.els.push(text({x: M, y: H - 0.75, w: W - 2 * M, h: 0.4, size: 11, color: '9CC4B9', paras: ['Illustrative demo — not an official district system. Cost is a proposal for discussion. Sources: Companies Act, 2013 (Section 135, Schedule VII); MCA National CSR Portal.']}));
}

/* ───────────── Write ───────────── */
const pres = new PptxGenJS();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'Ramgarh CSR Connect — pitch for the Deputy Commissioner';
pres.author = 'Shaswat Raj';
pres.subject = 'Concept for discussion. Illustrative demo — not an official district system.';
pres.theme = {headFontFace: FONT, bodyFontFace: FONT};
toPptx(pres);
mkdirSync(path.dirname(OUT), {recursive: true});
await pres.writeFile({fileName: OUT});
// pptxgenjs writes folder entries into the ZIP; some cloud viewers refuse those. Remove them if `zip` exists.
try {
  execFileSync('zip', ['-dq', OUT, '*/'], {stdio: 'ignore'});
} catch {}
copyFileSync(OUT, OUT_DOCS);
mkdirSync(PREVIEW_DIR, {recursive: true});
writeFileSync(path.join(PREVIEW_DIR, 'deck-preview.html'), toHtml());
console.log(`wrote ${OUT} (${slides.length} slides), ${OUT_DOCS}, preview in ${PREVIEW_DIR}`);
