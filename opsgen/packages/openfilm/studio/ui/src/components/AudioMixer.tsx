/**
 * The Audio page's track mixer (invideo's Audio Track Mixer, in the Opscode system): one strip per track that carries
 * sound and the MAIN bus. A strip: name, audio FX slot, routing (→ MAIN), pan, its gain in dB with a fader, a pixel
 * meter, mute and solo. Writes are real edits of film.html: the fader scales every clip's `volume` on the track (one
 * undo step), M is the track's `muted`, S the editor's solo. Pan and FX are not in film.html yet: shown, not editable.
 */
import * as React from 'react';
import type { Op } from '@/api';
import type { MixSamples } from '@/editor/player';
import type { TimelineBlock, TimelineTrack } from '@/lib/timeline-layout';

const SOUND = new Set(['audio', 'voice', 'sfx', 'music']);
const soundBlocks = (tr: TimelineTrack) => tr.blocks.filter((b) => b.clipId && (SOUND.has(b.kind) || (b.kind === 'video' && (b as TimelineBlock & { ownAudio?: boolean }).ownAudio !== false)));
const toDb = (v: number) => (v <= 0.0001 ? -Infinity : 20 * Math.log10(v));
const fromDb = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20));
const fmtDb = (db: number) => (db === -Infinity ? '-∞' : `${db > 0 ? '+' : ''}${db.toFixed(1)}`);
const CELLS = 22;

function PixelMeter({ level }: { level: number }) {
  const lit = Math.round(Math.max(0, Math.min(1, level)) * CELLS);
  return (
    <div className="oc-vmeter" aria-hidden>
      {Array.from({ length: CELLS }, (_, i) => <i key={i} className={i < lit ? (i >= CELLS - 2 ? 'clip' : i >= CELLS - 6 ? 'hot' : 'on') : ''} />)}
    </div>
  );
}

/** A level 0–1 from samples, on a dB scale from -48 to 0. */
const levelOf = (s: Float32Array | undefined) => {
  if (!s?.length) return 0;
  let peak = 0;
  for (let i = 0; i < s.length; i += 4) peak = Math.max(peak, Math.abs(s[i]!));
  const db = 20 * Math.log10(peak || 1e-6);
  return Math.max(0, (db + 48) / 48);
};

function Strip({ name, main, gainDb, onGain, muted, onMute, solo, onSolo, level, clips }: {
  name: string; main?: boolean; gainDb: number; onGain?: (db: number) => void; muted?: boolean; onMute?: () => void;
  solo?: boolean; onSolo?: () => void; level: [number, number]; clips?: number;
}) {
  const [drag, setDrag] = React.useState<number | null>(null);
  const shown = drag ?? (gainDb === -Infinity ? -60 : gainDb);
  return (
    <div className={`oc-strip ${main ? 'main' : ''}`} data-mixer-strip={name}>
      <div className="name" title={name}>{name}</div>
      <div className="slot" title="Audio FX: not in film.html yet">Audio FX</div>
      <div className="slot" title="Routing">→ MAIN</div>
      <div className="oc-knob" style={{ ['--a' as string]: '0deg', opacity: 0.55 }} title="Pan: centre (not in film.html yet)" />
      <div className="oc-mono text-[11px] text-[var(--oc-muted)]">{fmtDb(drag ?? gainDb)} dB</div>
      <div className="flex items-end gap-1.5">
        <input type="range" className="oc-fader" min={-60} max={12} step={0.5} value={shown} disabled={!onGain}
          aria-label={`${name} gain`}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={() => { if (drag != null) { onGain?.(drag); setDrag(null); } }}
          onKeyUp={() => { if (drag != null) { onGain?.(drag); setDrag(null); } }}
          onDoubleClick={() => onGain?.(0)} />
        <PixelMeter level={level[0]} />
        <PixelMeter level={level[1]} />
      </div>
      <div className="flex gap-1">
        {onMute ? <button type="button" className="oc-ib" style={{ width: 26, height: 22 }} aria-pressed={Boolean(muted)} onClick={onMute} title="Mute">M</button> : null}
        {onSolo ? <button type="button" className="oc-ib" style={{ width: 26, height: 22 }} aria-pressed={Boolean(solo)} onClick={onSolo} title="Solo">S</button> : null}
      </div>
      {clips != null ? <div className="oc-mono text-[10.5px] text-[var(--oc-subtle)]">{clips} clip{clips === 1 ? '' : 's'}</div> : null}
    </div>
  );
}

export function AudioMixer({ tracks, levels, playing, timeMs, edit, solo, onSolo }: {
  tracks: readonly TimelineTrack[];
  levels: () => MixSamples | null;
  playing: boolean;
  timeMs: number;
  edit: (ops: Op[], label: string) => Promise<string | null>;
  solo?: ReadonlySet<number>;
  onSolo?: (docIndex: number) => void;
}) {
  const [mix, setMix] = React.useState<[number, number]>([0, 0]);
  React.useEffect(() => {
    if (!playing) { setMix([0, 0]); return; }
    let raf = 0, last = 0;
    const tick = (now: number) => {
      if (now - last > 50) { const s = levels(); setMix([levelOf(s?.[0]), levelOf(s?.[1])]); last = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, levels]);

  const rows = tracks.map((tr) => ({ tr, clips: soundBlocks(tr) })).filter((r) => r.clips.length);
  return (
    <div data-audio-mixer="" data-px-reveal="" className="oc absolute inset-0 z-[5] flex flex-col overflow-hidden bg-[var(--oc-bg)]">
      <div className="oc-head"><span className="oc-title">Audio Track Mixer</span><span className="oc-sub">{rows.length} tracks with sound · gain writes each clip's volume</span>{playing ? <span className="oc-bars ml-auto" aria-label="Playing"><i /><i /><i /><i /></span> : null}</div>
      {!rows.length ? (
        <div className="m-4 oc-empty"><b>No sound yet</b>Tracks with voice, music, sounds or videos with their own sound get a strip here.</div>
      ) : (
        <div className="oc-stagger flex min-h-0 flex-1 gap-2 overflow-x-auto p-3">
          {rows.map(({ tr, clips }) => {
            const vols = clips.map((b) => b.volume ?? 1);
            const avg = vols.reduce((a, b) => a + b, 0) / vols.length;
            const sounding = playing && !tr.muted && clips.some((b) => timeMs >= b.startMs && timeMs < b.endMs);
            const lv: [number, number] = sounding ? [mix[0] * Math.min(1, avg), mix[1] * Math.min(1, avg)] : [0, 0];
            return (
              <Strip key={tr.lane} name={[tr.badge, tr.name].filter(Boolean).join(' ') || tr.lane} gainDb={toDb(avg)} clips={clips.length} level={lv}
                muted={tr.muted}
                {...(tr.docIndex != null ? { onMute: () => void edit([{ op: 'track', track: tr.docIndex!, field: 'muted', value: !tr.muted }], tr.muted ? 'Unmute track' : 'Mute track') } : {})}
                {...(tr.docIndex != null && onSolo ? { onSolo: () => onSolo(tr.docIndex!), solo: solo?.has(tr.docIndex) ?? false } : {})}
                onGain={(db) => {
                  const ratio = avg > 0 ? fromDb(db) / avg : fromDb(db);
                  const ops: Op[] = [{ op: 'props', edits: clips.map((b) => ({ clip: b.clipId!, prop: 'volume', value: Math.max(0, Math.min(4, Math.round((avg > 0 ? (b.volume ?? 1) * ratio : fromDb(db)) * 1000) / 1000)) })) }];
                  void edit(ops, 'Track gain');
                }} />
            );
          })}
          <div className="mx-1 w-px shrink-0 bg-[var(--oc-border)]" />
          <Strip name="MAIN" main gainDb={0} level={mix} />
        </div>
      )}
    </div>
  );
}
