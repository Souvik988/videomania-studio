"""Run the bundled, attributed GL Transitions sources on two moving clips."""
import os
import sys
import re
import subprocess
import zipfile
from contextlib import ExitStack, contextmanager
from pathlib import Path

import vm_env

PACK = vm_env.SKILL_DIR / "atlas/gl-transitions.zip"
VERTEX = """#version 330
out vec2 atlasUV;
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    atlasUV = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}"""
HEAD = """#version 330
#define texture2D texture
uniform sampler2D atlasFrom, atlasTo;
uniform float progress, ratio;
in vec2 atlasUV;
out vec4 atlasResult;
vec4 getFromColor(vec2 uv){return texture(atlasFrom,uv);}
vec4 getToColor(vec2 uv){return texture(atlasTo,uv);}
"""


def compile_shader(ctx, name, params):
    with zipfile.ZipFile(PACK) as pack:
        src = pack.read(name + ".glsl").decode("utf-8-sig")
    values = dict(params)
    def declare(match):
        kind, key, default = match.groups()
        if key not in values:
            return "const " + kind + " " + key + " = " + default.strip().rstrip(";") + ";"
        raw = values.pop(key)
        if not re.fullmatch(r"(true|false|[-+.\deE]+(,[-+.\deE]+)*)", raw):
            raise ValueError(f"Invalid {kind} value for {key}")
        return f"const {kind} {key} = {kind}({raw});"
    src = re.sub(r"uniform\s+(\w+)\s+(\w+)\s*;\s*//\s*=\s*([^\r\n/]+)", declare, src)
    if values:
        raise ValueError("Unknown shader parameters: " + ", ".join(values))
    return ctx.program(vertex_shader=VERTEX, fragment_shader=HEAD + src +
                       "\nvoid main(){vec4 c=transition(atlasUV); atlasResult=vec4(c.rgb*c.a,1.0);}")


@contextmanager
def gpu():
    try:
        import moderngl
    except ImportError as e:
        raise RuntimeError("Install moderngl in the production Python environment to render GLSL transitions") from e
    backend = {"backend": "egl"} if sys.platform.startswith("linux") and not os.environ.get("DISPLAY") else {}
    ctx = moderngl.create_standalone_context(**backend)
    try:
        yield ctx
    finally:
        ctx.release()


class FrameRenderer:
    def __init__(self, ctx, name, size, params, mask=None):
        from PIL import Image
        self.program = prog = compile_shader(ctx, name, params)
        self.vao = ctx.vertex_array(prog, [])
        self.fbo = ctx.simple_framebuffer(size, components=3)
        self.fbo.use()
        self.inputs = []
        for i, slot in enumerate(("atlasFrom", "atlasTo")):
            tex = ctx.texture(size, 3)
            tex.repeat_x = tex.repeat_y = False
            tex.use(i)
            prog[slot].value = i
            self.inputs.append(tex)
        for key in ("displacementMap", "luma"):
            if key in prog:
                if not mask:
                    raise ValueError(f"{name} needs --mask with a {key} image")
                with Image.open(mask) as im:
                    im = im.convert("RGB").resize(size).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                    self.map_texture = ctx.texture(size, 3, im.tobytes())
                    self.map_texture.use(2)
                    prog[key].value = 2
        if "ratio" in prog:
            prog["ratio"].value = size[0] / size[1]
        self.ctx = ctx

    def frame(self, first, second, progress):
        for tex, data in zip(self.inputs, (first, second)):
            tex.write(data)
        self.program["progress"].value = progress
        self.vao.render(vertices=3)
        return self.fbo.read(components=3, alignment=1)


def render_overlap(name, a, temp, first, second):
    from fractions import Fraction
    from vm_atlas_adapters import transition_graph
    video = next(s for s in first["streams"] if s["codec_type"] == "video")
    fps = video.get("avg_frame_rate") or "30"
    if fps == "0/0":
        fps = "30"
    rate = float(Fraction(fps))
    duration = float(video.get("duration") or first["format"]["duration"])
    # Build the same normalized audio mix and clip geometry as the native xfade path.
    graph = transition_graph(first, second, a.duration, "fade")
    frames = max(2, round(a.duration * rate))
    offset = duration - a.duration
    w, h = (int(video[k]) // 2 * 2 for k in ("width", "height"))
    params = {}
    for param in a.param:
        key, sep, value = param.partition("=")
        if not sep:
            raise ValueError("--param needs name=value")
        params[key] = value
    overlap = temp / "overlap.mkv"
    scale = (f"fps={fps},scale={w}:{h}:force_original_aspect_ratio=decrease,"
             f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1,vflip,tpad=stop_mode=clone:stop_duration=1")
    with gpu() as ctx, ExitStack() as stack:
        renderer = FrameRenderer(ctx, name, (w, h), params, a.mask)
        def process(args, **kw):
            proc = subprocess.Popen(["ffmpeg", "-v", "error", "-nostdin", *args], **kw)
            def close():
                for stream in (proc.stdout, proc.stdin):
                    if stream:
                        stream.close()
                if proc.poll() is None:
                    proc.kill()
                proc.wait()
            stack.callback(close)
            return proc
        sources = [process(["-ss", str(t), "-i", str(path), "-vf", scale, "-frames:v", str(frames),
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
                   for t, path in ((offset, a.input), (0, a.next))]
        encoder = process(["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", fps,
                           "-i", "-", "-vf", "vflip", "-c:v", "ffv1", str(overlap)], stdin=subprocess.PIPE)
        for i in range(frames):
            pair = [p.stdout.read(w*h*3) for p in sources]
            if any(len(buf) != w*h*3 for buf in pair):
                raise ValueError("A clip ended before the shader overlap")
            encoder.stdin.write(renderer.frame(*pair, i/(frames-1)))
        encoder.stdin.close()
        if encoder.wait() or any(p.wait() for p in sources):
            raise RuntimeError("FFmpeg failed to process the shader overlap")
    prefix, _, suffix = graph.partition("[v0][v1]xfade=")
    _, _, audio = suffix.partition("[v];")
    graph = (prefix + f"[v0]trim=end={offset},setpts=PTS-STARTPTS[outgoing];"
             f"[v1]trim=start={a.duration},setpts=PTS-STARTPTS[incoming];"
             f"[2:v]format=yuv444p,setsar=1,settb=AVTB,setpts=PTS-STARTPTS[mid];"
             "[outgoing][mid][incoming]concat=n=3:v=1:a=0,format=yuv420p[v];" + audio)
    return ["-i", str(a.next), "-i", str(overlap), "-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-r", fps]
