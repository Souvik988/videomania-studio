// @ts-check
/**
 * A narrated reel from a script and its voice (ElevenLabs word timings): every beat timed to the words that say it,
 * each beat drawn as a motion-graphics scene (src/scenes.mjs), the person's mascot acting each line on top
 * (src/mascot.mjs), word captions, a sound-design pass (a whoosh into every scene, a boom on the hook, pops and
 * counter ticks) and a low music bed. Writes film.html + cards/ + captions/ into the project; OpsGen renders it.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { scenePage, PALETTES } from './scenes.mjs';
import { mascotClip } from './mascot.mjs';

const r3 = (/** @type {number} */ x) => Math.round(x * 1000) / 1000;
const esc = (/** @type {unknown} */ s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));
const SFX_DIR = () => join(process.env.OPSGEN_HOME || join(homedir(), '.opsgen'), 'user-library', 'videomania', 'sfx');

/** The spoken segments of a script, in order, each with its scene(s). @param {any} s */
export function segmentsOf(s) {
  /** @type {{ say: string, scenes: any[], onScreen?: string, kind: string }[]} */
  const out = [];
  const scenesOf = (/** @type {any} */ b) => (Array.isArray(b?.scenes) ? b.scenes : b?.scene ? [b.scene] : []).filter((x) => x && typeof x === 'object');
  if (s.hook?.line) out.push({ say: s.hook.line, scenes: scenesOf(s.hook), onScreen: s.hook.onScreen, kind: 'hook' });
  for (const b of s.beats ?? []) if (b?.say) out.push({ say: b.say, scenes: scenesOf(b), onScreen: b.onScreen, kind: String(b.purpose ?? 'beat') });
  if (s.cta) out.push({ say: s.cta, scenes: scenesOf({ scene: s.ctaScene }), onScreen: s.ctaOnScreen ?? 'COMMENT KARO', kind: 'cta' });
  return out;
}

/**
 * Time each segment by the voice's words: the n-th segment starts at the word where its text starts.
 * @param {{ say: string }[]} segs @param {{ w: string, t0: number, t1: number }[]} words @param {number} length
 */
export function timeSegments(segs, words, length) {
  const counts = segs.map((g) => g.say.trim().split(/\s+/).filter(Boolean).length);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  let k = 0;
  return segs.map((g, i) => {
    const idx = Math.min(words.length - 1, Math.round((k / total) * words.length));
    k += counts[i];
    const t0 = i === 0 ? 0 : (words[idx]?.t0 ?? (k / total) * length);
    return { ...g, t0: r3(t0) };
  }).map((g, i, all) => ({ ...g, t1: r3(i + 1 < all.length ? all[i + 1].t0 : length) }));
}

/** A dark pulse bed, made once per palette (ffmpeg, no samples: nothing to license). @param {string} out @param {number} sec @param {number} key */
export function musicBed(out, sec, key = 0) {
  if (existsSync(out)) return out;
  const f = [55, 58.27, 61.74, 49, 51.91][key % 5];
  const bpm = 96 + (key % 3) * 8, beat = 60 / bpm;
  const expr = `0.32*sin(2*PI*${f}*t)*exp(-6*mod(t,${r3(beat)}))+0.10*sin(2*PI*${r3(f * 2)}*t)*(0.6+0.4*sin(2*PI*t/${r3(beat * 8)}))+0.05*sin(2*PI*${r3(f * 3)}*t+sin(2*PI*0.25*t))`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc=${expr.replace(/,/g, '\\,')}:s=44100:d=${Math.ceil(sec)}`, '-af', 'lowpass=f=900,afade=t=in:d=1.5,volume=0.9', '-c:a', 'libmp3lame', '-b:a', '160k', out]);
  return out;
}

/** A WebVTT of the words, two or three words a card. @param {{ w: string, t0: number, t1: number }[]} words */
function vtt(words) {
  const t = (/** @type {number} */ s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
  const cues = [];
  for (let i = 0; i < words.length;) {
    const n = words[i].w.length > 9 ? 2 : 3;
    const g = words.slice(i, i + n); i += n;
    cues.push(`${t(g[0].t0)} --> ${t(g[g.length - 1].t1 + 0.05)}\n${g.map((w, k) => `${k ? `<${t(w.t0)}>` : ''}${w.w.replace(/[<>&]/g, '')}`).join(' ')}`);
  }
  return `WEBVTT\n\nSTYLE\n::cue { font-family: 'Poppins','Inter','Arial Black',sans-serif; font-weight: 900; font-size: 5.6cqmin; color: #fff; background: transparent; text-shadow: 0 .5cqmin 0 #000, 0 0 2cqmin rgba(0,0,0,.9); }\n::cue(:future) { opacity: .45; }\n\n${cues.join('\n\n')}\n`;
}

/**
 * Build the reel into a project folder.
 * @param {{ dir: string, script: any, words: { w: string, s?: number, e?: number, t0?: number, t1?: number }[], voice: string, length: number,
 *   palette?: string, mascot?: string | null, pictures?: string[], clips?: (string | null)[], screens?: string[], stage?: { w: number, h: number }, title?: string }} o
 *   voice / pictures / screens: paths relative to the project
 */
export function buildReel(o) {
  const stage = o.stage ?? { w: 1080, h: 1920 };
  const palettes = Object.keys(PALETTES);
  const palette = o.palette && PALETTES[/** @type {keyof PALETTES} */ (o.palette)] ? o.palette : palettes[Math.abs(hash(o.script.topic ?? '')) % palettes.length];
  const words = o.words.map((w) => ({ w: String(w.w), t0: Number(w.t0 ?? w.s), t1: Number(w.t1 ?? w.e) })).filter((w) => w.w && Number.isFinite(w.t0));
  const length = r3(o.length);
  const segs = timeSegments(segmentsOf(o.script), words, length);
  mkdirSync(join(o.dir, 'cards'), { recursive: true });
  mkdirSync(join(o.dir, 'captions'), { recursive: true });
  const pics = [...(o.pictures ?? [])], screens = [...(o.screens ?? [])];
  let picN = 0, screenN = 0;
  const clips = [...(o.clips ?? [])];
  /** @type {{ t0: number, t1: number, page: string, type: string, clip?: string, clipLen?: number }[]} */
  const shots = [];
  segs.forEach((g, i) => {
    let scenes = g.scenes.length ? g.scenes : [{ type: 'kinetic', text: g.onScreen || g.say.split(/\s+/).slice(0, 6).join(' ') }];
    /* long beats get a second picture: something new every few seconds */
    const len = g.t1 - g.t0;
    if (scenes.length === 1 && len > 7.5 && g.onScreen) scenes = [...scenes, { type: 'kinetic', text: g.onScreen, pill: scenes[0].pill }];
    if (scenes.length === 1 && len > 11) scenes = [...scenes, { type: 'quote', text: g.say.split(/[.!?।]/)[0] }];
    const part = len / scenes.length;
    scenes.forEach((sc, k) => {
      const sc2 = { ...sc };
      /* the media it shows: a real screen of the product, else a made picture, in turn */
      if ((sc2.type === 'laptop' || sc2.type === 'phone') && !sc2.src && screens.length) {
        const fit = screens.filter((f) => (sc2.type === 'phone') === /phone/i.test(f));
        const list = fit.length ? fit : screens;
        sc2.src = list[screenN++ % list.length];
      }
      /** @type {string | null} */
      let clip = null;
      if (sc2.type === 'image' && !sc2.src) {
        if (pics.length) { const n = picN++ % pics.length; sc2.src = pics[n]; clip = clips[n] ?? null; }
        else sc2.type = 'kinetic';
      }
      /* a moving clip (Seedance) plays under a transparent title page */
      if (clip) sc2.overlay = true;
      if (sc2.src && !/^(https?:|data:)/.test(sc2.src)) sc2.src = `../${sc2.src}`;
      const t0 = r3(g.t0 + k * part), t1 = r3(k === scenes.length - 1 ? g.t1 : g.t0 + (k + 1) * part);
      const name = `cards/s${String(shots.length + 1).padStart(2, '0')}-${sc2.type}.html`;
      writeFileSync(join(o.dir, name), scenePage(sc2, { w: stage.w, h: stage.h, dur: t1 - t0, palette }));
      shots.push({ t0, t1, page: name, type: sc2.type, ...(clip ? { clip, clipLen: probeLen(join(o.dir, clip)) } : {}) });
    });
  });
  writeFileSync(join(o.dir, 'captions', 'narration.vtt'), vtt(words));
  /* the narrator */
  let mascot = '';
  if (o.mascot) {
    const m = mascotClip({ scenes: segs.map((g) => ({ t0: g.t0, t1: g.t1, text: g.say })), words, length, stage, filmDir: o.dir, name: o.mascot, height: 0.3 });
    writeFileSync(join(o.dir, 'cards', 'mascot.html'), m.html);
    mascot = `<section data-track="mascot">\n  <iframe id="mascot" src="cards/mascot.html#t=0,${length}" at="0"></iframe>\n</section>\n`;
  }
  /* sound design: a whoosh into every scene, a boom + riser on the hook, a tick on counters, a sting on the CTA */
  const sfxDir = SFX_DIR(), have = existsSync(sfxDir) ? new Set(readdirSync(sfxDir)) : new Set();
  mkdirSync(join(o.dir, 'assets', 'sfx'), { recursive: true });
  const use = (/** @type {string} */ f) => { if (!have.has(f)) return null; const to = join(o.dir, 'assets', 'sfx', f); if (!existsSync(to)) copyFileSync(join(sfxDir, f), to); return `assets/sfx/${f}`; };
  const whooshes = ['whoosh-fast-medium.ogg', 'swish-medium.ogg', 'whoosh-medium-medium.ogg', 'move-zoom-in.ogg', 'digital-glitch-subtle.ogg', 'whoosh-fast-hard.ogg'];
  /** @type {{ t: number, src: string, vol: number, len: number }[]} */
  const fx = [];
  /** @type {Record<string, number>} */
  const lens = {};
  const lenOf = (/** @type {string} */ src) => { if (lens[src] == null) { try { lens[src] = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(o.dir, src)]).toString().trim()) || 0; } catch { lens[src] = 0; } } return lens[src]; };
  const add = (/** @type {number} */ t, /** @type {string} */ f, vol = 0.5, len = 1.2) => { const src = use(f); if (!src || t >= length - 0.2) return; const full = lenOf(src); if (!full) return; fx.push({ t: r3(Math.max(0, t)), src, vol, len: r3(Math.max(0.05, Math.min(len, full - 0.01, length - t))) }); };
  add(0, 'boom-hit-strong.ogg', 0.75, 2.5);
  add(0, 'riser-1s-strong.ogg', 0.35, 1);
  shots.forEach((s, i) => { if (i) add(s.t0 - 0.12, whooshes[i % whooshes.length], 0.38, 1); if (s.type === 'stat') add(s.t0 + 0.25, 'digital-scan-clear.ogg', 0.3, 1.3); if (s.type === 'versus') add(s.t0 + 0.9, 'impact-light-firm.ogg', 0.45, 1); if (s.type === 'kinetic' && i % 3 === 0) add(s.t0 + 0.1, 'pop-medium-in.ogg', 0.3, 0.6); });
  const cta = segs.find((g) => g.kind === 'cta');
  if (cta) add(cta.t0, 'sting-bold-short.ogg', 0.45, 1.5);
  /* two tracks so sounds may overlap */
  fx.sort((a, b) => a.t - b.t);
  /** @type {string[][]} */
  const tracks = [[], []];
  /** @type {number[]} */
  const free = [0, 0];
  fx.forEach((f, i) => { const k = free[0] <= f.t ? 0 : free[1] <= f.t ? 1 : -1; if (k < 0) return; free[k] = f.t + f.len; tracks[k].push(`  <audio id="sfx-${i + 1}" src="${f.src}#t=0,${f.len}" at="${f.t}" volume="${f.vol}"></audio>`); });
  const bedRel = 'assets/music/bed.mp3';
  mkdirSync(join(o.dir, 'assets', 'music'), { recursive: true });
  musicBed(join(o.dir, bedRel), length + 1, Math.abs(hash(o.script.topic ?? '')));
  const pic = shots.map((s, i) => {
    const len = r3(s.t1 - s.t0);
    if (s.clip && s.clipLen) {
      /* the clip covers the scene: slowed when it is shorter, cut when longer */
      const speed = s.clipLen < len ? r3(Math.max(0.3, s.clipLen / len) - 0.001) : 1;
      const span = r3(Math.min(s.clipLen - 0.02, len * speed));
      return `  <video id="scene-${i + 1}" src="${s.clip}#t=0,${span}" at="${s.t0}"${speed !== 1 ? ` speed="${speed}"` : ''} muted style="object-fit: cover"></video>`;
    }
    return `  <iframe id="scene-${i + 1}" src="${s.page}#t=0,${len}" at="${s.t0}"></iframe>`;
  }).join('\n');
  const over = shots.map((s, i) => (s.clip && s.clipLen ? `  <iframe id="title-${i + 1}" src="${s.page}#t=0,${r3(s.t1 - s.t0)}" at="${s.t0}"></iframe>` : '')).filter(Boolean).join('\n');
  const film = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${stage.w}, height=${stage.h}">
<title>${esc(o.title ?? o.script.topic ?? 'Reel')}</title>
<!-- Built by OpsGen reel (src/reel.mjs) from script.json + the voice's word timings · palette ${palette}. Every clip is editable. -->
</head>
<body>
<section>
  <track kind="captions" src="captions/narration.vtt" srclang="hi" label="Captions">
</section>
${mascot}${over ? `<section data-track="titles">\n${over}\n</section>\n` : ''}<section data-track="picture">
${pic}
</section>
<section data-track="voice">
  <audio id="voice" src="${esc(o.voice)}" at="0"></audio>
</section>
${tracks.map((t, i) => (t.length ? `<section data-track="sfx-${i + 1}">\n${t.join('\n')}\n</section>\n` : '')).join('')}<section data-track="music">
  <audio id="music" src="${bedRel}#t=0,${length}" at="0" volume="0.14"></audio>
</section>
</body>
</html>
`;
  writeFileSync(join(o.dir, 'film.html'), film);
  return { palette, shots: shots.length, segments: segs.length, sfx: fx.length, length };
}

/** A media file's length in seconds (0 when unreadable). @param {string} f */
function probeLen(f) {
  try { return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim()) || 0; } catch { return 0; }
}

function hash(/** @type {string} */ s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

/** Copy files into the project and return their project paths. @param {string} dir @param {string[]} files @param {string} sub */
export function bring(dir, files, sub) {
  mkdirSync(join(dir, sub), { recursive: true });
  return files.filter((f) => existsSync(f)).map((f) => { const to = join(dir, sub, basename(f)); if (!existsSync(to)) copyFileSync(f, to); return `${sub}/${basename(f)}`.replace(/\\/g, '/'); });
}
export const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;
export { extname };
