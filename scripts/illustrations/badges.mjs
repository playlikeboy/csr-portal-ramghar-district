import {C, at, circle, ellipse, g, line, move, path, rect} from './kit.mjs';

/** 96 x 64 sector badges: a medallion with a gold rim and a ribbon tail. */

const TONES = {
  indigo: ['toneIndigo', '#3E5C9A'],
  rose: ['toneRose', '#D4576B'],
  gold: ['gold', '#D98E1F'],
  leaf: ['hillNear', '#2F8F4E'],
  forest: ['brand', '#1B5E3B'],
  clay: ['roof', '#C8663C'],
  water: ['toneWater', '#2E7F95'],
};

function badge(tone, symbol) {
  const [fill, edge] = TONES[tone];
  const ribbon =
    path('M52 14H84L95 32L84 50H52L63 32z', g(fill)) +
    path('M52 14H84L95 32L84 50H52L63 32z', C.night, 'opacity=".14"') +
    path('M58 18H82L90.5 32H67z', C.white, 'opacity=".16"') +
    move('ripple', 3.2, 0, line('M72 24L77 32L72 40M80 24L85 32L80 40', C.white, 2.2));
  const medal =
    circle(32, 33.5, 29.5, C.night, 'opacity=".12"') +
    circle(32, 32, 29.5, C.white) +
    circle(32, 32, 28, g('gold')) +
    circle(32, 32, 25.5, g(fill)) +
    path('M9 26A24 24 0 0 1 55 26Q32 34 9 26z', C.white, 'opacity=".16"') +
    circle(32, 32, 22.5, 'none', `stroke="${C.white}" stroke-width=".8" stroke-dasharray="1.5 2.5" opacity=".7"`);
  return ribbon + medal + at(32, 32, 1, symbol(edge));
}

const education = () =>
  move(
    'bob', 2.6, 0,
    path('M0-13L18-5L0 3L-18-5z', C.white) + path('M-10 0V8Q0 14 10 8V0L0 4.5z', C.white, 'opacity=".88"') + line('M15-4V7', C.marigold, 1.8) + circle(15, 8.5, 2.4, C.marigold),
  );

const health = (edge) =>
  move('pulse', 1.8, 0, path('M0 14C-20 1-15-13-6.5-13C-2.5-13 0-9.5 0-8C0-9.5 2.5-13 6.5-13C15-13 20 1 0 14z', C.white) + path('M-2.2-7H2.2V-2.2H7V2.2H2.2V7H-2.2V2.2H-7V-2.2H-2.2z', edge));

function livelihood() {
  const grains = [0, 1, 2, 3].map((i) => ellipse(-4.5, -9 + i * 5.5, 2.4, 4, C.white, `transform="rotate(-32 -4.5 ${-9 + i * 5.5})"`) + ellipse(4.5, -9 + i * 5.5, 2.4, 4, C.white, `transform="rotate(32 4.5 ${-9 + i * 5.5})"`)).join('');
  return move('bend', 2.8, 0, line('M0 15V-9', C.white, 2) + ellipse(0, -13, 2.4, 4.2, C.white) + grains);
}

const nature = () =>
  move('sway', 3.4, 0, rect(-1.8, 3, 3.6, 12, C.white, 'rx="1"') + circle(-7, -1, 7.5, C.white) + circle(7, -1, 7.5, C.white) + circle(0, -7.5, 9, C.white)) + line('M-10 15H10', C.white, 2, 'opacity=".7"');

/** Head and shoulders. (x, y) is the middle of the head. */
const bust = (x, y, r, fill = C.white) => circle(x, y, r, fill) + path(`M${x - r * 1.7} ${y + r * 3.3}C${x - r * 1.7} ${y + r * 0.6} ${x + r * 1.7} ${y + r * 0.6} ${x + r * 1.7} ${y + r * 3.3}z`, fill);

const partnership = (edge) =>
  bust(-9, -9, 4.2) + bust(9, -9, 4.2) + move('bob', 1.6, 0, line('M-13 9L-4 9L0 6L4 9L13 9', C.white, 5) + line('M-4 9L0 6L4 9', edge, 1.6)) + line('M-9 15H9', C.marigold, 2.2);

const people = () => bust(-11, -5, 3.6) + bust(11, -5, 3.6) + move('bob', 2.2, 0, circle(0, -8, 6.4, g('toneRose')) + bust(0, -8, 5));

const value = (edge) =>
  move('float', 2.6, 0, path('M-9-12H9L16-3L0 15L-16-3z', C.white) + line('M-16-3H16M-9-12L-5-3L0 14L5-3L9-12M-5-3L0-12L5-3', edge, 1.3)) + move('twinkle', 2.2, 0, path('M13-15Q13-11 17-11Q13-11 13-7Q13-11 9-11Q13-11 13-15z', C.white));

const verified = () =>
  path('M0-15C6-11 11-10 15-10C15 3 10 11 0 16C-10 11-15 3-15-10C-11-10-6-11 0-15z', C.white) + path('M-7 0L-2 6L8-6', 'none', `class="draw" pathLength="1" stroke-dasharray="1" stroke="${C.green}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="animation-duration:.8s;animation-delay:.3s"`);

const water = (edge) =>
  move('float', 2.4, 0, path('M0-16C8-6 11 0 11 5A11 11 0 0 1-11 5C-11 0-8-6 0-16z', C.white) + line('M-5.5 6A5.5 5.5 0 0 0 0 11', edge, 2)) + move('ripple', 2.8, -0.6, line('M-14 17H14', C.white, 1.8));

export const badges = {
  education: () => badge('indigo', education),
  health: () => badge('rose', health),
  livelihood: () => badge('gold', livelihood),
  nature: () => badge('leaf', nature),
  partnership: () => badge('forest', partnership),
  people: () => badge('rose', people),
  value: () => badge('clay', value),
  verified: () => badge('forest', verified),
  water: () => badge('water', water),
};
