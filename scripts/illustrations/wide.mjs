import {
  C, at, bird, bush, circle, clinic, cloud, ellipse, furrows, g, hut, line, move, paddy, path, person, rect, ripples, sal, school, shadow, sky, sparkle, sun, tank, tree, turbine,
} from './kit.mjs';

/** Wide drawings: the landing hero, the page backdrop and two strips. */

/** Temple with a curved spire, as at Rajrappa. (x, y) is the middle of the base. */
function temple(x, y, scale = 1) {
  const spire = (cx, w, h, base) => path(`M${cx - w} ${base}C${cx - w} ${base - h * 0.55} ${cx - w * 0.45} ${base - h * 0.9} ${cx} ${base - h}C${cx + w * 0.45} ${base - h * 0.9} ${cx + w} ${base - h * 0.55} ${cx + w} ${base}z`, g('wall'));
  const bands = [0.2, 0.4, 0.6].map((t) => line(`M${-20 + t * 9} ${-34 - t * 72}Q0 ${-30 - t * 72} ${20 - t * 9} ${-34 - t * 72}`, C.dune, 1.6)).join('');
  const body =
    shadow(4, 0, 58, 5) + rect(-52, -6, 104, 6, C.dune) + rect(-46, -12, 92, 6, C.sand) + rect(-40, -34, 80, 22, g('wall')) + spire(-31, 9, 34, -34) + spire(31, 9, 34, -34) + spire(0, 21, 82, -34) + bands +
    circle(0, -118, 3.4, g('gold')) + line('M0-120V-142', C.bark, 1.6) + at(1, -141, 1, move('wave', 1.5, 0, path('M0 0L18 5L0 11z', C.clay))) + path('M-7-12V-24Q0-32 7-24V-12z', C.brick) + [-30, 22].map((wx) => path(`M${wx}-14V-23Q${wx + 4}-28 ${wx + 8}-23V-14z`, C.clay)).join('') + line('M-40-34H40', C.clay, 2.4);
  return at(x, y, scale, body);
}

const boat = (x, y, scale, delay) =>
  at(x, y, scale, move('drift', 9, delay, path('M-26-4Q0 4 26-4L18 6H-18z', C.bark) + line('M-24-3Q0 5 24-3', C.dune, 1.4) + at(-2, -1, 0.62, person(0, 0, 1, {cloth: C.clay, hat: 'straw'})) + line('M6-20L20 8', C.bark, 1.6)));

/** Patratu valley at sunrise: ghat road, lake, temple, village and fields. The left third stays calm for text. */
function heroValley() {
  const ghat = 'M980 300C1060 292 1110 280 1064 266C1010 250 1090 238 1132 230C1176 220 1096 208 1130 196C1160 186 1190 184 1212 170';
  const land = [
    path('M0 250C120 190 220 214 330 232C470 150 600 176 720 220C850 118 960 128 1060 178C1170 108 1310 122 1440 176V560H0z', g('hillFar'), 'opacity=".75"'),
    path('M0 300C180 240 330 262 520 282C700 220 850 236 960 258C1040 170 1180 140 1290 190C1350 214 1400 218 1440 212V560H0z', g('hillMid')),
    line(ghat, C.white, 7, 'opacity=".9"') + line(ghat, C.dune, 1.4, 'stroke-dasharray="7 7"'),
    path('M0 340C220 296 420 322 640 330S1100 296 1440 312V560H0z', g('hillNear')),
    path('M560 350C680 330 900 332 1040 344C1120 352 1090 384 980 392C840 402 640 398 570 380C530 370 520 358 560 350z', g('lake')),
    ripples([[600, 360, 70], [720, 374, 90], [850, 356, 60], [930, 378, 80], [660, 386, 50]]),
    path('M0 408C260 372 520 408 780 414S1220 384 1440 392V560H0z', g('hillFront')),
    furrows(['M0 432C260 396 520 430 780 438S1220 408 1440 416', 'M0 462C260 426 520 458 780 466S1220 436 1440 446', 'M0 496C260 460 520 490 780 498S1220 468 1440 480'], C.leaf, 0.35),
  ].join('');
  const village =
    temple(1010, 338, 0.98) + [882, 908, 936].map((x, i) => sal(x, 336 + i * 2, 0.8 + i * 0.08, {delay: -i})).join('') + school(1200, 392, 1.02) + tank(1304, 384, 1.2) + clinic(1376, 398, 0.92) + tree(1108, 390, 1.1, {delay: -1.5}) + tree(1270, 398, 0.9, {isDark: true, delay: -3}) + hut(1050, 412, 1) + hut(722, 416, 0.9) + tree(668, 418, 1, {isDark: true, delay: -2}) + bush(780, 420, 1.1) + bush(1120, 414, 1);
  const people =
    person(872, 482, 1.42, {cloth: C.white, trim: C.clay, hat: 'straw', raise: 'left'}) + person(926, 486, 1.4, {cloth: C.rose, hat: 'bun', isSari: true, delay: -1}) + person(978, 490, 1.02, {cloth: C.marigold, trim: C.brick, delay: -0.5}) + person(1236, 480, 1.36, {cloth: C.indigo, delay: -1.6}) + person(1288, 484, 1.36, {cloth: C.green, hat: 'bun', isSari: true, skin: C.skinDark, delay: -0.3});
  const crop = [...Array.from({length: 13}, (_, i) => [640 + i * 62, 548 - (i % 2) * 14]), ...Array.from({length: 7}, (_, i) => [40 + i * 84, 552 - (i % 2) * 12])].map(([x, y], i) => paddy(x, y, 1.7, -(i % 7) * 0.45)).join('');
  return (
    sky(1440, 310, 'heroSky') + sun(806, 142, 46) + cloud(610, 60, 1.2, 20) + cloud(960, 40, 1, 24, -8) + cloud(1230, 78, 1.1, 18, -4) + cloud(250, 90, 0.9, 22, -11) + [[690, 150, 1.2, 0], [728, 168, 0.9, -0.4], [1080, 96, 1, -3], [1120, 112, 0.8, -3.5]].map(([x, y, k, d]) => bird(x, y, k, 13, d)).join('') +
    land + turbine(1330, 214, 1.05, 10) + turbine(1392, 220, 0.85, 8) + boat(770, 376, 1, 0) + boat(640, 364, 0.7, -4) + village + people + crop + sparkle(1010, 180, 7)
  );
}

/** Backdrop behind page content. Transparent above the hills and low in contrast, so it works on light and dark. */
function backgroundWash() {
  const ridge = (d, opacity) => path(d, g('washHill'), `opacity="${opacity}"`);
  const row = Array.from({length: 11}, (_, i) => `<g opacity=".16">${i % 3 === 1 ? tree(70 + i * 132, 330 + (i % 2) * 14, 1.3, {delay: -i}) : sal(70 + i * 132, 326 + (i % 4) * 7, 1.1, {delay: -i})}</g>`).join('');
  return (
    `<g opacity=".5">${cloud(120, 90, 1.4, 26)}${cloud(1130, 60, 1.6, 30, -9)}</g>` + ridge('M0 250C160 170 330 200 470 226C640 130 820 150 980 214C1140 150 1300 160 1440 200V480H0z', 0.1) + ridge('M0 316C220 252 420 292 640 306S1120 250 1440 288V480H0z', 0.16) + row + ridge('M0 372C260 330 560 366 820 374S1240 340 1440 352V480H0z', 0.22)
  );
}

/** Low hills behind a page heading. The left half stays almost empty, because the heading sits there. */
function headerStrip() {
  const trees = [760, 812, 1010, 1064, 1210, 1330, 1392].map((x, i) => (i % 3 === 1 ? tree(x, 150 - (i % 2) * 4, 0.92, {delay: -i}) : sal(x, 148 - (i % 2) * 5, 0.95, {delay: -i}))).join('');
  return (
    path('M360 160C560 118 700 84 900 74C1080 40 1280 48 1440 84V160z', g('washHill'), 'opacity=".22"') + path('M520 160C720 134 900 116 1100 112S1340 108 1440 118V160z', g('washHill'), 'opacity=".34"') +
    `<g opacity=".42">${trees}${hut(900, 150, 0.8)}${turbine(1140, 128, 0.9, 11)}</g>` + bird(980, 40, 0.9, 13) + bird(1012, 52, 0.7, 13, -0.4)
  );
}

function cityscape() {
  return at(0, 0, 1, sky(640, 420, 'day') + sun(520, 84, 28) + cloud(90, 60, 1) + cloud(330, 44, 0.8, 18, -5) + path('M0 262C150 190 330 220 460 236S600 214 640 206V420H0z', g('hillFar')) + path('M0 316C180 286 420 306 640 290V420H0z', g('hillNear')) + tank(70, 336, 1.3) + school(190, 340, 1.1) + tree(292, 342, 1.1) + clinic(372, 342, 1.2) + hut(500, 342, 1.2, {isMud: false}) + sal(588, 344, 1.2, {delay: -2}) + path('M0 344H640V420H0z', g('road')) + line('M0 382H640', C.sand, 2.6, 'stroke-dasharray="24 18"') + move('drive', 10, 0, at(320, 376, 1.1, path('M-26-34H14Q24-32 27-14V-6H-26z', g('roofGreen')) + rect(-26, -40, 42, 7, C.marigold, 'rx="3"') + rect(-20, -31, 14, 13, g('glass')) + rect(-2, -31, 14, 13, g('glass')) + circle(-15, -4, 6, C.ink) + circle(17, -4, 6, C.ink))));
}

function growthScene() {
  const steps = [0, 1, 2, 3, 4].map((i) => {
    const x = 130 + i * 176;
    const scale = 0.55 + i * 0.32;
    return i === 0 ? at(x, 352, 1, move('sway', 3, 0, line('M0 0V-18', C.green, 3) + ellipse(-6, -18, 7, 3.6, g('canopy'), 'transform="rotate(28 -6 -18)"') + ellipse(6, -20, 7, 3.6, g('canopyDark'), 'transform="rotate(-28 6 -20)"'))) : tree(x, 352 - i * 3, scale, {delay: -i});
  });
  return sky(960, 420) + sun(110, 90, 32) + cloud(260, 56, 1) + cloud(700, 46, 1.1, 20, -7) + path('M0 290C220 220 500 256 700 236S900 210 960 216V420H0z', g('hillFar')) + path('M0 344C260 320 620 336 960 322V420H0z', g('hillNear')) + steps.join('') + person(590, 372, 1.5, {cloth: C.rose, hat: 'bun', isSari: true, raise: 'left'}) + person(420, 374, 1.4, {cloth: C.white, trim: C.clay, hat: 'straw', delay: -1}) + [30, 74, 118, 860, 904, 944].map((x, i) => paddy(x, 410, 1.6, -i * 0.5)).join('');
}

export const heroes = {'hero-valley': heroValley};
export const washes = {'background-wash': backgroundWash};
export const headerStrips = {'header-strip': headerStrip};
export const cityscapes = {cityscape};
export const growthScenes = {'growth-scene': growthScene};
