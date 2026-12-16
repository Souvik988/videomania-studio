import { buildReel } from '../kit/build-lib.mjs';
import plan from './plan.mjs';
await buildReel(new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), plan);
