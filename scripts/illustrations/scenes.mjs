import {
  C, at, bird, bush, circle, clinic, cloud, drawn, drop, flag, furrows, g, hut, line, move, paddy, pane, path,
  person, rect, ripples, sal, school, shadow, sky, sparkle, sun, tank, tree, turbine,
} from './kit.mjs';

/** 640 x 400 scenes. Each function returns the drawing's body; `build.mjs` adds the file wrapper. */

const W = 640;
const H = 400;

const hillsBehind =
  path('M0 214C70 168 130 178 196 198C262 158 330 150 404 190C470 160 560 150 640 196V400H0z', g('hillFar')) +
  path('M0 250C90 214 176 232 250 246C340 214 430 220 520 246C570 232 610 232 640 240V400H0z', g('hillMid'), 'opacity=".9"');

const lawn = (y = 316) => path(`M0 ${y}Q160 ${y - 16} 320 ${y - 4}T640 ${y - 6}V400H0z`, g('hillNear'));
const floor = (y = 330) => path(`M0 ${y}H640V400H0z`, g('ground')) + path(`M0 ${y}H640V${y + 5}H0z`, C.white, 'opacity=".35"');

function homeFields() {
  const terraces = [
    path('M0 262C120 232 250 250 340 262C450 236 560 244 640 256V400H0z', g('hillNear')),
    furrows(['M20 276C150 250 260 268 350 280S560 262 636 272', 'M10 294C150 268 270 288 360 298S560 280 638 290', 'M0 312C150 288 280 306 370 316S560 300 640 308']),
    path('M0 330C140 300 300 322 420 332S600 322 640 326V400H0z', g('hillFront')),
    path('M392 322C430 306 520 304 566 316C590 324 560 338 500 340C440 342 376 336 392 322z', g('lake')),
    ripples([[420, 322, 34], [476, 328, 42], [510, 318, 26]]),
  ].join('');
  return (
    sky(W, H) + sun(116, 92, 30) + cloud(250, 52, 0.9, 16) + cloud(468, 78, 0.7, 20, -6) + bird(330, 116, 1, 13) + bird(366, 132, 0.8, 13, -0.3) +
    hillsBehind + turbine(86, 226, 0.95, 10) + turbine(134, 214, 0.7, 8) + sal(560, 252, 0.8) + sal(590, 256, 0.95, {delay: -2}) + sal(618, 260, 0.8, {delay: -1}) +
    terraces + hut(478, 296, 0.98) + tree(404, 300, 0.9, {delay: -2}) + tree(222, 292, 0.78, {isDark: true, delay: -1}) + bush(548, 300, 0.8) +
    person(300, 352, 1.2, {cloth: C.white, trim: C.clay, hat: 'straw'}) + person(346, 356, 1.12, {cloth: C.rose, trim: C.marigold, hat: 'bun', isSari: true, delay: -1}) +
    [24, 58, 92, 126, 160, 194, 228].map((x, i) => paddy(x, 384 - (i % 2) * 10, 1.35, -i * 0.5)).join('') +
    [600, 566, 532, 424].map((x, i) => paddy(x, 386 - (i % 2) * 8, 1.3, -i * 0.7)).join('')
  );
}

function homeTown() {
  const road = path('M0 344H640V384H0z', g('road')) + line('M0 364H640', C.sand, 2.4, 'stroke-dasharray="22 18"') + path('M0 338H640V345H0z', C.dune);
  const rickshaw = at(
    300, 372, 1,
    move('drive', 11, 0,
      shadow(0, 1, 30, 3.4) + path('M-26-34H14Q24-32 27-14V-6H-26z', g('roofGreen')) + rect(-26, -40, 42, 7, C.marigold, 'rx="3"') +
      rect(-20, -31, 14, 13, g('glass')) + rect(-2, -31, 14, 13, g('glass')) + circle(-15, -4, 6, C.ink) + circle(-15, -4, 2.4, C.dune) + circle(17, -4, 6, C.ink) + circle(17, -4, 2.4, C.dune)),
  );
  return (
    sky(W, H, 'day') + sun(560, 74, 24) + cloud(70, 56, 0.9) + cloud(330, 40, 0.75, 18, -5) + bird(230, 92, 1, 12) + bird(262, 104, 0.8, 12, -0.4) + hillsBehind + lawn(312) +
    tank(292, 312, 1.15) + hut(64, 336, 1.05) + sal(118, 334, 0.95) + school(206, 338, 1.16) + tree(318, 338, 0.95, {delay: -2}) + clinic(398, 338, 1.12) +
    hut(516, 336, 1.16, {isMud: false}) + tree(588, 338, 1, {isDark: true, delay: -1}) + bush(458, 338, 0.9) + road + rickshaw + bush(30, 392, 1.2) + bush(612, 394, 1.3) + person(470, 344, 0.86, {cloth: C.indigo, delay: -0.6})
  );
}

function aboutGrowth() {
  const steps = [
    {x: 64, h: 54, fill: 'hillMid'},
    {x: 184, h: 100, fill: 'hillNear'},
    {x: 304, h: 150, fill: 'hillFront'},
    {x: 424, h: 204, fill: 'brand'},
  ];
  const base = 336;
  const blocks = steps.map((s) => rect(s.x, base - s.h, 120, s.h, g(s.fill)) + rect(s.x, base - s.h, 120, 5, C.white, 'opacity=".28"')).join('');
  return (
    sky(W, H) + sun(96, 84, 26) + cloud(210, 46, 0.8) + cloud(500, 40, 0.8, 18, -7) +
    path('M0 268C120 230 230 250 330 236S560 214 640 238V400H0z', g('hillFar')) + floor(336) + blocks +
    tree(92, 284, 0.62) + person(136, 284, 0.98, {cloth: C.rose, hat: 'bun', isSari: true}) +
    tree(214, 238, 0.84, {delay: -1}) + person(264, 238, 1.02, {cloth: C.white, trim: C.clay, hat: 'straw', delay: -0.6}) +
    hut(364, 188, 0.98) + tree(566, 338, 1.1, {isDark: true, delay: -2}) + clinic(484, 134, 0.62) +
    drawn('M70 250C170 226 250 176 330 122S470 56 548 34', C.marigold, 5, 1.6, 0.5) +
    move('pop', 0.5, 1.9, path('M566 26L540 24L553 48z', C.marigold)) + sparkle(596, 60, 9) + sparkle(404, 60, 7, -1) + sparkle(24, 210, 6, -1.8)
  );
}

function aboutOffice() {
  const columns = [-78, -46, 34, 66].map((x) => rect(x, -96, 12, 88, g('paper')) + rect(x - 3, -99, 18, 5, C.dune) + rect(x - 3, -11, 18, 5, C.dune)).join('');
  const wings = [-170, 104].map((x) => rect(x, -104, 66, 104, g('wall')) + rect(x - 4, -110, 74, 8, C.forest) + [10, 38].map((dx) => pane(x + dx, -88, 18, 24) + pane(x + dx, -44, 18, 24)).join('')).join('');
  const building =
    shadow(4, 2, 200, 9) + wings + rect(-104, -118, 208, 118, g('wall')) + rect(-22, -76, 44, 76, C.forest) + rect(-18, -72, 17, 72, g('roofGreen')) + rect(1, -72, 17, 72, g('roofGreen')) +
    circle(-3, -34, 1.6, C.marigold) + circle(3, -34, 1.6, C.marigold) + columns + rect(-112, -126, 224, 10, C.dune) +
    path('M-118-126L0-178L118-126z', g('roof')) + path('M-88-131L0-169L88-131z', g('wall')) + circle(0, -146, 11, g('gold')) + circle(0, -146, 7.5, C.forest) + move('spin', 24, 0, [0, 45, 90, 135].map((a) => line('M0-152V-140', C.marigold, 1.4, `transform="rotate(${a} 0 -146)"`)).join(''), '0 -146') +
    flag(0, -176, 46) + rect(-120, -6, 240, 6, C.dune) + rect(-130, 0, 260, 7, C.sand) + rect(-140, 7, 280, 7, C.dune);
  return (
    sky(W, H, 'day') + sun(88, 76, 24) + cloud(150, 48, 0.85) + cloud(476, 62, 0.8, 18, -6) + bird(210, 110, 0.9) + hillsBehind + lawn(318) +
    sal(64, 330, 1.2) + sal(102, 334, 1, {delay: -2}) + sal(566, 332, 1.2, {delay: -1}) + sal(600, 336, 1, {delay: -3}) + at(320, 322, 1.02, building) +
    path('M286 336H354L420 400H220z', C.sand) + bush(150, 344, 1.1) + bush(490, 344, 1.1) +
    person(246, 366, 1.12, {cloth: C.indigo}) + person(278, 370, 1.12, {cloth: C.rose, hat: 'bun', isSari: true, delay: -1}) + person(400, 368, 1.12, {cloth: C.green, raise: 'left'})
  );
}

function authPortal() {
  const card =
    rect(-118, -118, 236, 236, C.night, 'opacity=".10" transform="translate(8 10)"') + rect(-118, -118, 236, 236, g('paper'), `stroke="${C.dune}" stroke-width="1.5"`) + rect(-118, -118, 236, 34, g('brand')) +
    [-102, -90, -78].map((x, i) => circle(x, -101, 3.6, [C.clay, C.marigold, C.leaf][i])).join('') + circle(0, -46, 25, g('hillMid')) + path('M-15-34Q0-50 15-34Q8-22 0-21Q-8-22-15-34z', C.white) + circle(0, -54, 8.5, C.white) +
    rect(-84, -6, 168, 24, C.white, `stroke="${C.sage}" stroke-width="1.6"`) + line('M-72 6H-18', C.sage, 4) + rect(-84, 28, 168, 24, C.white, `stroke="${C.green}" stroke-width="1.8"`) +
    [-70, -58, -46, -34, -22].map((x, i) => move('pop', 0.35, 0.6 + i * 0.22, circle(x, 40, 3.2, C.forest))).join('') + rect(-84, 66, 168, 28, g('brand')) + line('M-20 80H20', C.white, 4);
  const shield =
    path('M0-52C18-42 34-40 46-40C46-2 32 28 0 46C-32 28-46-2-46-40C-34-40-18-42 0-52z', g('gold')) + path('M0-42C14-34 27-32 37-32C37-2 26 20 0 35C-26 20-37-2-37-32C-27-32-14-34 0-42z', g('brand')) +
    drawn('M-15-3L-4 9L17-15', C.white, 6.5, 0.7, 1.6);
  return (
    sky(W, H) + sun(92, 88, 26) + cloud(140, 50, 0.8) + cloud(506, 48, 0.8, 18, -7) + hillsBehind + lawn(318) + sal(60, 346, 1.25) + tree(128, 350, 1.1, {delay: -1}) + hut(566, 344, 0.9) + bush(186, 352, 1) +
    at(322, 208, 1.12, card) + at(468, 300, 1.15, move('float', 3, 0, shield)) + person(150, 386, 1.4, {cloth: C.rose, hat: 'bun', isSari: true, raise: 'right'}) + sparkle(524, 226, 9) + sparkle(406, 356, 6, -1.2) + sparkle(178, 96, 7, -0.6)
  );
}

/** A picture inside a picture: hills over a lake. Fits a w x h box with its top left at 0,0. */
function landscape(w, h, skyId = 'dawn') {
  return (
    rect(0, 0, w, h, g(skyId)) + circle(w * 0.24, h * 0.28, h * 0.1, g('sun')) +
    path(`M0 ${h * 0.62}L${w * 0.26} ${h * 0.34}L${w * 0.44} ${h * 0.56}L${w * 0.68} ${h * 0.24}L${w} ${h * 0.6}V${h}H0z`, g('hillMid')) +
    path(`M0 ${h * 0.78}Q${w * 0.3} ${h * 0.56} ${w * 0.56} ${h * 0.74}T${w} ${h * 0.68}V${h}H0z`, g('hillFront')) + path(`M0 ${h * 0.88}H${w}V${h}H0z`, g('lake'))
  );
}

function coverGallery() {
  const inner = at(0, 0, 1, sky(W, H) + sun(150, 104, 34) + cloud(290, 56, 1) + cloud(486, 92, 0.8, 18, -5) + bird(380, 118, 1.1) + bird(420, 134, 0.8, 12, -0.4) +
    path('M0 250L120 150L214 226L346 110L470 226L548 172L640 244V400H0z', g('hillFar')) + path('M0 286C130 222 246 272 356 262S560 230 640 270V400H0z', g('hillMid')) +
    path('M0 322C150 278 330 318 640 292V400H0z', g('hillFront')) + path('M0 356H640V400H0z', g('lake')) + ripples([[90, 370, 70], [260, 380, 90], [470, 368, 80]]) + sal(76, 340, 1.1) + sal(110, 344, 0.9, {delay: -2}) + tree(560, 330, 1.1, {isDark: true}) + hut(452, 326, 0.9));
  return inner;
}

function emptyBoard() {
  const row = (y, i, w) => rect(-66, y, 18, 18, C.white, `stroke="${C.green}" stroke-width="2.4"`) + (i < 2 ? drawn(`M-62 ${y + 9}l4 5l8-10`, C.green, 3, 0.5, 0.5 + i * 0.5) : '') + line(`M-36 ${y + 9}h${w}`, i < 2 ? C.sage : C.dune, 6);
  const board =
    rect(-92, -112, 184, 232, C.night, 'opacity=".10" transform="translate(7 9)"') + rect(-92, -112, 184, 232, g('gold')) + rect(-80, -98, 160, 206, g('paper')) + rect(-34, -124, 68, 24, g('brand')) + circle(0, -124, 9, C.forest) + circle(0, -124, 3.6, C.marigold) +
    line('M-52-78H52', C.forest, 6) + row(-54, 0, 84) + row(-18, 1, 66) + row(18, 2, 90) + row(54, 3, 58);
  return sky(W, H) + cloud(100, 60, 0.9) + cloud(474, 50, 0.8, 18, -5) + path('M0 292C160 250 330 282 640 262V400H0z', g('hillFar')) + floor(338) + tree(150, 344, 1.2) + sal(500, 346, 1.25, {delay: -2}) + bush(196, 348, 1) + shadow(324, 350, 120, 9) + at(320, 226, 1.02, board) + sparkle(440, 130, 9) + sparkle(204, 150, 7, -1.2) + person(438, 366, 1.25, {cloth: C.rose, hat: 'bun', isSari: true});
}

function emptySprout() {
  const leaf = (flip) => `<g transform="scale(${flip ? -1 : 1} 1)">${path('M0 0C6-34 40-52 74-50C76-20 44 4 0 0z', g(flip ? 'canopyDark' : 'canopy')) + line('M4-3C24-14 44-28 62-42', C.white, 1.8, 'opacity=".35"')}</g>`;
  const plant = line('M0 0C-3-40 4-74 0-112', C.green, 7) + at(0, -46, 0.86, leaf(false)) + at(0, -66, 0.8, leaf(true)) + at(0, -104, 0.62, leaf(false)) + at(0, -106, 0.5, leaf(true));
  const can = path('M-26-22H26L22 26H-22z', g('lake')) + path('M22-6L58-28L62-22L24 12z', C.deep) + path('M54-34L72-26L64-14L52-24z', C.deep) + line('M-24-14C-52-18-52 20-22 18', C.deep, 6) + rect(-28, -28, 56, 8, C.deep, 'rx="2"');
  return (
    sky(W, H) + sun(118, 94, 30) + cloud(212, 54, 0.85) + cloud(498, 74, 0.7, 18, -6) + path('M0 288C150 246 330 280 640 256V400H0z', g('hillFar')) + path('M0 320C170 296 380 324 640 300V400H0z', g('hillMid')) +
    shadow(320, 352, 128, 13) + path('M206 350C222 312 268 302 320 302S420 312 436 350C400 364 240 364 206 350z', '#8A5A35') + path('M206 350C222 312 268 302 320 302S420 312 436 350C390 334 250 334 206 350z', '#A6724A') +
    at(320, 312, 1.12, move('sway', 4, 0, plant)) + at(470, 176, 1.08, `<g transform="scale(-1 1) rotate(16)">${can}</g>`) +
    [[392, 176, 0], [384, 188, -0.5], [400, 192, -1]].map(([x, y, d]) => move('drip', 1.5, d, drop(x, y, 0.75))).join('') +
    tree(92, 340, 1) + sal(566, 340, 1.05, {delay: -2}) + sparkle(238, 160, 9) + sparkle(420, 262, 6, -1.4) + sparkle(270, 90, 6, -0.7)
  );
}

function galleryPhotos() {
  const photo = (w, h, skyId) => rect(4, 6, w, h, C.night, 'opacity=".12"') + rect(0, 0, w, h, C.white) + at(10, 10, 1, landscape(w - 20, h - 42, skyId)) + line(`M12 ${h - 16}h${w * 0.42}`, C.sage, 5);
  return (
    sky(W, H) + cloud(64, 46, 0.8) + cloud(520, 330, 0.7, 18, -5) + path('M0 330C200 296 400 330 640 304V400H0z', g('hillFar')) + line('M30 62Q320 116 610 56', C.bark, 2.4) +
    at(74, 88, 1, `<g transform="rotate(-6)">${move('sway', 5, 0, photo(166, 176, 'day'))}</g>`) + at(394, 92, 1, `<g transform="rotate(5)">${move('sway', 5.5, -2, photo(166, 176, 'dusk'))}</g>`) + at(216, 116, 1, `<g transform="rotate(-1)">${move('sway', 6, -1, photo(202, 212, 'dawn'))}</g>`) +
    [[150, 82], [318, 92], [476, 82]].map(([x, y]) => rect(x - 4, y - 8, 8, 20, g('gold'), 'rx="2"')).join('') + paddy(60, 388, 1.5) + paddy(100, 392, 1.3, -1) + paddy(560, 390, 1.5, -0.6) + paddy(596, 388, 1.3, -1.6) + sparkle(458, 300, 8) + sparkle(190, 316, 7, -1.3)
  );
}

function impactOutcomes() {
  const base = 316;
  const bars = [
    {x: 132, h: 74, f: 'hillMid'},
    {x: 206, h: 112, f: 'hillNear'},
    {x: 280, h: 92, f: 'lake'},
    {x: 354, h: 148, f: 'hillFront'},
    {x: 428, h: 188, f: 'brand'},
  ];
  const points = bars.map((b) => [b.x + 24, base - b.h - 30]);
  return (
    sky(W, H, 'day') + cloud(84, 44, 0.8) + cloud(500, 52, 0.7, 18, -5) + path('M0 286C160 250 380 290 640 252V400H0z', g('hillFar')) + floor(340) + rect(96, 64, 420, 268, C.night, 'opacity=".08" transform="translate(7 9)"') + rect(96, 64, 420, 268, g('paper')) + rect(96, 64, 420, 6, C.green) +
    [130, 176, 222, 268].map((y) => line(`M118 ${y}H496`, C.dune, 1.2, 'opacity=".7"')).join('') + line(`M118 ${base}H496`, C.forest, 3) +
    bars.map((b, i) => `<g class="grow" style="animation-duration:.8s;animation-delay:${0.15 * i}s">${rect(b.x, base - b.h, 48, b.h, g(b.f)) + rect(b.x, base - b.h, 48, 5, C.white, 'opacity=".3"')}</g>`).join('') +
    drawn(`M${points.map((p) => p.join(' ')).join('L')}`, C.marigold, 5, 1.3, 0.8) + points.map(([x, y], i) => move('pop', 0.4, 0.9 + i * 0.24, circle(x, y, 8, C.white) + circle(x, y, 5, C.clay))).join('') +
    person(560, 362, 1.4, {cloth: C.rose, hat: 'bun', isSari: true, raise: 'left'}) + tree(54, 352, 1.1) + sparkle(484, 88, 8) + sparkle(584, 180, 7, -1.2)
  );
}

function projectsSites() {
  const crane =
    line('M0 0V-190M10 0V-190M0-20L10-40M10-40L0-60M0-60L10-80M10-80L0-100M0-100L10-120M10-120L0-140M0-140L10-160', C.amber, 2.6) + line('M-44-178H128M-44-186L5-212L128-184', C.amber, 3) + rect(-52, -180, 20, 16, C.ink) + rect(-3, -178, 18, 14, g('glass'), `stroke="${C.amber}" stroke-width="2"`) +
    move('float', 3.4, 0, line('M96-178V-122', C.ink, 1.4) + rect(80, -122, 32, 12, C.clay) + line('M84-118H108', C.white, 1.2, 'opacity=".5"'));
  const frame = rect(-52, -56, 104, 56, g('wall')) + [-42, -14, 14].map((x) => rect(x, -44, 20, 26, C.dune) + pane(x + 2, -42, 16, 22)).join('') + rect(-58, -62, 116, 7, C.dune) + [-50, -18, 14, 44].map((x) => rect(x, -98, 6, 36, C.sage)).join('') + rect(-54, -102, 108, 5, C.sage) + line('M-62 0V-104M-62-34H-52M-62-68H-52M62 0V-104M62-34H52M62-68H52', C.amber, 2);
  return (
    sky(W, H) + sun(70, 78, 24) + cloud(150, 46, 0.85) + cloud(400, 40, 0.7, 18, -5) + bird(268, 104, 0.9) + hillsBehind + lawn(314) + sal(34, 342, 1.1) + school(136, 342, 1.18) + tank(244, 338, 1.35) + clinic(326, 342, 1.05) + tree(396, 344, 0.95, {delay: -2}) +
    at(424, 344, 1, crane) + at(514, 344, 1.12, shadow(4, 0, 66, 5) + frame) + path('M0 344H640V400H0z', g('ground')) + path('M0 344H640V349H0z', C.white, 'opacity=".35"') +
    person(438, 378, 1.18, {cloth: C.clay, hat: 'helmet', raise: 'right'}) + person(480, 382, 1.18, {cloth: C.indigo, hat: 'helmet', delay: -0.8}) + rect(546, 366, 44, 12, C.clay) + rect(552, 354, 32, 12, C.brick) + line('M568 354V378M560 366V378', C.dune, 1.2) + bush(612, 384, 1.1) + person(200, 384, 1, {cloth: C.rose, hat: 'bun', isSari: true, delay: -1.4})
  );
}

function reportsFiles() {
  const sheet = (w, h, body) => rect(5, 7, w, h, C.night, 'opacity=".10"') + rect(0, 0, w, h, g('paper'), `stroke="${C.dune}" stroke-width="1.2"`) + body;
  const bars = [[22, 34, 'hillMid'], [54, 56, 'hillNear'], [86, 44, 'lake'], [118, 78, 'brand']].map(([x, h, f], i) => `<g class="grow" style="animation-duration:.8s;animation-delay:${0.3 + i * 0.15}s">${rect(x, 196 - h, 22, h, g(f))}</g>`).join('');
  const pie = circle(0, 0, 40, g('hillMid')) + path('M0 0V-40A40 40 0 0 1 34.6 20z', g('brand')) + path('M0 0L34.6 20A40 40 0 0 1-20 34.6z', C.marigold) + circle(0, 0, 17, C.white);
  return (
    sky(W, H) + cloud(80, 52, 0.8) + cloud(494, 48, 0.8, 18, -6) + path('M0 300C200 262 400 304 640 270V400H0z', g('hillFar')) + floor(342) + shadow(320, 356, 210, 11) +
    at(150, 86, 1, `<g transform="rotate(-7)">${sheet(170, 236, line('M20 30H130M20 48H150M20 66H110', C.sage, 6))}</g>`) + at(206, 74, 1, sheet(170, 252, rect(0, 0, 170, 30, g('brand')) + line('M18 15H92', C.white, 5) + line('M18 52H146M18 70H120', C.sage, 6) + line('M16 198H152', C.forest, 2.4) + bars + line('M18 220H100', C.dune, 6))) +
    at(400, 128, 1, `<g transform="rotate(5)">${sheet(158, 204, line('M18 26H104', C.forest, 6) + at(79, 96, 1, move('sway', 6, 0, pie)) + line('M20 160H72M20 178H116', C.sage, 6))}</g>`) +
    at(556, 316, 1, move('float', 2.6, 0, circle(0, 0, 26, g('gold')) + path('M0-13V7M-9-1L0 9L9-1', 'none', `stroke="${C.white}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`) + line('M-11 14H11', C.white, 4))) + tree(84, 354, 1.1) + sparkle(124, 120, 8) + sparkle(590, 172, 8, -1.3)
  );
}

function schemesSupport() {
  const pump = shadow(4, 0, 34, 4) + rect(-30, -8, 62, 8, C.dune) + rect(-7, -62, 14, 56, g('lake')) + rect(-10, -68, 20, 8, C.deep) + path('M7-50H28V-36H22V-43H7z', C.deep) + move('hail', 1.6, 0, line('M-2-66L-38-84', C.deep, 5)) + move('drip', 1.1, 0, drop(25, -26, 0.7)) + move('drip', 1.1, -0.5, drop(25, -26, 0.6));
  const form = rect(6, 8, 176, 232, C.night, 'opacity=".10"') + rect(0, 0, 176, 232, g('paper'), `stroke="${C.dune}" stroke-width="1.2"`) + rect(0, 0, 176, 36, g('brand')) + line('M18 18H104', C.white, 5) + [62, 92, 122].map((y, i) => drawn(`M20 ${y}l6 7l11-14`, C.green, 3.6, 0.5, 0.4 + i * 0.35) + line(`M50 ${y}H${[148, 132, 152][i]}`, C.sage, 6)).join('') + line('M20 156H150M20 174H110', C.dune, 6) + at(134, 200, 1, circle(0, 0, 20, g('gold')) + path('M-9 0L-3 7L10-7', 'none', `stroke="${C.white}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`) + path('M-10 15L-14 34L-4 28L0 36L4 28L14 34L10 15z', C.clay, 'opacity=".9"'));
  return (
    sky(W, H, 'day') + sun(560, 78, 26) + cloud(300, 46, 0.9) + cloud(60, 40, 0.7, 18, -5) + hillsBehind + lawn(316) + at(74, 80, 1.08, form) + tree(330, 330, 1.05, {delay: -1}) + hut(434, 334, 1.35) + sal(540, 334, 1.2, {delay: -2}) + sal(604, 338, 1, {delay: -1}) +
    path('M0 400C110 372 200 350 330 344S560 334 640 342V400z', g('hillFront')) + at(566, 366, 1.05, pump) + person(500, 374, 1.25, {cloth: C.rose, hat: 'bun', isSari: true}) + person(394, 378, 1.25, {cloth: C.white, trim: C.clay, hat: 'straw', raise: 'right', delay: -0.8}) + person(350, 380, 0.94, {cloth: C.marigold, trim: C.clay, delay: -0.4}) + sparkle(288, 104, 8) + sparkle(300, 240, 6, -1.2)
  );
}

function storiesPeople() {
  return (
    sky(W, H, 'dusk') + sun(318, 132, 40) + cloud(66, 54, 0.9) + cloud(500, 48, 0.8, 18, -5) + bird(170, 116, 1) + bird(206, 130, 0.8, 12, -0.4) + bird(470, 128, 0.9, 14, -3) + hillsBehind + lawn(306) + hut(92, 330, 1.12) + hut(560, 328, 1.05) +
    sal(178, 330, 1.05) + tree(476, 332, 1.25, {isDark: true, delay: -2}) + path('M0 338Q320 312 640 336V400H0z', g('hillFront')) +
    person(196, 374, 1.4, {cloth: C.indigo, delay: -0.3}) + person(244, 378, 1.42, {cloth: C.rose, hat: 'bun', isSari: true, raise: 'left', delay: -0.8}) + person(296, 382, 1.08, {cloth: C.marigold, trim: C.brick, delay: -1.2}) + person(342, 380, 1.5, {cloth: C.white, trim: C.clay, hat: 'straw', raise: 'right'}) +
    person(392, 382, 1.02, {cloth: C.water, trim: C.white, hat: 'bun', skin: C.skinDark, delay: -0.6}) + person(438, 378, 1.42, {cloth: C.green, hat: 'bun', isSari: true, skin: C.skinDark, delay: -1.5}) + paddy(40, 392, 1.5) + paddy(76, 394, 1.3, -1) + paddy(570, 392, 1.5, -0.5) + paddy(606, 394, 1.3, -1.5)
  );
}

export const scenes = {
  'home-fields': homeFields,
  'home-town': homeTown,
  'about-growth': aboutGrowth,
  'about-office': aboutOffice,
  'auth-portal': authPortal,
  'cover-gallery': coverGallery,
  'empty-board': emptyBoard,
  'empty-sprout': emptySprout,
  'gallery-photos': galleryPhotos,
  'impact-outcomes': impactOutcomes,
  'projects-sites': projectsSites,
  'reports-files': reportsFiles,
  'schemes-support': schemesSupport,
  'stories-people': storiesPeople,
};
