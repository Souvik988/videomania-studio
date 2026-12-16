/**
 * The Agent Lens workspace's data: all of it read from Studio's own API (the same state the agent's commands read),
 * polled lightly. Nothing here writes to the film: the agent edits through its commands, the person through Studio.
 */
import * as React from 'react';

export interface TlClip { id: string; kind: string; src: string; at: number; end: number; in: number; out: number | null; speed?: number; vol?: number; off?: boolean; style?: string }
export interface TlTrack { track: number; locked?: boolean; muted?: boolean; hidden?: boolean; captions?: string; clips: TlClip[] }
export interface Tl { stage: string; length: number; tracks: TlTrack[] }
export interface Film { folder: string; name: string; rev: string; stage: { w: number; h: number } }
export interface MediaFile { path: string; kind: string; size: number }
export interface LibItem { id: string; cat: string; group: string; name: string | Record<string, string>; kind: string; poster?: string; badge?: string; style?: string; tags?: string[] }
export interface Library { groups: Record<string, Array<{ id: string; name: Record<string, string> | string }>>; items: LibItem[] }

export const nameOf = (n: string | Record<string, string> | undefined) => (typeof n === 'string' ? n : n?.en ?? '');

export function useProjectId(): string | null {
  const read = () => /\/projects\/([^/?#]+)/.exec(location.pathname)?.[1] ?? null;
  const [id, setId] = React.useState(read);
  React.useEffect(() => {
    const t = setInterval(() => setId(read()), 800);
    return () => clearInterval(t);
  }, []);
  return id;
}

function usePoll<T>(url: string | null, ms: number, map: (body: any) => T): T | null {
  const [v, setV] = React.useState<T | null>(null);
  React.useEffect(() => {
    setV(null);
    if (!url) return;
    let stop = false;
    let last = '';
    const go = async () => {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) return;
        const text = await r.text();
        if (text !== last && !stop) { last = text; setV(map(JSON.parse(text))); }
      } catch { /* the next poll tries again */ }
    };
    void go();
    const t = setInterval(go, ms);
    return () => { stop = true; clearInterval(t); };
  }, [url, ms]);
  return v;
}

export const useFilm = (id: string | null) => usePoll<Film>(id ? `/api/projects/${id}` : null, 2500, (b) => ({
  folder: b.folder, rev: b.rev,
  /* a film exported by vm lives in <film>/openfilm: name it after the film */
  name: (() => { const parts = String(b.project?.path ?? '').split(/[\\/]/).filter(Boolean); const n = b.project?.name ?? parts.at(-1) ?? 'film'; return n === 'openfilm' && parts.length > 1 ? parts.at(-2)! : n; })(), stage: b.value?.stage ?? { w: 1920, h: 1080 },
}));
export interface LineEvent { ts: string; stage: string; role: string; status: 'start' | 'done' | 'wait' | 'fail'; detail: string }
export interface Research { niche?: string; reason?: string; references: Array<{ url: string; platform: string; family: string; views?: number }> }
export interface DirectedScene { id: string; start: number; end: number; line: string; camera: string }
export const useLens = (id: string | null) => usePoll<{ text: string; tl: Tl; line: LineEvent[]; research?: Research; scenes: DirectedScene[] }>(id ? `/api/projects/${id}/lens?json=1` : null, 1500, (b) => b);
export const useFiles = (id: string | null) => usePoll<MediaFile[]>(id ? `/api/projects/${id}/files` : null, 8000, (b) => b.files ?? []);
export const useLibrary = () => usePoll<Library>('/api/library', 60000, (b) => b);
export const useBrain = () => usePoll<{ lessons: Array<{ id: string; title: string; line: string }> }>(`/api/library/file?path=brain.json`, 60000, (b) => b);

export const libraryUrl = (rel: string) => `/api/library/file?path=${encodeURIComponent(rel)}&v=2`;
export const mediaUrl = (id: string, path: string, what: 'poster' | 'frame' | 'wave', extra = '') =>
  `/api/projects/${encodeURIComponent(id)}/media?what=${what}&path=${encodeURIComponent(path)}${extra}`;

const waves = new Map<string, Promise<{ duration: number; peaks: number[] } | null>>();
export function useWave(id: string | null, src: string | null) {
  const [w, setW] = React.useState<{ duration: number; peaks: number[] } | null>(null);
  React.useEffect(() => {
    if (!id || !src) return;
    const key = `${id}:${src}`;
    if (!waves.has(key)) waves.set(key, fetch(mediaUrl(id, src, 'wave')).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    let live = true;
    void waves.get(key)!.then((v) => { if (live) setW(v); });
    return () => { live = false; };
  }, [id, src]);
  return w;
}

export const tokensOf = (s: string) => Math.ceil(s.length / 4);

/** 00:00:12:08 at 30 fps */
export function timecode(t: number, fps = 30): string {
  const f = Math.floor((t % 1) * fps);
  const s = Math.floor(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}:${p(f)}`;
}
export function rulerLabel(t: number): string {
  const s = Math.floor(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}.${p(Math.round((t % 1) * 100))}`;
}
