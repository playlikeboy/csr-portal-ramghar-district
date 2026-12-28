/** Writes every illustration to public/illustrations. Run: npm run build:illustrations */
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {badges} from './badges.mjs';
import {covers} from './covers.mjs';
import {cityIcons, natureIcons} from './icons.mjs';
import {wrap} from './kit.mjs';
import {maps} from './map.mjs';
import {scenes} from './scenes.mjs';
import {cityscapes, growthScenes, headerStrips, heroes, washes} from './wide.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/illustrations');

const SETS = [
  {folder: 'scenes', width: 640, height: 400, drawings: {...scenes, ...maps}},
  {folder: 'scenes', width: 1440, height: 560, drawings: heroes},
  {folder: 'covers', width: 640, height: 400, drawings: covers},
  {folder: 'badges', width: 96, height: 64, drawings: badges},
  {folder: 'city', width: 64, height: 64, drawings: cityIcons},
  {folder: 'nature', width: 64, height: 64, drawings: natureIcons},
  {folder: 'city', width: 1440, height: 480, drawings: washes},
  {folder: 'city', width: 1440, height: 160, drawings: headerStrips},
  {folder: 'city', width: 640, height: 420, drawings: cityscapes},
  {folder: 'nature', width: 960, height: 420, drawings: growthScenes},
];

for (const {folder, width, height, drawings} of SETS) {
  await mkdir(path.join(OUT, folder), {recursive: true});
  await Promise.all(Object.entries(drawings).map(([name, draw]) => writeFile(path.join(OUT, folder, `${name}.svg`), wrap(width, height, draw()))));
}
