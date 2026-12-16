/**
 * The edit as an editable project for another editor (invideo's "Editable project" export): Final Cut Pro
 * (FCPXML 1.9), Premiere Pro (FCP7 XML, xmeml 5) and DaVinci Resolve / anything OpenTimelineIO reads (.otio).
 * Media clips only — video, image and sound files, with their place, their in point and their length; pages (motion
 * graphics, text), looks and effects stay OpsGen's and are counted as skipped. Times are whole frames at the film's
 * frame rate. Pure: no DOM, so `node --test` runs it.
 */

export type InterchangeClip = { id: string; title?: string; kind: string; src?: string; startMs: number; endMs: number; inMs?: number; speed?: number; off?: boolean };
export type InterchangeTrack = { name?: string | null; badge?: string; hidden?: boolean; muted?: boolean; blocks: readonly InterchangeClip[] };
export type InterchangeInput = { name: string; fps: number; width: number; height: number; root: string; tracks: readonly InterchangeTrack[] };

const SOUND = new Set(['voice', 'sfx', 'music', 'audio']);
const MEDIA = /\.(mp4|mov|m4v|webm|mkv|avi|mxf|png|jpe?g|webp|gif|tiff?|wav|mp3|m4a|aac|flac|ogg|aif+)$/i;
const IMAGE = /\.(png|jpe?g|webp|gif|tiff?)$/i;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fileUrl = (root: string, src: string) => `file://${root.startsWith('/') ? '' : '/'}${`${root.replace(/\\/g, '/').replace(/\/$/, '')}/${src}`.split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:')}`;
const baseName = (p: string) => p.split('/').pop() ?? p;

type Placed = { id: string; name: string; src: string; url: string; image: boolean; audio: boolean; start: number; len: number; inF: number; lane: number };

/** The media clips placed in frames: video lanes 1… from the bottom track up, sound lanes -1… down. */
export function placeClips(input: InterchangeInput): { video: Placed[]; audio: Placed[]; skipped: number; total: number } {
  const f = (ms: number) => Math.round((ms * input.fps) / 1000);
  const video: Placed[] = [], audio: Placed[] = [];
  let skipped = 0, total = 0;
  const visual = input.tracks.filter((t) => t.blocks.some((b) => !SOUND.has(b.kind))).reverse();
  const sound = input.tracks.filter((t) => t.blocks.some((b) => SOUND.has(b.kind)));
  const place = (t: InterchangeTrack, lane: number, isAudio: boolean) => {
    for (const b of t.blocks) {
      if (isAudio !== SOUND.has(b.kind)) continue;
      if (!b.src || !MEDIA.test(b.src) || b.off) { skipped++; continue; }
      const start = f(b.startMs), len = Math.max(1, f(b.endMs) - start);
      total = Math.max(total, start + len);
      (isAudio ? audio : video).push({ id: b.id, name: b.title || baseName(b.src), src: b.src, url: fileUrl(input.root, b.src), image: IMAGE.test(b.src), audio: isAudio, start, len, inF: f(b.inMs ?? 0), lane });
    }
  };
  visual.forEach((t, i) => place(t, i + 1, false));
  sound.forEach((t, i) => place(t, -(i + 1), true));
  return { video, audio, skipped, total };
}

const assetsOf = (clips: Placed[]) => {
  const m = new Map<string, { id: string; url: string; name: string; image: boolean; audio: boolean; dur: number }>();
  for (const c of clips) {
    const a = m.get(c.src) ?? { id: `a${m.size + 1}`, url: c.url, name: baseName(c.src), image: c.image, audio: c.audio, dur: 0 };
    a.dur = Math.max(a.dur, c.inF + c.len);
    m.set(c.src, a);
  }
  return m;
};

/** Final Cut Pro: FCPXML 1.9. A gap the length of the film on the spine; every clip connected to it on its lane. */
export function toFcpxml(input: InterchangeInput): string {
  const { video, audio, total } = placeClips(input);
  const all = [...video, ...audio];
  const t = (frames: number) => `${frames}/${input.fps}s`;
  const assets = assetsOf(all);
  const res = [...assets.values()].map((a) => `    <asset id="${a.id}" name="${esc(a.name)}" start="0s" duration="${t(Math.max(1, a.dur))}" hasVideo="${a.audio ? 0 : 1}" hasAudio="${a.image ? 0 : 1}" format="r1"><media-rep kind="original-media" src="${esc(a.url)}"/></asset>`).join('\n');
  const clips = all.map((c) => `            <asset-clip ref="${assets.get(c.src)!.id}" lane="${c.lane}" name="${esc(c.name)}" offset="${t(c.start)}" start="${t(c.inF)}" duration="${t(c.len)}"/>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.9">
  <resources>
    <format id="r1" name="FFVideoFormat${input.height}p${input.fps}" frameDuration="1/${input.fps}s" width="${input.width}" height="${input.height}"/>
${res}
  </resources>
  <library>
    <event name="${esc(input.name)}">
      <project name="${esc(input.name)}">
        <sequence format="r1" duration="${t(Math.max(1, total))}" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k">
          <spine>
            <gap name="Gap" offset="0s" start="0s" duration="${t(Math.max(1, total))}">
${clips}
            </gap>
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>
`;
}

/** Premiere Pro (and Resolve, Avid via import): FCP7 XML, xmeml version 5. */
export function toXmeml(input: InterchangeInput): string {
  const { video, audio, total } = placeClips(input);
  const assets = assetsOf([...video, ...audio]);
  const rate = `<rate><timebase>${input.fps}</timebase><ntsc>FALSE</ntsc></rate>`;
  const seen = new Set<string>();
  const file = (c: Placed) => {
    const a = assets.get(c.src)!;
    if (seen.has(a.id)) return `<file id="${a.id}"/>`;
    seen.add(a.id);
    return `<file id="${a.id}"><name>${esc(a.name)}</name><pathurl>${esc(a.url)}</pathurl>${rate}<duration>${Math.max(1, a.dur)}</duration><media>${a.audio ? '' : '<video/>'}${a.image ? '' : '<audio/>'}</media></file>`;
  };
  const tracksOf = (clips: Placed[], lanes: number[]) => lanes.map((lane) => `        <track>\n${clips.filter((c) => c.lane === lane).map((c, i) =>
    `          <clipitem id="${esc(c.id)}-${lane}-${i}"><name>${esc(c.name)}</name><enabled>TRUE</enabled><duration>${Math.max(c.inF + c.len, assets.get(c.src)!.dur)}</duration>${rate}<start>${c.start}</start><end>${c.start + c.len}</end><in>${c.inF}</in><out>${c.inF + c.len}</out>${file(c)}</clipitem>`).join('\n')}\n        </track>`).join('\n');
  const vl = [...new Set(video.map((c) => c.lane))].sort((a, b) => a - b), al = [...new Set(audio.map((c) => c.lane))].sort((a, b) => b - a);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="sequence-1">
    <name>${esc(input.name)}</name>
    <duration>${Math.max(1, total)}</duration>
    ${rate}
    <timecode>${rate}<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>
    <media>
      <video>
        <format><samplecharacteristics>${rate}<width>${input.width}</width><height>${input.height}</height><pixelaspectratio>square</pixelaspectratio></samplecharacteristics></format>
${tracksOf(video, vl)}
      </video>
      <audio>
${tracksOf(audio, al)}
      </audio>
    </media>
  </sequence>
</xmeml>
`;
}

/** DaVinci Resolve and any OpenTimelineIO reader: .otio JSON (Timeline.1, Stack.1, Track.1, Clip.1, Gap.1). */
export function toOtio(input: InterchangeInput): string {
  const { video, audio } = placeClips(input);
  const rt = (v: number) => ({ OTIO_SCHEMA: 'RationalTime.1', rate: input.fps, value: v });
  const range = (s: number, d: number) => ({ OTIO_SCHEMA: 'TimeRange.1', start_time: rt(s), duration: rt(d) });
  const track = (clips: Placed[], lane: number, kind: 'Video' | 'Audio') => {
    const children: unknown[] = [];
    let at = 0;
    for (const c of clips.filter((x) => x.lane === lane).sort((a, b) => a.start - b.start)) {
      if (c.start < at) continue; /* an overlap on one lane cannot be said in OTIO: kept the first */
      if (c.start > at) children.push({ OTIO_SCHEMA: 'Gap.1', name: '', source_range: range(0, c.start - at), effects: [], markers: [], metadata: {} });
      children.push({ OTIO_SCHEMA: 'Clip.1', name: c.name, source_range: range(c.inF, c.len), effects: [], markers: [], metadata: { opsgen: { id: c.id } },
        media_reference: { OTIO_SCHEMA: 'ExternalReference.1', target_url: c.url, available_range: null, metadata: {} } });
      at = c.start + c.len;
    }
    return { OTIO_SCHEMA: 'Track.1', name: `${kind === 'Video' ? 'V' : 'A'}${Math.abs(lane)}`, kind, children, effects: [], markers: [], metadata: {}, source_range: null };
  };
  const vl = [...new Set(video.map((c) => c.lane))].sort((a, b) => a - b), al = [...new Set(audio.map((c) => c.lane))].sort((a, b) => b - a);
  return `${JSON.stringify({
    OTIO_SCHEMA: 'Timeline.1', name: input.name, global_start_time: rt(0), metadata: { opsgen: { width: input.width, height: input.height } },
    tracks: { OTIO_SCHEMA: 'Stack.1', name: 'tracks', children: [...vl.map((l) => track(video, l, 'Video')), ...al.map((l) => track(audio, l, 'Audio'))], effects: [], markers: [], metadata: {}, source_range: null },
  }, null, 2)}\n`;
}
