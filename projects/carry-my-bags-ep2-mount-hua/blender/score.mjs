import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
export const ep = Number(process.argv[2] || 2);
if (![2, 3].includes(ep)) throw Error('Choose episode 2 or 3');
export const hua = ep === 2;
export const source = '../../carry-my-bags-ep' + (ep - 1);
export const out = hua ? '.' : '../../carry-my-bags-ep3-red-gate/blender';
fs.mkdirSync(out + '/cache', { recursive: true });
fs.mkdirSync('cache', { recursive: true });

// Timing.json is the single source of truth; expose .segments & .keywords for ep2/ep3 webgl masters.
export const score = JSON.parse(fs.readFileSync(out + '/Timing.json', 'utf8').replace(/^\uFEFF/, ''));
export const legacy = {
  ...score,
  segments: [...(score.segments || score.script || [])],
  keywords: score.keywords || { crimson: 11.5, goblin: 29.0, cracked: 53.0, snapped: 103.0, crown: 151.12 },
};
