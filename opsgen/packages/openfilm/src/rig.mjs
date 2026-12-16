// @ts-check
/**
 * OpsGen Rig on the command line: After-Effects-style rigs (nulls, parenting, 3D camera, keyframes, motion paths,
 * text animators, tracking) as JSON documents that become self-contained film pages.
 *
 *   opsgen rig page <scene.rig.json> [--out scene.html]   the film page (rig.js inlined; window.film.frame(t))
 *   opsgen rig edit <scene.rig.json> [--port 4790]        the visual rig editor in the browser (viewport, gizmos,
 *                                                         multi-select, layer tree with parenting, keyframe timeline)
 *   opsgen rig track <video> --box x,y,w,h [--from s] [--to s] [--comp W,H] --out track.json
 *   opsgen rig new <scene.rig.json> [--w 1080 --h 1920 --dur 6]
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve, basename, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const RIG_DIR = join(HERE, '..', 'rig');
const rigJs = () => readFileSync(join(RIG_DIR, 'rig.js'), 'utf8');

/** A rig document as a self-contained film page. @param {any} doc @param {{ title?: string, head?: string }} [o] */
export function rigPage(doc, o = {}) {
  const fonts = (doc.fonts ?? []).map((/** @type {string} */ f) => `<link rel="stylesheet" href="${f}">`).join('');
  const data = JSON.stringify(doc).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${o.title ?? doc.name ?? 'rig'}</title>${fonts}
<style>html,body{margin:0;width:${doc.w}px;height:${doc.h}px;overflow:hidden;background:${doc.pageBg ?? 'transparent'}}${doc.css ?? ''}</style>${o.head ?? ''}</head>
<body><div id="rig"></div><script>${rigJs()}</script><script>Rig.page(${data});</script></body></html>`;
}

/** Write the page beside the rig file. @param {string} file @param {string} [out] */
export function writeRigPage(file, out) {
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  const to = out ?? file.replace(/\.rig\.json$|\.json$/, '') + '.html';
  writeFileSync(to, rigPage(doc));
  return to;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.gif': 'image/gif' };

/** The rig editor: a local server (127.0.0.1 only) over the rig file's folder. @param {string} file @param {number} port */
export function rigEdit(file, port = 4790) {
  const abs = resolve(file);
  const root = basename(dirname(abs)) === 'cards' ? dirname(dirname(abs)) : dirname(abs); // a reel's rig lives in cards/ and uses ../assets
  if (!existsSync(abs)) writeFileSync(abs, JSON.stringify(blankRig(), null, 1));
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    try {
      if (url.pathname === '/' || url.pathname === '/__rig/editor') return send(200, readFileSync(join(RIG_DIR, 'editor.html')), TYPES['.html']);
      if (url.pathname === '/__rig/rig.js') return send(200, rigJs(), TYPES['.js']);
      if (url.pathname === '/__rig/doc') return send(200, JSON.stringify({ ...JSON.parse(readFileSync(abs, 'utf8')), __file: abs }));
      if (url.pathname === '/__rig/save' && req.method === 'POST') {
        let body = '';
        req.on('data', (d) => { body += d; if (body.length > 20e6) req.destroy(); });
        req.on('end', () => {
          try { const doc = JSON.parse(body); writeFileSync(abs, JSON.stringify(doc, null, 1)); const page = writeRigPage(abs); send(200, JSON.stringify({ ok: true, page })); }
          catch (e) { send(400, JSON.stringify({ error: /** @type {Error} */ (e).message })); }
        });
        return;
      }
      const p = normalize(join(root, decodeURIComponent(url.pathname)));
      if (!p.startsWith(root + sep) || !existsSync(p) || !statSync(p).isFile()) return send(404, 'not here', 'text/plain');
      res.writeHead(200, { 'content-type': TYPES[extname(p).toLowerCase()] ?? 'application/octet-stream' });
      createReadStream(p).pipe(res);
    } catch (e) { send(500, JSON.stringify({ error: /** @type {Error} */ (e).message })); }
  });
  server.listen(port, '127.0.0.1');
  return { server, url: `http://127.0.0.1:${port}/` };
}

export const blankRig = (w = 1080, h = 1920, dur = 6) => ({ w, h, dur, fps: 30, bg: '#0d0d0f', layers: [
  { id: 'cam', name: 'Camera', type: 'camera', props: { position: [w / 2, h / 2, -1700], poi: [w / 2, h / 2, 0], zoom: 1700 } },
  { id: 'ctrl', name: 'Controller', type: 'null', props: { position: [w / 2, h / 2, 0], rotation: { k: [{ t: 0, v: [0, -18, 0], e: 'easy' }, { t: dur, v: [0, 18, 0] }] } } },
  { id: 'title', name: 'Title', type: 'text', parent: 'ctrl', threeD: true, text: 'OPSGEN RIG', style: { fontSize: '120px', fontWeight: '900', color: '#fff', fontFamily: 'Inter, system-ui, sans-serif' }, props: { position: [-380, -80, 0] }, animator: { by: 'char', from: { y: 80, opacity: 0, blur: 12, rotX: -70 }, stagger: 0.04, dur: 0.6 } },
] });

/** Track a box in a video (OpenCV CSRT, in the OpenMontage venv when present). @param {string[]} args */
function track(args) {
  const py = [join(homedir(), 'video-production-workbench', 'OpenMontage', '.venv', 'Scripts', 'python.exe'), join(homedir(), 'video-production-workbench', 'OpenMontage', '.venv', 'bin', 'python'), 'python'].find((p) => p === 'python' || existsSync(p));
  return new Promise((done) => {
    execFile(/** @type {string} */ (py), [join(RIG_DIR, 'track.py'), ...args], { windowsHide: true, maxBuffer: 8 << 20 }, (err, out, errOut) => done({ code: err ? 1 : 0, lines: [String(out || errOut).trim()] }));
  });
}

/** `opsgen rig …`. @param {string[]} args */
export async function rigCommand(args) {
  const [sub, ...rest] = args;
  const opt = (/** @type {string} */ n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
  const file = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
  if (sub === 'page' && file) return { code: 0, lines: [writeRigPage(resolve(file), opt('out'))] };
  if (sub === 'new' && file) {
    mkdirSync(dirname(resolve(file)), { recursive: true });
    writeFileSync(resolve(file), JSON.stringify(blankRig(Number(opt('w') ?? 1080), Number(opt('h') ?? 1920), Number(opt('dur') ?? 6)), null, 1));
    return { code: 0, lines: [resolve(file), writeRigPage(resolve(file))] };
  }
  if (sub === 'edit' && file) {
    const { url } = rigEdit(file, Number(opt('port') ?? 4790));
    console.log(`Rig editor: ${url}  (Ctrl+C to stop)`);
    await new Promise(() => {});
  }
  if (sub === 'track') return track(rest);
  return { code: 2, lines: ['opsgen rig page <scene.rig.json> [--out x.html] | edit <scene.rig.json> [--port 4790] | new <scene.rig.json> [--w --h --dur] | track <video> --box x,y,w,h --out track.json [--from s --to s --comp W,H]'] };
}
