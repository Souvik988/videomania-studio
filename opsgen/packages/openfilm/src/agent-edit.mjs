// @ts-check
/**
 * OpsGen's agent edit layer: the whole timeline in a few lines, and every edit as a small JSON operation, applied
 * atomically through the film-doc parser (an edit that leaves film.html invalid is refused and nothing is written).
 * Built for agents: input and output are compact, so a film is edited in a handful of tokens per change.
 *
 *   opsgen tl [--film <dir>] [--json]                       the timeline, one line per track
 *   opsgen edit '<op | [ops]>' [--film <dir>] [--dry]       apply operations; prints what changed + the new timeline
 *   opsgen edit @ops.json                                   operations from a file
 *
 * Operations ({op, ...}); times are film seconds unless said; `id` names a clip:
 *   add     {src, at, track?, in?, out?, len?, id?, volume?, speed?, style?, class?, box?:{x,y,w,h,r}}   track: index | "new" | "new-top"
 *   move    {id, at?, track?, by?}                    by: shift in seconds
 *   trim    {id, in?, out?}                           source seconds (#t=in,out)
 *   len     {id, dur}                                  set the clip's length on the film (changes out, keeps speed)
 *   set     {id, volume?, speed?, disabled?, style?, class?, box?, muted?}
 *   delete  {id, ripple?}                              ripple: close the gap on its track
 *   dup     {id, at, track?, newId?}
 *   split   {id, t}                                    -> <id> and <id>-b at film time t
 *   ramp    {id, speeds:[[dur, speed], ...]}           speed ramp: consecutive pieces of the clip, each dur film s at its speed
 *   freeze  {id, t, dur}                               hold the frame at film time t for dur s (a still is made), ripple after
 *   kf      {id, name?, frames:{"0%":"scale: 1", "100%":"scale: 1.1"}, dur?, ease?, delay?}   keyframed motion (CSS)
 *   fade    {id, in?, out?}                            seconds of fade in / out
 *   ripple  {track, from, by}                          shift every clip on a track starting at >= from
 *   slip    {id, by}                                   play a different part of the source: in and out move by `by` source s,
 *                                                      the clip stays where and as long as it is
 *   roll    {id, by}                                   move the cut after the clip by `by` s: it ends later, the next clip
 *                                                      starts later and later in its source (the film's length stays)
 *   slide   {id, by}                                   move the clip by `by` s between its neighbours: the one before ends
 *                                                      later, the one after starts later; its own content stays
 *   grade   {id, exposure?, contrast?, saturation?, temperature?, hue?, reset?}   colour as numbers (data-grade), drawn
 *                                                      as the clip's CSS filter: exposure -1..1, contrast/saturation x, temperature -1..1, hue deg
 *   track   {add?: "top"|"bottom"|index, remove?: index, lock?: index, unlock?: index, mute?: index, unmute?: index, hide?: index, show?: index}
 *   cue     {id, src?|track?, text?, start?, end?, by?, line?, position?, size?, align?}   a caption on a caption track
 *           (SPEC: Captions): reword (a word-by-word cue keeps its build), retime (its words keep their rhythm), move
 *           in time (by), place on the picture (line/position/size in %, align start|center|end). A locked track is refused.
 *   lock    {id, off?}                             lock a clip (data-locked): agents' edits and generated re-exports leave it as it is
 *   prop    {id, at, n?, style?, text?, t?, s?, r?}   change an element of a page clip, as Studio's overrides do
 *           (SPEC: overrides): e.g. a component's prop {"at":"#counter","style":{"--to":"30"}}; merged into its entry
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { filmHtml, readFilmFile, kindOf, clipFade, FILM_FILE } from './film-doc.mjs';
import { cuePlain, readVtt, rewordCue, vttSeconds, vttTime, withSettings, writeVtt } from './captions.mjs';
import { redo, remember, undo } from './agent-undo.mjs';

const r3 = (n) => Math.round(n * 1000) / 1000;

/** the project folder: --film, else the folder around cwd holding film.html */
export function filmDir(opt) {
  if (opt) return resolve(opt);
  let d = process.cwd();
  for (;;) {
    if (existsSync(join(d, FILM_FILE))) return d;
    const up = dirname(d);
    if (up === d) throw new Error('no film.html here or above: pass --film <folder>');
    d = up;
  }
}

/** native lengths of media files, cached in .film/agent-probe.json */
function prober(dir) {
  const cacheFile = join(dir, '.film', 'agent-probe.json');
  let cache = {};
  try { cache = JSON.parse(readFileSync(cacheFile, 'utf8')); } catch { /* none yet */ }
  let dirty = false;
  const native = (src) => {
    const file = src.split('#')[0];
    if (/\.html?$/i.test(file) || /\.(png|jpe?g|webp|gif|svg)$/i.test(file)) return NaN;
    if (cache[file] != null) return cache[file];
    try {
      const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(dir, file)], { encoding: 'utf8' });
      cache[file] = Number(out.trim());
    } catch { cache[file] = NaN; }
    dirty = true;
    return cache[file];
  };
  native.save = () => { if (dirty) { mkdirSync(join(dir, '.film'), { recursive: true }); writeFileSync(cacheFile, JSON.stringify(cache)); } };
  return native;
}

/** a clip's place on the film: {at, end, len, from, to, speed} */
function span(clip, native) {
  const kind = kindOf(clip);
  const t = clip.time ?? [];
  const speed = kind === 'page' || kind === 'still' ? 1 : (clip.speed ?? 1);
  const from = t[0] ?? 0;
  let to = t[1];
  if (to == null) to = kind === 'still' ? from : native(clip.src);
  const len = (to - from) / speed;
  const at = clip.at ?? 0;
  return { at, end: at + (isFinite(len) ? len : 0), len, from, to, speed };
}

function load(dir) {
  const path = join(dir, FILM_FILE);
  const text = readFileSync(path, 'utf8');
  const { doc, problems } = readFilmFile(text);
  if (!doc) throw new Error(`${FILM_FILE} has problems:\n  ${problems.join('\n  ')}`);
  return { path, text, doc };
}

const KIND_MARK = { video: 'V', page: 'P', still: 'I', audio: 'A', sound: 'A' };

/** the timeline in a few lines */
export function timeline(dir, json = false) {
  const { doc } = load(dir);
  const native = prober(dir);
  let end = 0;
  const tracks = doc.tracks.map((tr, i) => {
    const clips = tr.clips.map((c) => {
      const s = span(c, native);
      end = Math.max(end, s.end);
      const fade = clipFade(c);
      return { id: c.id, kind: kindOf(c), src: c.src.split('#')[0], at: r3(s.at), end: r3(s.end), in: r3(s.from), out: isFinite(s.to) ? r3(s.to) : null,
        ...(s.speed !== 1 ? { speed: s.speed } : {}), ...(c.volume != null && c.volume !== 1 ? { vol: c.volume } : {}),
        ...(c.disabled ? { off: true } : {}), ...(c.attrs?.['data-style'] ? { style: c.attrs['data-style'] } : {}), ...(fade ? { fade } : {}), ...(c.style && /animation/.test(c.style) ? { anim: true } : {}) };
    });
    const cues = tr.captions ? cuesOf(dir, tr.captions.src) : null;
    return { track: i, ...(tr.locked ? { locked: true } : {}), ...(tr.muted ? { muted: true } : {}), ...(tr.hidden ? { hidden: true } : {}), ...(tr.captions ? { captions: tr.captions.src, cues } : {}), clips };
  });
  native.save();
  const out = { stage: `${doc.stage.w}x${doc.stage.h}`, length: r3(end), tracks };
  if (json) return out;
  const lines = [`stage ${out.stage} · ${out.length}s · ${tracks.length} tracks`];
  for (const t of tracks) {
    const flags = ['locked', 'muted', 'hidden'].filter((f) => t[f]).join(',');
    const cl = t.clips.map((c) => {
      const extra = [c.speed ? `x${c.speed}` : '', c.vol != null ? `v${c.vol}` : '', c.off ? 'off' : '', c.style ? `style=${c.style}` : '', c.fade ? `f${c.fade.join('/')}` : '', c.anim ? 'kf' : ''].filter(Boolean).join(' ');
      return `${c.id}[${c.at}→${c.end}${extra ? ' ' + extra : ''}]`;
    }).join(' ');
    lines.push(`T${t.track}${flags ? `(${flags})` : ''} ${t.captions ? `captions ${t.captions}` : (t.clips[0] ? KIND_MARK[t.clips[0].kind] ?? '?' : '-')}: ${cl}`);
    if (t.captions) lines.push(`  ${t.cues.map((c) => `${c.id}[${c.at}→${c.end} "${c.text.length > 32 ? c.text.slice(0, 31) + '…' : c.text}"]`).join(' ')}`);
  }
  return lines.join('\n');
}

function find(doc, id) {
  for (let ti = 0; ti < doc.tracks.length; ti++) {
    const ci = doc.tracks[ti].clips.findIndex((c) => c.id === id);
    if (ci >= 0) return { ti, ci, clip: doc.tracks[ti].clips[ci] };
  }
  throw new Error(`no clip "${id}" (opsgen tl lists them)`);
}

function uniqueId(doc, base) {
  const used = new Set(doc.tracks.flatMap((t) => t.clips.map((c) => c.id)));
  let id = base.replace(/[^\w.-]+/g, '-'), n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  return id;
}

function trackIndex(doc, track, at, end) {
  if (track === 'new' || track === 'new-bottom') { doc.tracks.push({ clips: [] }); return doc.tracks.length - 1; }
  if (track === 'new-top') { doc.tracks.unshift({ clips: [] }); return 0; }
  if (Number.isInteger(track)) {
    if (!doc.tracks[track]) throw new Error(`no track ${track}`);
    return track;
  }
  return -1;
}

function sortTrack(tr) { tr.clips.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)); }

function overlap(tr, native, skip) {
  const spans = tr.clips.filter((c) => c !== skip).map((c) => ({ c, s: span(c, native) })).sort((a, b) => a.s.at - b.s.at);
  for (let i = 1; i < spans.length; i++) {
    if (spans[i].s.at < spans[i - 1].s.end - 1e-3) return `${spans[i - 1].c.id} and ${spans[i].c.id} overlap`;
  }
  return null;
}

/** every overlap on a track, with how much, so one edit can fix them all */
export function overlapsOf(tr, native) {
  const spans = tr.clips.map((c) => ({ c, s: span(c, native) })).sort((a, b) => a.s.at - b.s.at);
  const out = [];
  for (let i = 1; i < spans.length; i++) {
    const by = spans[i - 1].s.end - spans[i].s.at;
    if (by > 1e-3) out.push(`${spans[i - 1].c.id} overlaps ${spans[i].c.id} by ${r3(by)}s`);
  }
  return out;
}

/** apply one operation to doc (mutates); returns a short line saying what it did */
/** a caption track's cues, compact: id, times, what it says */
function cuesOf(dir, src) {
  try {
    return readVtt(readFileSync(join(dir, src), 'utf8')).cues.map((c) => ({ id: c.id, at: r3(c.start), end: r3(c.end), text: cuePlain(c.text).replace(/\s+/g, ' ').trim() }));
  } catch { return []; }
}

/** a cue's word timestamps mapped by f (seconds -> seconds) */
const restamp = (text, f) => text.replace(/<(\d[\d:.,]*)>/g, (all, at) => { const t = vttSeconds(at); return Number.isFinite(t) ? `<${vttTime(Math.max(0, f(t)))}>` : all; });

/** the cue op: edits one caption in its WebVTT file (kept in `pending` until the whole edit is valid) */
function cueOp(doc, op, dir, pending) {
  const caps = doc.tracks.map((tr, i) => ({ tr, i })).filter((x) => x.tr.captions);
  const pick = op.src ? caps.find((x) => x.tr.captions.src === op.src) : op.track != null ? caps.find((x) => x.i === op.track) : caps[0];
  if (!pick) throw new Error(op.src || op.track != null ? `no caption track ${op.src ?? 'T' + op.track}` : 'this film has no caption track');
  if (pick.tr.locked) throw new Error(`T${pick.i} is locked (its captions are kept as they are): unlock it first ({"op":"track","unlock":${pick.i}})`);
  const file = join(dir, pick.tr.captions.src);
  const vtt = pending.get(file) ?? readVtt(readFileSync(file, 'utf8'));
  const cue = vtt.cues.find((c) => c.id === op.id);
  if (!cue) throw new Error(`no cue "${op.id}" in ${pick.tr.captions.src} (cues: ${vtt.cues.map((c) => c.id).join(' ')})`);
  const did = [];
  if (op.by) {
    const by = Number(op.by);
    cue.start = r3(cue.start + by); cue.end = r3(cue.end + by); cue.text = restamp(cue.text, (t) => t + by);
    did.push(`moved ${by > 0 ? '+' : ''}${by}s`);
  }
  if (op.start != null || op.end != null) {
    const s0 = cue.start, e0 = cue.end;
    const s1 = op.start != null ? Number(op.start) : s0, e1 = op.end != null ? Number(op.end) : e0;
    if (!(e1 - s1 >= 0.1)) throw new Error(`cue ${op.id}: ${s1}→${e1} is shorter than 0.1 s`);
    cue.start = r3(s1); cue.end = r3(e1);
    cue.text = restamp(cue.text, (t) => s1 + (t - s0) * (e1 - s1) / Math.max(1e-3, e0 - s0));
    did.push(`retimed ${cue.start}→${cue.end}`);
  }
  if (op.text != null) { cue.text = rewordCue(cue.text, String(op.text), cue.start, cue.end); did.push(`"${String(op.text).trim()}"`); }
  const pct = (v) => (v == null ? undefined : typeof v === 'number' ? `${v}%` : String(v));
  const place = { line: pct(op.line), position: pct(op.position), size: pct(op.size), align: op.align };
  const set = Object.fromEntries(Object.entries(place).filter(([, v]) => v !== undefined));
  if (Object.keys(set).length) { cue.settings = withSettings(cue.settings, set); did.push(Object.entries(set).map(([k, v]) => `${k}:${v}`).join(' ')); }
  if (!did.length) throw new Error('cue: give text, start, end, by, line, position, size or align');
  vtt.cues.sort((a, b) => a.start - b.start);
  const k = vtt.cues.indexOf(cue);
  for (const n of [vtt.cues[k - 1], vtt.cues[k + 1]]) {
    if (n && n.start < cue.end - 1e-3 && n.end > cue.start + 1e-3) throw new Error(`cue ${op.id} would overlap ${n.id} (${r3(n.start)}→${r3(n.end)}): retime or move ${n.id} first`);
  }
  pending.set(file, vtt);
  return `cue ${op.id} on T${pick.i}: ${did.join(', ')}`;
}

function apply(doc, op, native, dir, pending) {
  const o = op.op;
  if (o === 'cue') return cueOp(doc, op, dir, pending);
  if (o === 'add') {
    const time = op.in != null || op.out != null || op.len != null
      ? [op.in ?? 0, op.out ?? (op.len != null ? (op.in ?? 0) + op.len * (op.speed ?? 1) : undefined)].filter((v) => v != null)
      : undefined;
    const clip = { src: op.src, id: uniqueId(doc, op.id ?? op.src.split('/').pop().split('#')[0].replace(/\.\w+$/, '')), at: op.at ?? 0,
      ...(time ? { time } : {}), ...(op.volume != null ? { volume: op.volume } : {}), ...(op.speed != null ? { speed: op.speed } : {}),
      ...(op.style ? { style: op.style } : {}), ...(op.class ? { class: op.class } : {}), ...(op.box ? { box: op.box } : {}) };
    let ti = trackIndex(doc, op.track ?? 'auto');
    if (ti < 0) {   // the first track that is free at its time and holds the same kind, else a new one
      const s = span(clip, native);
      ti = doc.tracks.findIndex((tr) => !tr.captions && !tr.locked && tr.clips.length && kindOf(tr.clips[0]) === kindOf(clip)
        && tr.clips.every((c) => { const cs = span(c, native); return cs.end <= s.at + 1e-3 || cs.at >= s.end - 1e-3; }));
      if (ti < 0) { doc.tracks.push({ clips: [] }); ti = doc.tracks.length - 1; }
    }
    doc.tracks[ti].clips.push(clip);
    sortTrack(doc.tracks[ti]);
    return `added ${clip.id} on T${ti} at ${clip.at}`;
  }
  const { ti, ci, clip } = op.id ? find(doc, op.id) : { ti: -1, ci: -1, clip: null };
  if (o === 'lock') {
    if (op.off) { if (clip.attrs) { delete clip.attrs['data-locked']; if (!Object.keys(clip.attrs).length) delete clip.attrs; } return `${op.id} unlocked`; }
    clip.attrs = { ...(clip.attrs ?? {}), 'data-locked': 'true' };
    return `${op.id} locked`;
  }
  if (clip && (doc.tracks[ti].locked || (clip.attrs?.['data-locked'] != null && clip.attrs['data-locked'] !== 'false'))) {
    throw new Error(`${op.id} is locked (the person's): unlock it first ({"op":"lock","id":"${op.id}","off":true}${doc.tracks[ti].locked ? ` or {"op":"track","unlock":${ti}}` : ''}): nothing was written`);
  }
  switch (o) {
    case 'move': {
      if (op.by != null) clip.at = r3((clip.at ?? 0) + op.by);
      if (op.at != null) clip.at = r3(op.at);
      if (op.track != null) {
        const to = trackIndex(doc, op.track);
        doc.tracks[ti].clips.splice(ci, 1);
        doc.tracks[to].clips.push(clip);
        sortTrack(doc.tracks[to]);
        return `moved ${clip.id} to T${to} at ${clip.at}`;
      }
      sortTrack(doc.tracks[ti]);
      return `moved ${clip.id} to ${clip.at}`;
    }
    case 'trim': {
      const s = span(clip, native);
      clip.time = [r3(op.in ?? s.from), r3(op.out ?? s.to)];
      return `trimmed ${clip.id} to #t=${clip.time.join(',')}`;
    }
    case 'len': {
      const s = span(clip, native);
      clip.time = [r3(s.from), r3(s.from + op.dur * s.speed)];
      return `${clip.id} lasts ${op.dur}s`;
    }
    case 'set': {
      for (const k of ['volume', 'speed', 'style', 'class', 'box']) if (op[k] !== undefined) clip[k] = op[k];
      if (op.muted) clip.volume = 0;
      if (op.disabled != null) { if (op.disabled) clip.disabled = true; else delete clip.disabled; }
      return `set ${clip.id}`;
    }
    case 'delete': {
      const s = span(clip, native);
      doc.tracks[ti].clips.splice(ci, 1);
      if (op.ripple) for (const c of doc.tracks[ti].clips) if ((c.at ?? 0) >= s.end - 1e-3) c.at = r3((c.at ?? 0) - s.len);
      return `deleted ${clip.id}${op.ripple ? ` (rippled ${r3(s.len)}s)` : ''}`;
    }
    case 'dup': {
      const copy = JSON.parse(JSON.stringify(clip));
      copy.id = uniqueId(doc, op.newId ?? `${clip.id}-copy`);
      copy.at = op.at;
      const to = op.track != null ? trackIndex(doc, op.track) : ti;
      doc.tracks[to].clips.push(copy);
      sortTrack(doc.tracks[to]);
      return `duplicated ${clip.id} as ${copy.id} at ${op.at}`;
    }
    case 'split': {
      const s = span(clip, native);
      if (!(op.t > s.at + 1e-3 && op.t < s.end - 1e-3)) throw new Error(`split ${clip.id}: ${op.t} is not inside ${s.at}–${s.end}`);
      const cut = r3(s.from + (op.t - s.at) * s.speed);
      const b = JSON.parse(JSON.stringify(clip));
      clip.time = [r3(s.from), cut];
      b.id = uniqueId(doc, `${clip.id}-b`);
      b.at = r3(op.t);
      b.time = [cut, r3(s.to)];
      doc.tracks[ti].clips.splice(ci + 1, 0, b);
      return `split ${clip.id} at ${op.t} -> ${clip.id}, ${b.id}`;
    }
    case 'ramp': {
      const s = span(clip, native);
      let src = s.from, at = s.at;
      const pieces = [];
      op.speeds.forEach(([dur, speed], k) => {
        const p = JSON.parse(JSON.stringify(clip));
        p.id = k === 0 ? clip.id : uniqueId(doc, `${clip.id}-r${k}`);
        p.at = r3(at); p.speed = speed; p.time = [r3(src), r3(Math.min(s.to, src + dur * speed))];
        src = p.time[1]; at += dur;
        pieces.push(p);
      });
      doc.tracks[ti].clips.splice(ci, 1, ...pieces);
      const shift = r3(at - s.end);
      if (Math.abs(shift) > 1e-3) for (const c of doc.tracks[ti].clips) if (!pieces.includes(c) && (c.at ?? 0) >= s.end - 1e-3) c.at = r3((c.at ?? 0) + shift);
      return `ramped ${clip.id} into ${pieces.length} pieces (${op.speeds.map((x) => 'x' + x[1]).join(' ')}), track shifted ${shift}s`;
    }
    case 'freeze': {
      const s = span(clip, native);
      const srcT = r3(s.from + (op.t - s.at) * s.speed);
      const still = `assets/freeze-${clip.id}-${String(srcT).replace('.', '_')}.png`;
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(srcT), '-i', join(dir, clip.src.split('#')[0]), '-frames:v', '1', join(dir, still)]);
      apply(doc, { op: 'split', id: clip.id, t: op.t }, native, dir);
      const after = doc.tracks[ti].clips.find((c) => c.id !== clip.id && c.at === r3(op.t) && c.src === clip.src);
      for (const c of doc.tracks[ti].clips) if ((c.at ?? 0) >= op.t - 1e-3) c.at = r3((c.at ?? 0) + op.dur);
      doc.tracks[ti].clips.push({ src: still, id: uniqueId(doc, `${clip.id}-freeze`), at: r3(op.t), time: [0, op.dur], ...(clip.box ? { box: clip.box } : {}) });
      sortTrack(doc.tracks[ti]);
      return `froze ${clip.id} at ${op.t} for ${op.dur}s (${still})${after ? '' : ''}`;
    }
    case 'slip': {
      const s = span(clip, native), by = Number(op.by);
      const max = native(clip.src);
      if (s.from + by < 0 || (isFinite(max) && s.to + by > max + 1e-3)) throw new Error(`slip ${clip.id} by ${by}: its source has ${r3(s.from)}..${isFinite(max) ? r3(max - s.to) : '?'} s to spare`);
      clip.time = [r3(s.from + by), r3(s.to + by)];
      return `slipped ${clip.id}: plays #t=${clip.time.join(',')}`;
    }
    case 'roll':
    case 'slide': {
      const tr = doc.tracks[ti], by = Number(op.by), s = span(clip, native);
      const near = (a, b) => Math.abs(a - b) < 0.02;
      const prev = tr.clips.find((c) => c !== clip && near(span(c, native).end, s.at));
      const next = tr.clips.find((c) => c !== clip && near(span(c, native).at, s.end));
      const locked = (c) => c && (c.attrs?.['data-locked'] != null && c.attrs['data-locked'] !== 'false');
      const grow = (c, edge, d) => {                         // move one edge of a neighbour by d film seconds
        const cs = span(c, native), max = native(c.src);
        if (locked(c)) throw new Error(`${c.id} is locked: ${o} would change it`);
        if (edge === 'end') {
          const to = cs.to + d * cs.speed;
          if (to - cs.from < 0.1 * cs.speed || (isFinite(max) && to > max + 1e-3)) throw new Error(`${o} ${clip.id} by ${by}: ${c.id} cannot end there`);
          c.time = [r3(cs.from), r3(to)];
        } else {
          const from = cs.from + d * cs.speed;
          if (from < 0 || cs.to - from < 0.1 * cs.speed) throw new Error(`${o} ${clip.id} by ${by}: ${c.id} cannot start there`);
          c.time = [r3(from), r3(cs.to)]; c.at = r3(cs.at + d);
        }
      };
      if (o === 'roll') {
        if (!next) throw new Error(`roll ${clip.id}: no clip right after it on T${ti} (roll moves a cut between two clips)`);
        const to = s.to + by * s.speed, max = native(clip.src);
        if (to - s.from < 0.1 * s.speed || (isFinite(max) && to > max + 1e-3)) throw new Error(`roll ${clip.id} by ${by}: ${clip.id} cannot end there`);
        grow(next, 'start', by);
        clip.time = [r3(s.from), r3(to)];
        return `rolled the cut ${clip.id}|${next.id} by ${by}s (to ${r3(s.end + by)})`;
      }
      if (prev) grow(prev, 'end', by);
      if (next) grow(next, 'start', by);
      clip.at = r3(s.at + by);
      sortTrack(tr);
      return `slid ${clip.id} by ${by}s between ${prev?.id ?? '(nothing)'} and ${next?.id ?? '(nothing)'}`;
    }
    case 'grade': {
      const g = op.reset ? {} : { ...(clip.attrs?.['data-grade'] ? JSON.parse(clip.attrs['data-grade']) : {}) };
      for (const k of ['exposure', 'contrast', 'saturation', 'temperature', 'hue']) if (op[k] != null) g[k] = Number(op[k]);
      const f = [];
      if (g.exposure) f.push(`brightness(${r3(Math.pow(2, g.exposure))})`);
      if (g.contrast != null && g.contrast !== 1) f.push(`contrast(${r3(g.contrast)})`);
      if (g.temperature) f.push(g.temperature > 0 ? `sepia(${r3(0.35 * g.temperature)})` : `hue-rotate(${r3(-12 * g.temperature)}deg)`);
      if (g.saturation != null && g.saturation !== 1) f.push(`saturate(${r3(g.saturation)})`);
      if (g.hue) f.push(`hue-rotate(${r3(g.hue)}deg)`);
      const rest = String(clip.style ?? '').replace(/(^|;)\s*filter\s*:[^;]*;?/g, '$1').replace(/^;|;;+/g, '').trim();
      clip.style = [rest.replace(/;$/, ''), f.length ? `filter: ${f.join(' ')}` : ''].filter(Boolean).join('; ') || undefined;
      if (!clip.style) delete clip.style;
      clip.attrs = { ...(clip.attrs ?? {}) };
      if (Object.keys(g).length) clip.attrs['data-grade'] = JSON.stringify(g); else delete clip.attrs['data-grade'];
      if (!Object.keys(clip.attrs).length) delete clip.attrs;
      return `graded ${clip.id}: ${f.join(' ') || 'none'}`;
    }
    case 'kf': {
      const name = (op.name ?? `kf-${clip.id}`).replace(/[^\w-]/g, '-');
      doc.keyframes = doc.keyframes ?? {};
      doc.keyframes[name] = Object.entries(op.frames).map(([k, v]) => `${k} { ${v} }`).join(' ');
      const s = span(clip, native);
      const anim = `animation: ${name} ${op.dur ?? r3(s.len)}s ${op.ease ?? 'ease-in-out'} ${op.delay ?? 0}s both`;
      clip.style = [clip.style?.replace(/(^|;\s*)animation:[^;]*/g, '').replace(/^;\s*/, ''), anim].filter(Boolean).join('; ');
      return `keyframed ${clip.id} with ${name}`;
    }
    case 'fade': {
      const own = (clip.overrides ?? []).filter((x) => x.at !== undefined);
      const cur = clipFade(clip) ?? [0, 0];
      clip.overrides = [...own, { fade: [op.in ?? cur[0], op.out ?? cur[1]] }];
      return `fade ${clip.id} ${op.in ?? cur[0]}/${op.out ?? cur[1]}`;
    }
    case 'ripple': {
      for (const c of doc.tracks[op.track].clips) if ((c.at ?? 0) >= op.from - 1e-3) c.at = r3((c.at ?? 0) + op.by);
      return `rippled T${op.track} from ${op.from} by ${op.by}`;
    }
    case 'prop': {
      if (kindOf(clip) !== 'page') throw new Error(`prop: ${op.id} is not a page clip`);
      if (typeof op.at !== 'string' || !op.at) throw new Error('prop: give at (a CSS selector of the page)');
      const list = clip.overrides ? [...clip.overrides] : [];
      const k = list.findIndex((e) => e.at === op.at && (e.n ?? 1) === (op.n ?? 1));
      const was = k >= 0 ? list[k] : { at: op.at, ...(op.n ? { n: op.n } : {}) };
      const next = { ...was, ...(op.text != null ? { text: String(op.text) } : {}), ...(op.t ? { t: op.t } : {}), ...(op.s != null ? { s: op.s } : {}), ...(op.r != null ? { r: op.r } : {}),
        ...(op.style ? { style: { ...(was.style ?? {}), ...op.style } } : {}) };
      if (k >= 0) list[k] = next; else list.push(next);
      clip.overrides = list;
      return `${op.id} ${op.at}: ${JSON.stringify(Object.fromEntries(Object.entries(op).filter(([key]) => !['op', 'id', 'at'].includes(key))))}`;
    }
    case 'track': {
      if (op.add != null) { const t = { clips: [] }; if (op.add === 'top') doc.tracks.unshift(t); else if (Number.isInteger(op.add)) doc.tracks.splice(op.add, 0, t); else doc.tracks.push(t); return 'track added'; }
      if (op.remove != null) { if (doc.tracks[op.remove].clips.length) throw new Error(`T${op.remove} is not empty`); doc.tracks.splice(op.remove, 1); return `T${op.remove} removed`; }
      for (const [k, f, v] of [['lock', 'locked', true], ['unlock', 'locked', false], ['mute', 'muted', true], ['unmute', 'muted', false], ['hide', 'hidden', true], ['show', 'hidden', false]]) {
        if (op[k] != null) { if (v) doc.tracks[op[k]][f] = true; else delete doc.tracks[op[k]][f]; return `T${op[k]} ${k}`; }
      }
      throw new Error('track: add | remove | lock | unlock | mute | unmute | hide | show');
    }
    default:
      throw new Error(`no operation "${o}" (add move trim len set delete dup split ramp freeze kf fade ripple track cue prop lock slip roll slide grade)`);
  }
}

/** apply operations atomically; returns lines */
export function edit(dir, ops, { dry = false } = {}) {
  const { path, text, doc } = load(dir);
  const native = prober(dir);
  const list = Array.isArray(ops) ? ops : [ops];
  const pending = new Map();
  const said = list.map((op) => apply(doc, op, native, dir, pending));
  /* every overlap at once (not the first only), so the next edit can fix them together */
  const bad = doc.tracks.flatMap((tr, i) => (tr.captions ? [] : overlapsOf(tr, native).map((o) => `T${i}: ${o}`)));
  if (bad.length) throw new Error(`clips on one track may not overlap: ${bad.join('; ')}. Fix all of them in one edit (e.g. len or move): nothing was written`);
  const next = filmHtml(doc, text);
  const check = readFilmFile(next);
  if (!check.doc) throw new Error(`the edit would break ${FILM_FILE}: ${check.problems.join('; ')}: nothing was written`);
  native.save();
  if (!dry) {
    const touched = [...pending.keys(), ...(next !== text ? [path] : [])];
    if (touched.length) remember(dir, `edit ${list.map((op) => op.op + (op.id ? ' ' + op.id : '')).join(', ')}`, touched);
    for (const [file, vtt] of pending) writeFileSync(file, writeVtt(vtt));
    if (next !== text) writeFileSync(path, next);
  }
  return [...said.map((s) => (dry ? '(dry) ' : '') + s), '', timeline(dir)];
}

function parseOps(arg) {
  if (!arg) throw new Error("give operations: opsgen edit '{\"op\":\"move\",\"id\":\"x\",\"at\":2}' (or @file.json)");
  const raw = arg.startsWith('@') ? readFileSync(arg.slice(1), 'utf8') : arg;
  return JSON.parse(raw);
}

/** CLI: opsgen tl / opsgen edit (raw argv after the command) */
export function agentCommand(cmd, argv) {
  const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
  const has = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };
  try {
    const film = flag('--film');
    const json = has('--json');
    const dry = has('--dry');
    const dir = filmDir(film);
    if (cmd === 'undo' || cmd === 'redo') return { code: 0, lines: [(cmd === 'undo' ? undo : redo)(dir), '', timeline(dir)] };
    if (cmd === 'tl') {
      const t = timeline(dir, json);
      return { code: 0, lines: [json ? JSON.stringify(t) : t] };
    }
    return { code: 0, lines: edit(dir, parseOps(argv[0]), { dry }) };
  } catch (e) {
    return { code: 1, lines: [`opsgen ${cmd}: ${e instanceof Error ? e.message : e}`] };
  }
}
