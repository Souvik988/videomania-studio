// @ts-check
/**
 * Reference → blueprint → editable film. Pure (no I/O): studio/server/create.mjs runs the jobs around it.
 *
 * A *recipe* is what `vm dissect` measured in a reference video (beats with their camera move and the transition into
 * them, effect cues, caption style, palette, pace, sound). A *blueprint* adapts it to the person's material: their
 * voiceover sets the length (the reference's beats are scaled to it, then each cut is snapped to the nearest pause
 * between words, so a cut never lands mid-word), their clips fill the beats, their words become the captions. Every
 * scene keeps where it came from in the reference and how sure the analysis was; what cannot be rebuilt exactly is
 * listed in `limitations`.
 *
 * `filmOf(blueprint)` writes it as film.html (one editable timeline: picture, flashes, captions, voice, music) and
 * `vttOf` the captions. `videoMd` writes the analysis in REA Video's VIDEO.md shape (a card of front matter, then the
 * verdict, story line, remake summary, assets to get, uncertain points and a map), so other agents can read it.
 */

const r3 = (/** @type {number} */ n) => Math.round(n * 1000) / 1000;
const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));
const esc = (/** @type {string} */ s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * @typedef {{ t0: number, t1: number, w: string }} Word
 * @typedef {{ path: string, kind: 'video' | 'image' | 'audio', duration?: number }} Asset
 * @typedef {{ rel: [number, number], camera?: string, kind?: string, transition_in?: string }} Beat
 * @typedef {{ source?: string, duration: number, format?: { w: number, h: number }, pace?: { asl?: number },
 *   beats: Beat[], fx?: { rel: number, fx: string, why?: string }[], captions?: Record<string, unknown> | null,
 *   palette?: unknown, sound?: { bpm?: number | null } }} Recipe
 */

/** Pauses between words (their middles), the places a cut may land. @param {Word[]} words */
export function pausesOf(words, min = 0.12) {
  /** @type {number[]} */
  const out = [];
  for (let i = 1; i < words.length; i++) {
    const a = words[i - 1].t1, b = words[i].t0;
    if (b - a >= min) out.push(r3((a + b) / 2));
  }
  return out;
}

/** The nearest pause to `t` within `reach` seconds, else `t`. @param {number} t @param {number[]} pauses */
export function snap(t, pauses, reach = 0.45) {
  let best = t, d = reach;
  for (const p of pauses) { const e = Math.abs(p - t); if (e < d) { d = e; best = p; } }
  return best;
}

/** A flash's length on the film (2 frames at 24 fps). */
const FLASH = 0.083;

const MOVE = /** @type {Record<string, { name: string, css: string }>} */ ({
  'push-in': { name: 'bp-push-in', css: 'from { scale: 1; } to { scale: 1.12; }' },
  'pull-out': { name: 'bp-pull-out', css: 'from { scale: 1.12; } to { scale: 1; }' },
  'pan-left': { name: 'bp-pan-left', css: 'from { translate: 4% 0; scale: 1.1; } to { translate: -4% 0; scale: 1.1; }' },
  'pan-right': { name: 'bp-pan-right', css: 'from { translate: -4% 0; scale: 1.1; } to { translate: 4% 0; scale: 1.1; }' },
  'tilt-up': { name: 'bp-tilt-up', css: 'from { translate: 0 4%; scale: 1.1; } to { translate: 0 -4%; scale: 1.1; }' },
  'tilt-down': { name: 'bp-tilt-down', css: 'from { translate: 0 -4%; scale: 1.1; } to { translate: 0 4%; scale: 1.1; }' },
  handheld: { name: 'bp-handheld', css: '0% { translate: 0 0; } 25% { translate: .4% -.3%; } 50% { translate: -.3% .4%; } 75% { translate: .3% .2%; } 100% { translate: 0 0; }' },
  roll: { name: 'bp-roll', css: 'from { rotate: -2deg; scale: 1.08; } to { rotate: 2deg; scale: 1.08; }' },
});
/** A dissected camera move as one of the blueprint's: `zoom_in` / `push` / `pan_left`… @param {string | undefined} m */
export function moveOf(m) {
  const s = String(m ?? '').toLowerCase();
  if (/zoom.?in|push|dolly.?in/.test(s)) return 'push-in';
  if (/zoom.?out|pull|dolly.?out/.test(s)) return 'pull-out';
  if (/pan.?l/.test(s)) return 'pan-left';
  if (/pan.?r/.test(s)) return 'pan-right';
  if (/tilt.?u/.test(s)) return 'tilt-up';
  if (/tilt.?d/.test(s)) return 'tilt-down';
  if (/hand|jitter|shake/.test(s)) return 'handheld';
  if (/roll/.test(s)) return 'roll';
  return 'static';
}

/**
 * The blueprint: the reference's structure on the person's material.
 * @param {{ recipe: Recipe | null, refId?: string | null, refSource?: string | null, words?: Word[], voice?: { path: string, duration: number } | null,
 *   assets?: Asset[], prompt?: string, stage?: { w: number, h: number }, seconds?: number | null }} o
 */
export function planBlueprint(o) {
  const words = o.words ?? [];
  const visuals = (o.assets ?? []).filter((a) => a.kind === 'video' || a.kind === 'image');
  const music = (o.assets ?? []).find((a) => a.kind === 'audio' && a.path !== o.voice?.path) ?? null;
  const stage = o.stage ?? o.recipe?.format ?? { w: 1920, h: 1080 };
  /** @type {string[]} */
  const limitations = [];
  const length = r3(o.voice?.duration ?? o.seconds ?? o.recipe?.duration ?? 15);
  const pauses = pausesOf(words);
  /* the reference's beats, or an even rhythm (2.5 s) when there is no reference */
  const beats = o.recipe?.beats?.length ? o.recipe.beats
    : (() => { const n = Math.max(1, Math.round(length / 2.5)); return Array.from({ length: n }, (_, i) => /** @type {Beat} */ ({ rel: [i / n, (i + 1) / n], camera: 'push', transition_in: 'cut' })); })();
  if (!o.recipe) limitations.push('No reference: an even 2.5 s rhythm with slow push-ins stands in for a measured style.');
  /* cut points: scaled, snapped to pauses, kept in order and at least 0.4 s apart */
  /** @type {number[]} */
  const cuts = [0];
  for (const b of beats.slice(1)) {
    let t = snap(b.rel[0] * length, pauses);
    t = clamp(t, cuts[cuts.length - 1] + 0.4, length - 0.4);
    if (t > cuts[cuts.length - 1] + 0.39) cuts.push(r3(t));
  }
  cuts.push(length);
  const snapped = beats.slice(1).filter((b) => pauses.length && Math.abs(snap(b.rel[0] * length, pauses) - b.rel[0] * length) > 0.001).length;
  if (!visuals.length) limitations.push('No clips or pictures given: scenes are title cards made from the narration; add footage to replace them.');
  const used = /** @type {Record<string, number>} */ ({});
  const scenes = cuts.slice(0, -1).map((t0, i) => {
    const t1 = cuts[i + 1], beat = beats[Math.min(i, beats.length - 1)], len = t1 - t0;
    /* the next clip in turn that is long enough for the scene (a picture always is); none: the longest, slowed */
    const fits = (/** @type {Asset} */ a) => a.kind === 'image' || !a.duration || a.duration >= len;
    let asset = null, speed = 1;
    if (visuals.length) {
      for (let k = 0; k < visuals.length && !asset; k++) { const c = visuals[(i + k) % visuals.length]; if (fits(c)) asset = c; }
      if (!asset) {
        asset = [...visuals].sort((a, b) => (b.duration ?? 0) - (a.duration ?? 0))[0];
        speed = r3(Math.max(0.25, (asset.duration ?? len) / len) - 0.001);
        limitations.push(`Scene ${i + 1} is ${r3(len)}s but the longest clip is ${asset.duration}s: it plays at ${speed}× speed. A longer clip would avoid the slow motion.`);
      }
    }
    /* each use of a clip starts where its last use ended, so a reused clip shows new picture */
    let inS = 0;
    if (asset?.kind === 'video') {
      const span = len * speed;
      inS = used[asset.path] ?? 0;
      if (asset.duration && inS + span > asset.duration) inS = 0;
      used[asset.path] = r3(inS + span);
    }
    /* a word belongs to the scene its middle falls in */
    const said = words.filter((w) => { const m = (w.t0 + w.t1) / 2; return m >= t0 && m < t1; }).map((w) => w.w).join(' ').trim();
    return {
      i, t0: r3(t0), t1: r3(t1),
      from: o.recipe ? { rel: beat.rel, t0: r3(beat.rel[0] * o.recipe.duration), t1: r3(beat.rel[1] * o.recipe.duration), camera: beat.camera ?? 'static', transition_in: beat.transition_in ?? 'cut', kind: beat.kind ?? 'shot' } : null,
      move: moveOf(beat.camera), transition: i === 0 ? 'cut' : String(beat.transition_in ?? 'cut'),
      asset: asset ? { path: asset.path, kind: asset.kind, in: r3(inS), ...(speed !== 1 ? { speed } : {}) } : null,
      text: said, confidence: o.recipe ? 0.7 : 0.4,
    };
  });
  /* effect cues (flashes, punches, RGB splits) at their share of the length */
  /* effect cues (flashes, punches, RGB splits) at their share of the length; two closer than a flash (2 frames) would
     overlap on one track, so the later one goes */
  const fx = [];
  for (const f of (o.recipe?.fx ?? []).map((f) => ({ t: r3(f.rel * length), fx: f.fx, why: f.why ?? '' })).filter((f) => f.t < length - 0.1).sort((a, b) => a.t - b.t)) {
    if (!fx.length || f.t - fx[fx.length - 1].t >= FLASH + 0.001) fx.push(f);
  }
  if ((o.recipe?.fx ?? []).some((f) => !/flash|punch|zoom|shake|rgb/.test(f.fx))) limitations.push('Some reference effects have no OpsGen equivalent in this builder yet; they are listed in the blueprint but not placed.');
  if (o.recipe && beats.length > scenes.length) limitations.push(`${beats.length - scenes.length} reference beats were merged: the narration was too short to keep every cut 0.4 s apart.`);
  return {
    version: 1,
    prompt: o.prompt ?? '',
    reference: o.recipe ? { id: o.refId ?? null, source: o.refSource ?? o.recipe.source ?? null, duration: o.recipe.duration, rights: 'analysis only: no picture or sound of the reference is used in the film' } : null,
    stage, length,
    pace: { scenes: scenes.length, asl: r3(length / Math.max(1, scenes.length)), reference_asl: o.recipe?.pace?.asl ?? null, cuts_snapped_to_pauses: snapped },
    scenes, fx,
    captions: { style: o.recipe?.captions ?? null, words: words.length },
    audio: { voice: o.voice?.path ?? null, music: music?.path ?? null, bpm: o.recipe?.sound?.bpm ?? null },
    palette: o.recipe?.palette ?? null,
    limitations,
  };
}

/** WebVTT of the narration, a few words a card, timed word by word. @param {Word[]} words */
export function vttOf(words, perCard = 3, upper = false) {
  const t = (/** @type {number} */ s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
  const cues = [];
  for (let i = 0; i < words.length; i += perCard) {
    const g = words.slice(i, i + perCard);
    const text = g.map((w, k) => `${k ? `<${t(w.t0)}>` : ''}${(upper ? w.w.toUpperCase() : w.w).replace(/[<>&]/g, '')}`).join(' ');
    cues.push(`${t(g[0].t0)} --> ${t(g[g.length - 1].t1)}\n${text}`);
  }
  return `WEBVTT\n\nSTYLE\n::cue { font-family: 'Inter', 'Arial Black', sans-serif; font-weight: 800; font-size: 6cqmin; color: #fff; background: transparent; text-shadow: 0 .4cqmin 1.2cqmin rgba(0,0,0,.85); }\n::cue(:future) { opacity: .35; }\n\n${cues.join('\n\n')}\n`;
}

/**
 * The blueprint as film.html: a picture track (the person's clips, or title cards), a flash track (the reference's
 * flashes and punches), captions, the voice, the music under it. Every clip is a plain film.html clip, so Studio and
 * the agent edit it like any other.
 * @param {ReturnType<typeof planBlueprint>} bp @param {{ title: string, captions?: string | null, cards?: (i: number) => string, mascot?: string | null }} o
 */
export function filmOf(bp, o) {
  const { w, h } = bp.stage;
  const moves = new Set(bp.scenes.map((s) => s.move).filter((m) => MOVE[m]));
  const kf = [...moves].map((m) => `  @keyframes ${MOVE[m].name} { ${MOVE[m].css} }`).join('\n');
  const pic = bp.scenes.map((s) => {
    const len = r3(s.t1 - s.t0), anim = MOVE[s.move] ? `animation: ${MOVE[s.move].name} ${len}s linear both` : '';
    const fade = s.transition !== 'cut' ? `${anim ? ', ' : 'animation: '}bp-fade-in .3s ease-out both` : '';
    const style = anim || fade ? ` style="${anim}${fade}"` : '';
    if (s.asset?.kind === 'video') { const sp = s.asset.speed ?? 1; return `  <video id="scene-${s.i + 1}" src="${esc(s.asset.path)}#t=${s.asset.in},${r3(s.asset.in + len * sp)}" at="${s.t0}"${sp !== 1 ? ` speed="${sp}"` : ''} muted${style}></video>`; }
    if (s.asset?.kind === 'image') return `  <img id="scene-${s.i + 1}" src="${esc(s.asset.path)}#t=0,${len}" at="${s.t0}"${style}>`;
    return `  <iframe id="scene-${s.i + 1}" src="${esc(o.cards ? o.cards(s.i) : `cards/scene-${s.i + 1}.html`)}#t=0,${len}" at="${s.t0}"></iframe>`;
  }).join('\n');
  const flashes = bp.fx.filter((f) => /flash|punch|zoom|shake|rgb/.test(f.fx)).map((f, i) =>
    `  <img id="fx-${i + 1}" src="assets/white.png#t=0,${FLASH}" at="${f.t}" style="mix-blend-mode: screen; opacity: .85" data-why="${esc(f.why)}">`).join('\n');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${w}, height=${h}">
<title>${esc(o.title)}</title>
<!-- Built by OpsGen Create from blueprint.json${bp.reference ? ` (reference ${esc(String(bp.reference.id ?? ''))})` : ''}. Every clip is editable. -->
<style>
  video, img { object-fit: cover; }
  @keyframes bp-fade-in { from { opacity: 0; } to { opacity: 1; } }
${kf}
</style>
</head>
<body>
${flashes ? `<section data-track="flashes">\n${flashes}\n</section>\n` : ''}${o.captions ? `<section>\n  <track kind="captions" src="${esc(o.captions)}" srclang="en" label="Captions">\n</section>\n` : ''}${o.mascot ? `<section data-track="mascot">\n  <iframe id="mascot" src="${esc(o.mascot)}#t=0,${bp.length}" at="0"></iframe>\n</section>\n` : ''}<section data-track="picture">
${pic}
</section>
${bp.audio.voice ? `<section data-track="voice">\n  <audio id="voice" src="${esc(bp.audio.voice)}" at="0"></audio>\n</section>\n` : ''}${bp.audio.music ? `<section data-track="music">\n  <audio id="music" src="${esc(bp.audio.music)}#t=0,${bp.length}" at="0" volume="0.25"></audio>\n</section>\n` : ''}</body>
</html>
`;
}

/** A title card for a scene with no picture: the words said over it. @param {string} text @param {{ w: number, h: number }} stage */
export function cardHtml(text, stage) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${stage.w}px;height:${stage.h}px;background:#0b0b0d;display:grid;place-items:center;overflow:hidden}
p{margin:0 8%;font:800 ${Math.round(Math.min(stage.w, stage.h) / 12)}px/1.05 Inter,Arial,sans-serif;color:#f2f2f4;text-align:center;letter-spacing:-.02em;animation:r .5s cubic-bezier(.22,1,.36,1) both}
@keyframes r{from{opacity:0;transform:translateY(4%);filter:blur(6px)}}
</style></head><body><p>${esc(text || ' ')}</p><script>window.film={async frame(t){await Promise.all([...document.images].map(i=>i.decode?i.decode().catch(()=>{}):0));for(const a of document.getAnimations()){a.pause();a.currentTime=t*1000}}}</script></body></html>\n`;
}

/** The analysis in REA Video's VIDEO.md shape. @param {ReturnType<typeof planBlueprint>} bp @param {Recipe | null} recipe */
export function videoMd(bp, recipe) {
  const ref = bp.reference;
  return `---
made_mix: ${recipe ? 'measured (OpsGen vm dissect: cuts, optical-flow camera, OCR text, beats)' : 'none (no reference)'}
confidence: ${recipe ? 'medium' : 'low'}
readers: [opsgen-agents, people]
source: ${ref?.source ? JSON.stringify(ref.source) : 'none'}
---

# VIDEO

## Verdict
${recipe ? `A ${recipe.duration}s reference cut into ${recipe.beats.length} beats (average shot ${recipe.pace?.asl ?? '?'}s), rebuilt as ${bp.scenes.length} scenes over ${bp.length}s of the person's material.` : `No reference: ${bp.scenes.length} scenes on an even rhythm over ${bp.length}s.`}

## What it's about
${bp.prompt || '(no prompt)'}

## Story line
${bp.scenes.map((s) => `- ${s.t0}–${s.t1}s · ${s.move}${s.transition !== 'cut' ? ` · in by ${s.transition}` : ''}${s.text ? ` · “${s.text.slice(0, 80)}”` : ''}`).join('\n')}

## Remake summary
Picture: ${bp.scenes.filter((s) => s.asset).length} scenes from the person's clips, ${bp.scenes.filter((s) => !s.asset).length} title cards. Effects placed: ${bp.fx.filter((f) => /flash|punch|zoom|shake|rgb/.test(f.fx)).length}. Captions: ${bp.captions.words} words. Voice: ${bp.audio.voice ?? 'none'}. Music: ${bp.audio.music ?? 'none'}.

## Real assets to obtain
${bp.scenes.some((s) => !s.asset) ? '- Footage or pictures for the title-card scenes.' : '- None missing for the plan.'}

## Uncertain points
${bp.limitations.length ? bp.limitations.map((l) => `- ${l}`).join('\n') : '- None recorded.'}

## Map
blueprint.json | ~${Math.round(JSON.stringify(bp).length / 4)} tokens | the scene plan with times, sources and confidence
film.html | ~${bp.scenes.length * 30} tokens | the editable timeline
`;
}
