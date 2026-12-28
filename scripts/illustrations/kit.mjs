/**
 * Shared drawing kit for the portal's illustrations: one palette, one light direction (top left), one set of
 * parts. Scenes are assembled from these so trees, houses and people look the same on every page.
 *
 * Motion lives inside each SVG as CSS, so it also runs when the file is used in an <img>. Rules:
 * - the resting state is the finished picture, so nothing is missing when animation is off;
 * - only transform, opacity and dash offset move;
 * - `prefers-reduced-motion` stops everything.
 */

export const C = {
  cream: '#FFF8EA',
  sand: '#F6EBD3',
  dune: '#E9D3A6',
  marigold: '#F0B23A',
  amber: '#D98E1F',
  clay: '#C8663C',
  brick: '#A64B2A',
  bark: '#6B4428',
  mist: '#DCEBDA',
  sage: '#A9D0AE',
  leaf: '#6DB57F',
  green: '#2F8F4E',
  forest: '#1B5E3B',
  night: '#103B26',
  sky: '#CFE8EA',
  water: '#6FB9C9',
  deep: '#2E7F95',
  white: '#FFFDF8',
  ink: '#1D3328',
  skin: '#B9784C',
  skinDark: '#8F5733',
  rose: '#D4576B',
  indigo: '#3E5C9A',
};

/** id: [direction, from, to]. v = top to bottom, d = diagonal, r = from the middle out. */
const GRADIENTS = {
  dawn: ['v', '#FFF6DF', '#FBE3B4'],
  day: ['v', '#E4F2EC', '#FFF6E2'],
  dusk: ['v', '#F9D9A0', '#F3B98A'],
  sun: ['r', '#FFE9A8', '#F0B23A'],
  glow: ['r', '#FFE08A', '#FFE08A00'],
  hillFar: ['v', '#CFE4CF', '#B3D6B8'],
  hillMid: ['v', '#9ACBA3', '#6DB57F'],
  hillNear: ['v', '#4DA468', '#2F8F4E'],
  hillFront: ['v', '#2A7D47', '#1B5E3B'],
  lake: ['v', '#A9DBE2', '#4E9FB5'],
  canopy: ['d', '#7CC48C', '#2C8549'],
  canopyDark: ['d', '#3F9A5C', '#1B5E3B'],
  roof: ['v', '#D97A4C', '#B4532F'],
  roofGreen: ['v', '#2F8F4E', '#1B5E3B'],
  wall: ['v', '#FFFDF8', '#F3E4C6'],
  wallMud: ['v', '#F1D3A2', '#DDB37A'],
  wallSky: ['v', '#D8EEF0', '#A9D3DA'],
  glass: ['d', '#E9F8FA', '#8CC9D6'],
  paper: ['v', '#FFFFFF', '#FBF3E2'],
  gold: ['d', '#FBD26E', '#DE9A24'],
  brand: ['d', '#2F8F4E', '#14492D'],
  ground: ['v', '#D9C08B', '#C2A268'],
  road: ['v', '#8C8A7E', '#6F6E64'],
  toneIndigo: ['d', '#5E7EC2', '#2F4778'],
  toneRose: ['d', '#E57A8A', '#B23C52'],
  toneWater: ['d', '#5FB3C6', '#256B80'],
  heroSky: ['v', '#2E7F95', '#FBE3B4'],
  washHill: ['v', '#2F8F4E', '#2F8F4E00'],
};

function gradient(id) {
  const [kind, from, to] = GRADIENTS[id];
  const stop = (offset, color) => {
    const isClear = color.length === 9;
    return `<stop offset="${offset}" stop-color="${isClear ? color.slice(0, 7) : color}"${isClear ? ' stop-opacity="0"' : ''}/>`;
  };
  const stops = stop(0, from) + stop(1, to);
  if (kind === 'r') return `<radialGradient id="${id}">${stops}</radialGradient>`;
  return `<linearGradient id="${id}" x1="0" y1="0" ${kind === 'v' ? 'x2="0" y2="1"' : 'x2="1" y2="1"'}>${stops}</linearGradient>`;
}

/** Fill that uses a named gradient. `wrap` adds only the gradients a drawing really uses. */
export const g = (id) => `url(#${id})`;

const KEYFRAMES = {
  sway: 'from{transform:rotate(-1.6deg)}to{transform:rotate(1.8deg)}',
  bend: 'from{transform:rotate(-5deg)}to{transform:rotate(6deg)}',
  drift: 'from{transform:translateX(-10px)}to{transform:translateX(14px)}',
  bob: 'from{transform:translateY(0)}to{transform:translateY(-3px)}',
  float: 'from{transform:translateY(2px)}to{transform:translateY(-6px)}',
  pulse: 'from{transform:scale(.92);opacity:.65}to{transform:scale(1.08);opacity:1}',
  spin: 'to{transform:rotate(360deg)}',
  flap: 'from{transform:scaleY(1)}to{transform:scaleY(.35)}',
  fly: 'from{transform:translate(-30px,6px)}to{transform:translate(46px,-10px)}',
  wave: 'from{transform:skewY(-5deg)}to{transform:skewY(6deg) scaleX(.94)}',
  ripple: '0%,100%{transform:translateX(-7px);opacity:.35}50%{transform:translateX(7px);opacity:.9}',
  grow: 'from{transform:scaleY(0)}',
  pop: '0%{transform:scale(0)}70%{transform:scale(1.14)}',
  draw: 'from{stroke-dashoffset:1}',
  drip: '0%{transform:translateY(-6px);opacity:0}25%{opacity:1}100%{transform:translateY(26px);opacity:0}',
  twinkle: '0%,100%{transform:scale(.4);opacity:.2}50%{transform:scale(1);opacity:1}',
  smoke: '0%{transform:scale(.6);opacity:.55}100%{transform:translate(16px,-34px) scale(1.5);opacity:0}',
  drive: 'from{transform:translateX(-90px)}to{transform:translateX(90px)}',
  hail: 'from{transform:rotate(-14deg)}to{transform:rotate(16deg)}',
};

/** Which point a part turns or grows from, relative to its own box. The middle when not listed. */
const ORIGIN = {sway: '50% 100%', bend: '50% 100%', grow: '50% 100%', hail: '50% 100%', wave: '0% 50%'};
const ONCE = new Set(['grow', 'pop', 'draw']);
const LOOP = new Set(['ripple', 'drip', 'twinkle', 'smoke']);

function timing(name) {
  if (ONCE.has(name)) return 'cubic-bezier(.2,.8,.2,1) both';
  if (name === 'spin') return 'linear infinite';
  return LOOP.has(name) ? 'ease-in-out infinite' : 'ease-in-out infinite alternate';
}

/**
 * Wraps content in an animated group.
 * @param {keyof typeof KEYFRAMES} name motion
 * @param {number} seconds length of one pass
 * @param {number} delay seconds; negative starts mid-motion so parts do not move in step
 * @param {string} [content]
 * @param {string} [pivot] fixed turning point in drawing units, e.g. '0 0' for a rotor
 */
export function move(name, seconds, delay, content, pivot = '') {
  const turn = pivot ? `;transform-box:view-box;transform-origin:${pivot}` : '';
  return `<g class="${name}" style="animation-duration:${seconds}s;animation-delay:${delay}s${turn}">${content}</g>`;
}

function styleFor(body) {
  const used = Object.keys(KEYFRAMES).filter((name) => body.includes(`class="${name}"`));
  if (used.length === 0) return '';
  const rules = used.map((name) => {
    const box = name === 'draw' ? '' : `transform-box:fill-box;transform-origin:${ORIGIN[name] ?? '50% 50%'};`;
    return `.${name}{${box}animation:${name} 1s ${timing(name)}}@keyframes ${name}{${KEYFRAMES[name]}}`;
  });
  return `<style>${rules.join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
}

/** Finished SVG file text. Use `clip-path="url(#frame)"` to cut parts off at the edge. */
export function wrap(width, height, body) {
  const gradients = Object.keys(GRADIENTS)
    .filter((id) => body.includes(`url(#${id})`))
    .map(gradient)
    .join('');
  const clip = body.includes('url(#frame)') ? `<clipPath id="frame"><rect width="${width}" height="${height}"/></clipPath>` : '';
  const defs = gradients || clip ? `<defs>${gradients}${clip}</defs>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none">${styleFor(body)}${defs}${body}</svg>\n`;
}

/* ---------- basic shapes ---------- */

export const r1 = (n) => Math.round(n * 10) / 10;
const more = (extra) => (extra ? ` ${extra}` : '');
export const at = (x, y, scale, content) => `<g transform="translate(${r1(x)} ${r1(y)})${scale === 1 ? '' : ` scale(${scale})`}">${content}</g>`;
export const rect = (x, y, w, h, fill, extra) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${fill}"${more(extra)}/>`;
export const circle = (x, y, r, fill, extra) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}"${more(extra)}/>`;
export const ellipse = (x, y, rx, ry, fill, extra) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}"${more(extra)}/>`;
export const path = (d, fill, extra) => `<path d="${d}" fill="${fill}"${more(extra)}/>`;
export const line = (d, stroke, width, extra) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more(extra)}/>`;
/** A line that draws itself in once. */
export const drawn = (d, stroke, width, seconds, delay) =>
  `<path class="draw" pathLength="1" stroke-dasharray="1" d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" style="animation-duration:${seconds}s;animation-delay:${delay}s"/>`;
export const shadow = (x, y, rx, ry = rx * 0.16) => ellipse(x, y, rx, ry, C.night, 'opacity=".13"');

/* ---------- sky and land ---------- */

export const sky = (w, h, id = 'dawn') => rect(0, 0, w, h, g(id));

export const sun = (x, y, r) => move('pulse', 5, 0, circle(x, y, r * 2.3, g('glow'), 'opacity=".75"')) + circle(x, y, r, g('sun'));

export function cloud(x, y, scale = 1, seconds = 14, delay = 0, fill = C.white) {
  const shape = path('M10 30a14 14 0 0 1 2-28a20 20 0 0 1 37-5a17 17 0 0 1 27 11a11 11 0 0 1 0 22z', fill, 'opacity=".9"');
  return at(x, y, scale, move('drift', seconds, delay, shape));
}

export function bird(x, y, scale = 1, seconds = 12, delay = 0) {
  const wings = move('flap', 0.7, delay, line('M-9 0q4.5-6 9 0q4.5-6 9 0', C.ink, 1.8, 'opacity=".7"'));
  return at(x, y, scale, move('fly', seconds, delay, wings));
}

/** Curved field rows across a slope. */
export const furrows = (paths, color = C.white, opacity = 0.28) => paths.map((d) => line(d, color, 1.6, `opacity="${opacity}"`)).join('');

export const ripples = (points, color = C.white) =>
  points.map(([x, y, w], i) => move('ripple', 5 + (i % 3), -i * 1.3, line(`M${x} ${y}h${w}`, color, 1.8))).join('');

/* ---------- plants ---------- */

/** Round broadleaf tree. (x, y) is the foot of the trunk. */
export function tree(x, y, scale = 1, {isDark = false, seconds = 5, delay = 0} = {}) {
  const fill = g(isDark ? 'canopyDark' : 'canopy');
  const body =
    path('M-2.6 0L-1.8-24L-9-33L-7.6-34.5L-1-28L0-38H1.6L1.4-29L8-36L9.4-34.6L2-24L3 0z', C.bark) +
    circle(-13, -40, 13, fill) +
    circle(13, -42, 14, fill) +
    circle(0, -54, 17, fill) +
    ellipse(-5, -61, 7, 4.5, C.white, 'opacity=".22" transform="rotate(-28 -5 -61)"') +
    ellipse(-17, -45, 4, 2.6, C.white, 'opacity=".18" transform="rotate(-28 -17 -45)"');
  return at(x, y, scale, shadow(2, 0, 19, 3.2) + move('sway', seconds, delay, body));
}

/** Tall sal tree, the state tree of Jharkhand. */
export function sal(x, y, scale = 1, {seconds = 6, delay = 0} = {}) {
  const tier = (base, w, h) =>
    path(
      `M0 ${base - h}C${r1(w * 0.75)} ${r1(base - h * 0.6)} ${w} ${base - 3} ${r1(w * 0.72)} ${base}Q0 ${base + 5} ${r1(-w * 0.72)} ${base}C${-w} ${base - 3} ${r1(-w * 0.75)} ${r1(base - h * 0.6)} 0 ${base - h}z`,
      g('canopyDark'),
    );
  const body =
    rect(-1.8, -22, 3.6, 22, C.bark, 'rx="1"') + tier(-14, 17, 28) + tier(-30, 14, 26) + tier(-46, 10, 24) + line('M-3-64q-4 7-6 13', C.white, 2, 'opacity=".25"');
  return at(x, y, scale, shadow(1, 0, 14, 2.6) + move('sway', seconds, delay, body));
}

export const bush = (x, y, scale = 1) =>
  at(x, y, scale, circle(-9, -5, 7, g('canopy')) + circle(9, -5, 7, g('canopy')) + circle(0, -8, 9.5, g('canopy')) + rect(-15, -2, 30, 3, g('canopyDark'), 'rx="1.5"'));

/** A clump of ripe paddy. */
export function paddy(x, y, scale = 1, delay = 0) {
  const ear = (lean, h) => {
    const tip = r1(lean * h * 0.42);
    const grain = [0, 1, 2, 3].map((i) => ellipse(tip * (1 - i * 0.1) + (i % 2 ? 2.2 : -1.6), -h + i * 4, 1.7, 3, g('gold'))).join('');
    return line(`M0 0Q${r1(tip * 0.2)} ${r1(-h * 0.6)} ${tip} ${-h}`, C.leaf, 1.6) + grain;
  };
  const leaves = line('M0 0Q-6-8-11-10M0 0Q7-9 12-9', C.green, 1.6);
  return at(x, y, scale, move('bend', 3.4, delay, leaves + ear(-0.7, 25) + ear(0.1, 30) + ear(0.8, 24)));
}

/* ---------- buildings ---------- */

export const pane = (x, y, w = 11, h = 12) =>
  rect(x, y, w, h, g('glass'), `stroke="${C.white}" stroke-width="1.4"`) + line(`M${x + w / 2} ${y}v${h}`, C.white, 1, 'opacity=".8"');

/** Band of Sohrai wall painting, the tribal house art of the Hazaribagh and Ramgarh plateau. */
export function sohrai(x, y, w, color = C.brick) {
  const step = 9;
  const count = Math.floor(w / step);
  const start = x + (w - count * step) / 2 + step / 2;
  const marks = Array.from({length: count}, (_, i) => {
    const cx = r1(start + i * step);
    return path(`M${r1(cx - 3.4)} ${y + 6}L${cx} ${y}L${r1(cx + 3.4)} ${y + 6}z`, color) + circle(cx, y + 9.4, 1.1, color);
  }).join('');
  return `<g opacity=".85">${marks}</g>`;
}

/** Village house with a tiled roof. (x, y) is the middle of the base. */
export function hut(x, y, scale = 1, {isMud = true} = {}) {
  const body =
    shadow(4, 0, 42, 4) +
    rect(-32, -34, 64, 34, g(isMud ? 'wallMud' : 'wall')) +
    sohrai(-31, -13, 62) +
    rect(-7, -24, 14, 24, C.bark, 'rx="1"') +
    rect(-5.2, -22, 10.4, 22, '#7E5434') +
    circle(3, -11, 1, C.marigold) +
    pane(-25, -28, 10, 9) +
    pane(15, -28, 10, 9) +
    path('M-40-32L-24-56H24L40-32z', g('roof')) +
    furrows(['M-34-40H34', 'M-29-48H29'], C.brick, 0.45) +
    path('M-40-32H40V-29.5H-40z', C.brick, 'opacity=".55"');
  return at(x, y, scale, body);
}

export function flag(x, y, height = 34, delay = 0) {
  const cloth =
    rect(0, 0, 20, 4.4, '#F39A3D') + rect(0, 4.4, 20, 4.4, C.white) + rect(0, 8.8, 20, 4.4, C.green) + circle(10, 6.6, 1.5, 'none', `stroke="${C.indigo}" stroke-width=".8"`);
  return line(`M${x} ${y}V${y - height}`, C.bark, 1.8) + circle(x, y - height, 1.6, C.marigold) + at(x + 1, y - height + 1.5, 1, move('wave', 1.6, delay, cloth));
}

/** School block with a clock porch and flag. */
export function school(x, y, scale = 1) {
  const body =
    shadow(4, 0, 70, 5) +
    flag(0, -74, 30) +
    rect(-60, -44, 120, 44, g('wall')) +
    rect(-60, -10, 120, 10, C.dune, 'opacity=".7"') +
    path('M-66-44L-54-60H54L66-44z', g('roofGreen')) +
    rect(-18, -48, 36, 48, g('wall')) +
    path('M-25-46L0-76L25-46z', g('roof')) +
    circle(0, -56, 5, C.white, `stroke="${C.brick}" stroke-width="1.6"`) +
    line('M0-59V-56L2-55', C.ink, 1.1) +
    rect(-8, -26, 16, 26, C.forest) +
    line('M0-26V0', C.leaf, 1) +
    [-52, -36, 25, 41].map((wx) => pane(wx, -35, 11, 14)).join('');
  return at(x, y, scale, body);
}

/** Health centre with a lit cross. */
export function clinic(x, y, scale = 1) {
  const cross = path('M-3.2-9H3.2V-3.2H9V3.2H3.2V9H-3.2V3.2H-9V-3.2H-3.2z', C.white);
  const body =
    shadow(4, 0, 52, 5) +
    rect(-44, -70, 88, 70, g('wallSky')) +
    rect(-48, -75, 96, 7, C.deep, 'rx="1"') +
    [-36, -18, 7, 25].map((wx) => pane(wx, -36, 11, 12) + pane(wx, -60, 11, 12)).join('') +
    rect(-10, -22, 20, 22, C.white) +
    rect(-8, -20, 16, 20, C.deep) +
    line('M0-20V0', C.sky, 1) +
    rect(-15, -26, 30, 4, C.clay, 'rx="1"') +
    at(0, -88, 1, circle(0, 0, 14, C.clay) + move('pulse', 2.6, 0, cross));
  return at(x, y, scale, body);
}

/** Overhead water tank on legs. */
export function tank(x, y, scale = 1) {
  const body =
    shadow(2, 0, 24, 3.4) +
    line('M-14 0L-10-44M14 0L10-44M-13-14L12-30M13-14L-12-30', C.deep, 2.6) +
    rect(-18, -68, 36, 25, g('lake'), 'rx="3"') +
    path('M-20-68Q0-82 20-68z', C.deep) +
    line('M-18-56H18', C.white, 1.6, 'opacity=".6"');
  return at(x, y, scale, body);
}

export function turbine(x, y, scale = 1, seconds = 9) {
  const blade = path('M-1.6-2C-3.6-14-2-26 0-32C2-26 2.6-14 1.6-2z', C.white);
  const rotor = [0, 120, 240].map((angle) => `<g transform="rotate(${angle})">${blade}</g>`).join('');
  return at(x, y, scale, path('M-2.4 0L-1.2-62H1.2L2.4 0z', C.white) + at(0, -62, 1, move('spin', seconds, 0, rotor, '0 0') + circle(0, 0, 2.6, C.marigold)));
}

/* ---------- people ---------- */

const HATS = {
  hair: path('M-7.2-51C-8-60 8-60 7.2-51C5-55-4-55.5-7.2-51z', C.ink),
  bun: path('M-7.4-50C-8.6-60 8.6-60 7.4-50C5-55.5-4-56-7.4-50z', C.ink) + circle(6.6, -56, 3.4, C.ink) + circle(8.4, -58, 1.3, C.rose),
  straw: ellipse(0, -55, 13, 3, g('gold')) + path('M-6.6-55.5Q0-67 6.6-55.5z', g('gold')) + line('M-6.4-56.4H6.4', C.clay, 1.5),
  helmet: path('M-8-53Q0-66 8-53z', C.marigold) + rect(-9.4, -54, 18.8, 2.4, C.amber, 'rx="1.2"'),
};

/**
 * A standing person, about 58 units tall. (x, y) is between the feet.
 * @param {{cloth?: string, trim?: string, skin?: string, hat?: keyof typeof HATS, isSari?: boolean, raise?: 'left'|'right', delay?: number}} look
 */
export function person(x, y, scale = 1, {cloth = C.green, trim = C.marigold, skin = C.skin, hat = 'hair', isSari = false, raise, delay = 0} = {}) {
  const shoe = (sx) => rect(sx, -2, 6, 3, C.bark, 'rx="1.2"');
  const legs = isSari ? '' : path('M-7-20H7L5.6 0H1L0-14L-1 0H-5.6z', C.ink) + shoe(-6.6) + shoe(0.6);
  const torso = isSari
    ? path('M-7.5-40Q0-44 7.5-40L11 0H-11z', cloth) + path('M-7.5-40Q2-34 9-16L11 0H6Q4-22-8.2-34z', trim, 'opacity=".9"') + line('M-10.6-1.5H10.6', trim, 2)
    : path('M-8-40Q0-44 8-40L8.8-17H-8.8z', cloth) + line('M0-41V-28', trim, 1.5);
  const arm = (side) => {
    const s = side === 'left' ? -1 : 1;
    if (raise === side) return move('hail', 1.1, delay, line(`M${s * 8}-37L${s * 14}-50`, cloth, 4.6) + circle(s * 14.6, -52, 2.6, skin));
    return line(`M${s * 8}-37Q${s * 12.5}-30 ${s * 11}-22`, cloth, 4.6) + circle(s * 10.8, -20, 2.5, skin);
  };
  const face = circle(-2.3, -49.6, 0.75, C.ink) + circle(2.5, -49.6, 0.75, C.ink) + line('M-1.8-46.8Q0.2-45.3 2.2-46.8', C.ink, 0.9);
  const head = rect(-2.4, -45, 4.8, 6, skin) + circle(0, -50.5, 6.8, skin) + HATS[hat] + face;
  return at(x, y, scale, shadow(1, 0.5, 12, 2.2) + legs + move('bob', 2.4, delay, arm('left') + torso + arm('right') + head));
}

/* ---------- symbols ---------- */

export const sparkle = (x, y, r, delay = 0, fill = C.marigold) =>
  move('twinkle', 2.8, delay, path(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, fill));

export const drop = (x, y, scale = 1, fill = g('lake')) =>
  at(x, y, scale, path('M0-9C5-3 6.5 0 6.5 3A6.5 6.5 0 0 1-6.5 3C-6.5 0-5-3 0-9z', fill) + line('M-3 3.5A3.2 3.2 0 0 0-.5 6.6', C.white, 1.2, 'opacity=".8"'));

export const pin = (x, y, scale = 1, delay = 0) =>
  at(x, y, scale, shadow(0, 0, 6, 1.8) + move('pop', 0.6, delay, path('M0 0C-4-8-10-12-10-19A10 10 0 0 1 10-19C10-12 4-8 0 0z', C.clay, `stroke="${C.white}" stroke-width="1.8"`) + circle(0, -19, 4, C.white)));
