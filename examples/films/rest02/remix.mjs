// Offline audio mixer: rebuilds the film's soundtrack from index.html's <audio> clips (voice, score, every SFX cue)
// so a sound fix can be remuxed onto an existing render instead of re-rendering 37 minutes of picture.
//   node remix.mjs                 → out/mix-full.wav, out/mix-voice.wav, out/mix-rest.wav (rest = music + sfx)
//   node remix.mjs --mux in.mp4 out.mp4   → also copies in.mp4's video and lays mix-full.wav under it
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const html = fs.readFileSync('index.html', 'utf8');
const D = 117.6;
const clips = [...html.matchAll(/<audio([^>]*)>/g)].map(([, a]) => {
  const at = (k) => (a.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
  return { id: at('id'), src: at('src'), start: +at('data-start'), dur: +at('data-duration'),
    from: +(at('data-media-start') || 0), vol: +at('data-volume'), fout: +(at('data-fade-out') || 0) };
});

// mono sources go to both channels at full level (the browser's upmix), not ffmpeg's −3 dB pan law
const chans = new Map();
const isMono = (src) => {
  if (!chans.has(src)) chans.set(src, execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', src]).toString().trim().startsWith('1'));
  return chans.get(src);
};

function mix(list, out) {
  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  const fl = [];
  list.forEach((c, i) => {
    args.push('-i', c.src);
    const ms = Math.round(c.start * 1000);
    const up = isMono(c.src) ? 'aresample=48000,pan=stereo|c0=c0|c1=c0' : 'aformat=sample_rates=48000:channel_layouts=stereo';
    let f = `[${i}:a]${up},atrim=${c.from}:${(c.from + c.dur).toFixed(3)},asetpts=PTS-STARTPTS`;
    if (c.fout) f += `,afade=t=out:st=${(c.dur - c.fout).toFixed(3)}:d=${c.fout}`;
    f += `,volume=${c.vol},adelay=${ms}|${ms}[a${i}]`;
    fl.push(f);
  });
  fl.push(`${list.map((_, i) => `[a${i}]`).join('')}amix=inputs=${list.length}:normalize=0:dropout_transition=0,apad=whole_dur=${D},atrim=0:${D}[out]`);
  const script = `out/${out}.filter.txt`;
  fs.writeFileSync(script, fl.join(';\n'));
  execFileSync('ffmpeg', [...args, '-/filter_complex', script, '-map', '[out]', '-c:a', 'pcm_s16le', `out/${out}.wav`], { stdio: 'inherit' });
  console.log('wrote', `out/${out}.wav`, list.length, 'clips');
}

const voice = clips.filter((c) => c.id === 'voice');
const rest = clips.filter((c) => c.id !== 'voice');
mix(voice, 'mix-voice');
mix(rest, 'mix-rest-dry');

// v2 speech-band duck: SFX cues bypassed the score's ducker, so hits and chimes could bury a word. Split the bed at
// 220 Hz, keep the low punch untouched, and let only the speech band (where words live) step back under the voice.
const q = ['-y', '-hide_banner', '-loglevel', 'error'];
execFileSync('ffmpeg', [...q, '-i', 'out/mix-rest-dry.wav', '-i', 'out/mix-voice.wav', '-filter_complex',
  '[0:a]asplit[r1][r2];[r1]lowpass=f=220:p=2[lo];[r2]highpass=f=220:p=2[hi];[1:a]asplit[k1][k2];' +
  '[hi][k1]sidechaincompress=threshold=0.012:ratio=5:attack=6:release=260:knee=4[hd];' +
  '[lo][hd]amix=inputs=2:normalize=0[rest];[rest]asplit[ro][rm];[rm][k2]amix=inputs=2:normalize=0[full]',
  '-map', '[ro]', '-c:a', 'pcm_s16le', 'out/mix-rest.wav', '-map', '[full]', '-c:a', 'pcm_s16le', 'out/mix-full.wav'], { stdio: 'inherit' });
console.log('wrote out/mix-rest.wav (ducked) + out/mix-full.wav');

const mux = process.argv.indexOf('--mux');
if (mux > 0) {
  const [inp, outp] = process.argv.slice(mux + 1, mux + 3);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', inp, '-i', 'out/mix-full.wav', '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', outp], { stdio: 'inherit' });
  console.log('muxed', outp);
}
