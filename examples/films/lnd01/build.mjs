import { buildReel } from '../kit/build-lib.mjs';
import plan from './plan.mjs';
const dir = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
await buildReel(dir, plan);
