import {
  C, at, bush, circle, clinic, cloud, drop, ellipse, g, hut, line, move, paddy, path, person, rect, sal, school, shadow, sparkle, tree, turbine,
} from './kit.mjs';

/** 64 x 64 spot icons. City set first, nature set second. */

const patch = (w = 27) => ellipse(32, 58, w, 4.6, g('hillMid')) + ellipse(32, 57.2, w * 0.8, 2.6, C.white, 'opacity=".18"');

const clouds = () => circle(44, 22, 9, g('sun')) + cloud(8, 24, 0.56, 9, 0, g('lake')) + cloud(18, 36, 0.44, 11, -4, C.sky);

function factory() {
  const smoke = [0, -1.1, -2.2].map((d) => move('smoke', 3.3, d, circle(49, 13, 3.6, C.sage))).join('');
  return (
    patch() + smoke + path('M45 16H53L54 40H44z', g('roof')) + rect(45, 19, 8, 3, C.white, 'opacity=".7"') + path('M8 57V34L20 26V34L32 26V34L44 26V34H56V57z', g('wall')) +
    path('M8 34L20 26V29L8 37zM20 34L32 26V29L20 37zM32 34L44 26V29L32 37z', C.forest) + [13, 24, 35].map((x) => rect(x, 41, 7, 6, g('glass'))).join('') + rect(46, 44, 7, 13, C.bark)
  );
}

function gear() {
  const cog = (r, teeth) => Array.from({length: teeth}, (_, i) => rect(-r * 0.16, -r * 1.26, r * 0.32, r * 0.5, 'inherit', `rx="${r * 0.08}" transform="rotate(${(360 / teeth) * i})"`)).join('') + circle(0, 0, r, 'inherit');
  const big = `<g fill="${g('brand')}">${cog(15, 8).replaceAll(' fill="inherit"', '')}</g>`;
  const small = `<g fill="${g('gold')}">${cog(8, 8).replaceAll(' fill="inherit"', '')}</g>`;
  return at(26, 36, 1, move('spin', 14, 0, big, '0 0') + circle(0, 0, 8, C.white) + circle(0, 0, 4.4, C.marigold)) + at(49, 17, 1, move('spin', 7.5, 0, small, '0 0') + circle(0, 0, 3.4, C.white));
}

const handshake = () =>
  move('pulse', 3, 0, circle(32, 31, 25, g('hillFar'))) +
  move(
    'bob', 1.8, 0,
    path('M2 24L14 18L26 25L18 42L6 42z', g('toneIndigo')) + path('M62 24L50 18L38 25L46 42L58 42z', g('brand')) + path('M14 22L20 19L34 25L48 36Q49 41 44 41L38 45Q34 47 31 44L18 39z', C.skin) +
      path('M50 22L44 19L32 21L22 29Q22 34 27 33L34 30L46 40L47 38z', C.skinDark) + line('M28 40L33 44M33 37L38 41', C.bark, 1.3, 'opacity=".6"') + rect(12, 20, 5, 18, C.white, 'opacity=".85" transform="rotate(14 14 29)"') + rect(47, 20, 5, 18, C.white, 'opacity=".85" transform="rotate(-14 50 29)"'),
  ) + sparkle(32, 9, 6) + sparkle(18, 11, 3.5, -1) + sparkle(46, 11, 3.5, -2);

const hospital = () => patch() + at(32, 57, 0.56, clinic(0, 0));

function lightbulb() {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].filter((a) => a !== 180).map((a) => line('M0-25V-21', C.marigold, 2.6, `transform="rotate(${a})"`)).join('');
  return (
    at(32, 26, 1, move('twinkle', 2.6, 0, rays)) + move('pulse', 2.6, 0, circle(32, 26, 21, g('glow'), 'opacity=".9"')) + path('M32 10A16 16 0 0 0 23 39Q25 41 25 45H39Q39 41 41 39A16 16 0 0 0 32 10z', g('gold')) + path('M22 25A10 10 0 0 1 30 15', 'none', `stroke="${C.white}" stroke-width="2.6" stroke-linecap="round" opacity=".8"`) +
    line('M27 30L30 26L34 30L37 26M32 31V44', C.brick, 1.6) + rect(25, 46, 14, 3.6, C.deep, 'rx="1.8"') + rect(26, 50.5, 12, 3.6, C.deep, 'rx="1.8"') + rect(28.5, 55, 7, 3, C.ink, 'rx="1.5"')
  );
}

const paperPlane = () =>
  line('M4 54Q16 44 20 50T34 42', C.marigold, 2, 'stroke-dasharray="1 4.5"') +
  move('float', 2.4, 0, path('M60 8L6 28L23 35z', g('hillMid')) + path('M60 8L23 35L27 52z', g('brand')) + path('M60 8L27 52L34 41z', C.night) + path('M60 8L34 41L48 48z', g('hillNear')) + line('M58 9.5L24 34', C.white, 0.9, 'opacity=".6"')) + sparkle(50, 56, 3.5, -1);

const schoolIcon = () => patch() + at(32, 57, 0.46, school(0, 0));

const family = () =>
  patch() + person(17, 57, 0.76, {cloth: C.indigo}) + person(47, 57, 0.74, {cloth: C.rose, hat: 'bun', isSari: true, delay: -0.8}) + person(32, 59, 0.52, {cloth: C.marigold, trim: C.brick, raise: 'right', delay: -1.4});

const farmer = () => patch() + paddy(11, 57, 0.92) + paddy(54, 57, 0.92, -1.2) + person(32, 58, 0.86, {cloth: C.white, trim: C.clay, hat: 'straw', raise: 'right'});

const houses = () => patch(29) + tree(50, 46, 0.42, {isDark: true}) + at(43, 52, 0.4, hut(0, 0, 1, {isMud: false})) + hut(26, 58, 0.58);

function tractor() {
  const wheel = (x, y, r, seconds) =>
    at(x, y, 1, circle(0, 0, r, C.ink) + move('spin', seconds, 0, [0, 60, 120].map((a) => line(`M0 ${-r * 0.55}V${r * 0.55}`, C.brick, 1.3, `transform="rotate(${a})"`)).join('') + circle(0, 0, r * 0.55, 'none', `stroke="${C.marigold}" stroke-width="2.2"`), '0 0') + circle(0, 0, r * 0.18, C.marigold));
  return (
    patch(29) + move('smoke', 2.6, 0, circle(47, 14, 2.6, C.sage)) + move('smoke', 2.6, -1.3, circle(47, 14, 2.6, C.sage)) +
    move('bob', 0.5, 0, rect(45.5, 16, 3, 14, C.ink) + path('M16 14H36V17H34V32H18V17H16z', C.forest) + rect(20, 18, 12, 11, g('glass')) + path('M14 31H52Q56 31 56 36V46H14z', g('roof')) + line('M40 36H52M40 40H52', C.white, 1.3, 'opacity=".6"')) + wheel(20, 46, 12, 3) + wheel(49, 50, 8, 2)
  );
}

const trees = () => patch(29) + sal(14, 56, 0.68, {delay: -2}) + tree(46, 57, 0.58, {isDark: true, delay: -1}) + tree(30, 58, 0.72);

const waterPump = () =>
  patch() + rect(12, 50, 34, 7, g('wall')) + rect(12, 50, 34, 2, C.dune) + rect(22, 18, 10, 33, g('toneWater')) + rect(20, 14, 14, 6, C.deep, 'rx="1"') + path('M32 22H46V30H42V26H32z', C.deep) + move('hail', 1.7, 0, line('M27 14L8 5', C.deep, 3.6)) + move('drip', 1.2, 0, drop(44, 36, 0.62)) + move('drip', 1.2, -0.6, drop(44, 36, 0.5));

const wheat = () => patch() + paddy(17, 57, 1.3, -1) + paddy(47, 57, 1.3, -2) + paddy(32, 58, 1.65);

const windTurbine = () => patch() + bush(48, 57, 0.6) + `<g style="filter:drop-shadow(0 0 .6px ${C.forest})">${turbine(30, 57, 0.6, 6)}</g>` + shadow(30, 57, 6, 1.4);

export const cityIcons = {clouds, factory, gear, handshake, hospital, lightbulb, 'paper-plane': paperPlane, school: schoolIcon};
export const natureIcons = {family, farmer, houses, tractor, trees, 'water-pump': waterPump, wheat, 'wind-turbine': windTurbine};
