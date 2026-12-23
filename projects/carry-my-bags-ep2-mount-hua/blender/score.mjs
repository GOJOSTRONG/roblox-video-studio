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

// For Episode 2 (Option B x A), Timing.json is the single source of truth!
export const score = JSON.parse(fs.readFileSync(out + '/Timing.json', 'utf8').replace(/^\uFEFF/, ''));
export const legacy = score;
