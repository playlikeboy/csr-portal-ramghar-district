import {
  C, at, bird, bush, circle, clinic, cloud, drop, ellipse, g, hut, line, move, paddy, path, person, rect, ripples, sal, school, shadow, sky, sparkle, sun, tank, tree,
} from './kit.mjs';

/**
 * 640 x 400 covers, one per theme, shown where a project, story or gallery item has no photo.
 * They also fill the wide home banner, which keeps only the middle band, so the subject sits between y 100 and 310.
 */

const W = 640;
const H = 400;

const ridge = path('M0 176L92 112L168 168L286 86L392 172L486 118L640 196V400H0z', g('hillFar')) + path('M0 222C100 178 210 214 320 200S540 172 640 214V400H0z', g('hillMid'));
const meadow = (y) => path(`M0 ${y}C150 ${y - 22} 300 ${y + 4} 420 ${y - 6}S600 ${y - 14} 640 ${y - 8}V400H0z`, g('hillNear'));
const foreground = (y) => path(`M0 ${y}C170 ${y - 18} 330 ${y + 10} 640 ${y - 10}V400H0z`, g('hillFront'));
const skyline = (id = 'dawn') => sky(W, H, id) + cloud(70, 58, 0.9, 16) + cloud(468, 48, 0.8, 19, -6) + bird(214, 92, 1, 13) + bird(248, 104, 0.8, 13, -0.4) + ridge;

/** Woven basket heaped with produce. */
const basket = (x, y, scale, fill) =>
  at(x, y, scale, [-9, 0, 9].map((dx) => circle(dx, -14, 6, fill)).join('') + circle(-4, -19, 5.4, fill) + circle(5, -19, 5.4, fill) + path('M-18-12H18L13 0H-13z', g('gold')) + line('M-16-8H16M-14.5-4H14.5', C.bark, 1, 'opacity=".45"'));

const sapling = (x, y, scale, delay = 0) =>
  at(x, y, scale, ellipse(0, 1, 11, 3, C.bark) + move('sway', 3.6, delay, line('M0 0V-20', C.green, 2.4) + path('M0-10C4-20 14-21 18-19C16-11 8-7 0-10z', g('canopy')) + path('M0-15C-4-25-14-26-18-24C-16-16-8-12 0-15z', g('canopyDark'))));

const pot = (x, y, scale = 1) => at(x, y, scale, ellipse(0, -8, 9, 8.5, g('roof')) + rect(-5, -19, 10, 4, C.brick, 'rx="1.5"') + line('M-7-8H7', C.marigold, 1.4, 'opacity=".8"'));

function education() {
  return (
    skyline('day') + sun(556, 96, 26) + meadow(292) + sal(76, 304, 1.25) + sal(118, 308, 1, {delay: -2}) + tree(520, 306, 1.35, {isDark: true, delay: -1}) + tree(572, 310, 1.05, {delay: -2.6}) +
    school(316, 308, 2.05) + path('M290 308H342L404 400H228z', C.sand) + bush(196, 314, 1) + bush(438, 314, 1) + foreground(372) +
    person(206, 352, 1.12, {cloth: C.white, trim: C.indigo, hat: 'bun', raise: 'right'}) + person(248, 358, 1.05, {cloth: C.white, trim: C.indigo, skin: C.skinDark, delay: -0.7}) +
    person(408, 358, 1.4, {cloth: C.rose, hat: 'bun', isSari: true, delay: -1.2}) + person(450, 356, 1.08, {cloth: C.white, trim: C.indigo, delay: -1.6})
  );
}

function health() {
  const van = at(
    176, 338, 1.35,
    shadow(0, 1, 40, 3.6) + path('M-38-6V-40H14L32-24V-6z', C.white) + rect(-38, -20, 70, 5, C.clay) + path('M15-36L28-24H15z', g('glass')) + rect(-4, -36, 13, 12, g('glass')) + path('M-26-37H-20V-32H-15V-27H-20V-22H-26V-27H-31V-32H-26z', C.clay) +
      move('twinkle', 1.4, 0, rect(-2, -45, 10, 5, C.indigo, 'rx="2"')) + circle(-22, -5, 7, C.ink) + circle(-22, -5, 2.8, C.dune) + circle(19, -5, 7, C.ink) + circle(19, -5, 2.8, C.dune),
  );
  return (
    skyline('day') + sun(96, 100, 26) + meadow(296) + tree(66, 312, 1.3, {isDark: true}) + sal(540, 308, 1.3, {delay: -2}) + sal(586, 312, 1.05, {delay: -1}) + clinic(350, 312, 1.95) + path('M328 312H372L430 400H270z', C.sand) + bush(246, 318, 1) + bush(456, 318, 1.1) + foreground(376) + van +
    person(430, 358, 1.36, {cloth: C.white, trim: C.deep, hat: 'bun'}) + person(474, 360, 1.32, {cloth: C.marigold, trim: C.brick, hat: 'bun', isSari: true, delay: -0.8}) + person(508, 362, 0.92, {cloth: C.indigo, delay: -1.5}) + sparkle(438, 124, 8) + sparkle(258, 140, 6, -1.2)
  );
}

function water() {
  const pump =
    shadow(4, 0, 34, 4) + rect(-30, -8, 62, 8, C.dune) + rect(-7, -62, 14, 56, g('toneIndigo')) + rect(-10, -68, 20, 8, C.indigo) + path('M7-50H28V-36H22V-43H7z', C.indigo) + move('hail', 1.6, 0, line('M-2-66L-38-84', C.indigo, 5)) + move('drip', 1.1, 0, drop(25, -26, 0.8));
  const steps = [0, 1, 2].map((i) => rect(18 - i * 6, 262 + i * 12, 128 + i * 14, 13, i % 2 ? C.dune : C.sand)).join('');
  return (
    skyline() + sun(520, 92, 28) + meadow(250) + sal(560, 254, 1.15) + sal(600, 258, 0.95, {delay: -2}) + tank(498, 256, 1.3) + hut(80, 256, 1.05) + tree(150, 254, 0.95, {isDark: true, delay: -1}) +
    path('M96 268C190 236 430 238 560 262C640 280 640 330 560 344C420 364 180 362 104 334C56 316 52 284 96 268z', C.sand) + path('M118 274C206 248 420 248 540 270C606 284 604 320 540 332C410 350 196 348 128 326C86 312 82 286 118 274z', g('lake')) +
    ripples([[210, 280, 80], [330, 268, 96], [430, 296, 74], [250, 312, 110], [390, 324, 60]]) + steps + foreground(368) + [30, 62, 600].map((x, i) => paddy(x, 392, 1.4, -i * 0.6)).join('') +
    at(424, 356, 1.45, pump) + pot(462, 356, 1.25) + person(514, 362, 1.46, {cloth: C.rose, hat: 'bun', isSari: true}) + person(330, 360, 1.36, {cloth: C.indigo, raise: 'right', delay: -0.8}) + pot(228, 358, 1.3)
  );
}

function nature() {
  return (
    skyline('dusk') + sun(318, 124, 34) + meadow(262) + path('M210 268C290 248 420 250 470 268C430 288 260 290 210 268z', g('lake')) + ripples([[270, 266, 60], [350, 272, 70]]) +
    [40, 84, 126, 166].map((x, i) => sal(x, 296 - (i % 2) * 14, 1.5 - i * 0.16, {delay: -i * 1.1})).join('') + [604, 560, 518].map((x, i) => tree(x, 296 - (i % 2) * 12, 1.5 - i * 0.2, {isDark: i % 2 === 0, delay: -i * 1.4})).join('') +
    foreground(338) + sapling(258, 356, 1.5) + sapling(394, 352, 1.35, -1) + sapling(470, 376, 1.6, -2) + sapling(150, 380, 1.6, -0.6) +
    person(300, 360, 1.4, {cloth: C.white, trim: C.clay, hat: 'straw'}) + person(352, 362, 1.4, {cloth: C.marigold, trim: C.brick, hat: 'bun', isSari: true, delay: -0.9}) + bird(420, 88, 1, 15, -4)
  );
}

function livelihood() {
  const stripes = Array.from({length: 8}, (_, i) => path(`M${-96 + i * 24}-140H${-72 + i * 24}V-122A12 12 0 0 1 ${-96 + i * 24}-122z`, i % 2 ? C.white : C.clay)).join('');
  const stall =
    shadow(4, 0, 108, 7) + rect(-88, -128, 6, 128, C.bark) + rect(82, -128, 6, 128, C.bark) + path('M-96-140L-82-162H82L96-140z', C.brick) + stripes + rect(-92, -40, 184, 40, g('wallMud')) + rect(-96, -46, 192, 8, C.bark) +
    [-64, -21, 22, 65].map((x, i) => basket(x, -46, 1.1, [C.clay, C.leaf, C.rose, C.marigold][i])).join('');
  return (
    skyline() + sun(100, 96, 28) + meadow(290) + hut(84, 306, 1.25) + tree(156, 306, 1.1, {delay: -1}) + sal(592, 306, 1.35, {delay: -2}) + tree(536, 306, 1.2, {isDark: true, delay: -2.4}) +
    person(296, 296, 1.42, {cloth: C.rose, hat: 'bun', isSari: true}) + person(372, 296, 1.42, {cloth: C.green, trim: C.marigold, hat: 'bun', isSari: true, skin: C.skinDark, delay: -1.1}) + at(334, 332, 1.2, stall) + foreground(366) +
    [28, 62, 96, 130].map((x, i) => paddy(x, 390 - (i % 2) * 8, 1.5, -i * 0.5)).join('') + person(486, 366, 1.46, {cloth: C.white, trim: C.clay, hat: 'straw', raise: 'left', delay: -0.5}) + basket(530, 372, 1.3, C.marigold) + paddy(600, 390, 1.5, -1.4)
  );
}

function people() {
  const seats = [
    {x: 168, y: 340, look: {cloth: C.rose, hat: 'bun', isSari: true}},
    {x: 222, y: 352, look: {cloth: C.marigold, trim: C.brick, hat: 'bun', isSari: true, skin: C.skinDark, delay: -0.6}},
    {x: 278, y: 358, look: {cloth: C.indigo, delay: -1.2}},
    {x: 366, y: 358, look: {cloth: C.water, trim: C.white, hat: 'bun', isSari: true, delay: -0.4}},
    {x: 422, y: 352, look: {cloth: C.white, trim: C.clay, hat: 'straw', skin: C.skinDark, delay: -1.7}},
    {x: 476, y: 340, look: {cloth: C.green, hat: 'bun', isSari: true, raise: 'left', delay: -0.9}},
  ];
  return (
    skyline('dusk') + sun(540, 100, 30) + meadow(284) + hut(92, 300, 1.25) + hut(560, 298, 1.15, {isMud: false}) + tree(320, 312, 2.9, {isDark: true, seconds: 7}) + path('M250 312C270 300 372 300 392 312L384 324H258z', C.dune) +
    path('M0 330C170 306 470 306 640 328V400H0z', g('hillFront')) + seats.map(({x, y, look}) => person(x, y, 1.42, look)).join('') + [34, 74, 566, 606].map((x, i) => paddy(x, 390, 1.45, -i * 0.7)).join('')
  );
}

function village() {
  const lamp = (x, y, scale) => at(x, y, scale, shadow(1, 0, 8, 1.8) + rect(-1.4, -74, 2.8, 74, C.deep) + line('M0-70H15', C.deep, 2.4) + path('M-12-80L10-86L12-80L-10-74z', C.indigo) + move('pulse', 3, 0, circle(16, -65, 8, g('glow'))) + rect(10, -70, 11, 3.4, C.marigold));
  return (
    skyline() + sun(326, 108, 30) + meadow(282) + path('M300 250C316 280 250 320 170 400H420C400 330 348 286 330 250z', C.sand) + path('M311 262C316 290 296 330 280 400H306C314 336 326 290 318 262z', C.white, 'opacity=".5"') +
    hut(108, 304, 1.5) + hut(212, 280, 0.95, {isMud: false}) + hut(536, 304, 1.5, {isMud: false}) + hut(430, 280, 0.95) + tree(44, 312, 1.25, {isDark: true}) + tree(610, 310, 1.2, {delay: -2}) + sal(262, 276, 0.8, {delay: -1}) + sal(388, 276, 0.8, {delay: -3}) +
    tank(484, 278, 1.1) + lamp(178, 322, 1.25) + lamp(438, 322, 1.25) + bush(70, 322, 1.1) + bush(588, 322, 1.1) + person(246, 366, 1.4, {cloth: C.indigo}) + person(290, 372, 1, {cloth: C.marigold, trim: C.brick, raise: 'right', delay: -1}) + person(372, 368, 1.4, {cloth: C.rose, hat: 'bun', isSari: true, delay: -0.6})
  );
}

export const covers = {education, health, water, nature, livelihood, people, village};
