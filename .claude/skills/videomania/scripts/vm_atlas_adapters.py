"""Resolve catalogue entries against this workstation and render into a new media file."""
import json
import math
import zipfile
import re
import tempfile
from functools import lru_cache
from pathlib import Path

import vm_env


@lru_cache(maxsize=1)
def filters():
    result = vm_env.run(["ffmpeg", "-hide_banner", "-filters"])
    return dict(re.findall(r"^\s*[.A-Z]{2,4}\s+(\w+)\s+([AVN|]+->[AVN|]+)", result.stdout, re.M))


@lru_cache(maxsize=1)
def transitions():
    output = vm_env.run(["ffmpeg", "-hide_banner", "-h", "filter=xfade"]).stdout
    return set(re.findall(r"^\s+(\w+)\s+\d+\s+[.A-Z]+\s", output, re.M))


@lru_cache(maxsize=1)
def shaders():
    from vm_atlas_gl import PACK
    with zipfile.ZipFile(PACK) as archive:
        return {name[:-5] for name in archive.namelist() if name.endswith(".glsl")}


def route(r):
    from vm_atlas_recipes import BY_ID, NEEDS
    if r["id"] in BY_ID:
        recipe = BY_ID[r["id"]]
        return {"adapter": "recipe", "recipe": recipe, "requires": NEEDS.get(recipe, "video clip")}
    group = r.get("research_group")
    name = r.get("name", "")
    if group == "ffmpeg":
        if name.startswith("xfade / ") or name == "xfade":
            transition = name.partition(" / ")[2] or "fade"
            return {"adapter": "xfade" if transition in transitions() else "unavailable", "transition": transition,
                    "requires": "two video clips"}
        ports = filters().get(name)
        kind = {"V->V": "video-filter", "A->A": "audio-filter", "A->V": "visualizer"}.get(ports)
        if not kind and ports and re.fullmatch(r"(?:A{2,}|V{2,}|N)->[AV]", ports):
            kind = "multi-input"
        return {"adapter": kind or ("filtergraph" if ports else "unavailable"),
                "filter": name, "ports": ports, "requires": r["prerequisites"]}
    if group == "gl_transitions":
        return {"adapter": "gl-transition" if name in shaders() else "requires-shader", "shader": name,
                "requires": "two video clips, ModernGL and OpenGL 3.3" +
                            (" and a map image" if name in ("DisplacementMap", "LumaWipe") else "")}
    host = r.get("software", "")
    if ("After Effects" in host or group == "vendors" and "Boris" in host) and r.get("entry_type", "").startswith("Documented"):
        return {"adapter": "after-effects-jsx", "requires": host, "availability": "resolved inside the host at application time"}
    return {"adapter": "construction", "requires": r.get("prerequisites", []),
            "outline": r.get("build_outline") or r.get("build_essentials")}


def export_jsx(r, output, preset=None):
    if route(r)["adapter"] != "after-effects-jsx" or output.suffix.lower() != ".jsx":
        raise ValueError("Choose an After Effects effect or preset and a new .jsx file")
    # A host lookup is essential: catalogue labels differ between products, versions and languages.
    names = json.dumps([r["name"], *r.get("aliases", [])], ensure_ascii=True)
    script = """(function () {
    var names = NAMES, comp = app.project.activeItem;
    if (!(comp instanceof CompItem) || comp.selectedLayers.length !== 1)
        throw Error("Select one layer in a composition.");
    var layer = comp.selectedLayers[0];
    app.beginUndoGroup("Video Mania Atlas");
    try {
        BODY
    } finally { app.endUndoGroup(); }
})();"""
    if "preset" in r["entry_type"]:
        body = """var file = GIVEN ? new File(GIVEN) : null;
        var found = [];
        function visit(folder) {
            if (!folder.exists) return;
            var entries = folder.getFiles();
            for (var n = 0; n < entries.length; n++) {
                var f = entries[n];
                if (f instanceof Folder && !f.alias) visit(f);
                else if (f instanceof File && /\\.ffx$/i.test(f.name)) {
                    var label = decodeURI(f.name).replace(/\\.ffx$/i, "").toLowerCase();
                    for (var k = 0; k < names.length; k++) {
                        if (names[k].toLowerCase() === label) { found.push(f); break; }
                    }
                }
            }
        }
        if (!file) {
            visit(new Folder(app.path + "/Presets"));
            if (found.length !== 1) throw Error("Supply the installed .ffx with --preset-file to resolve this preset.");
            file = found[0];
        }
        if (!file.exists) throw Error("The preset file is missing.");
        var stem = decodeURI(file.name).replace(/\\.ffx$/i, "").toLowerCase();
        for (var i = 0; i < names.length; i++) {
            if (names[i].toLowerCase() === stem) { layer.applyPreset(file); return; }
        }
        throw Error("Preset filename does not match the catalogue entry.");""".replace("GIVEN", json.dumps(str(preset.resolve()) if preset else None))
    else:
        body = """var parade = layer.property("ADBE Effect Parade");
        for (var i = 0; i < names.length; i++) {
            for (var j = 0; j < app.effects.length; j++) {
                var fx = app.effects[j];
                if ((fx.displayName === names[i] || fx.matchName === names[i]) && parade.canAddProperty(fx.matchName)) {
                    parade.addProperty(fx.matchName); return;
                }
            }
        }
        throw Error("This host has no matching installed effect: " + names[0]);"""
    with output.open("x", encoding="utf-8") as f:
        f.write(script.replace("BODY", body).replace("NAMES", names))
    return {"script": str(output.resolve()), "status": "exported for host execution"}


def transition_graph(first, second, seconds, transition):
    def video(info):
        return next(s for s in info["streams"] if s["codec_type"] == "video")
    video2 = video(second)
    video1 = video(first)
    durations = [float(v.get("duration") or obj["format"]["duration"]) for v, obj in ((video1, first), (video2, second))]
    if not math.isfinite(seconds) or not 0 < seconds < min(durations):
        raise ValueError("The transition duration must be shorter than both clips")
    w, h = (int(video1[k]) // 2 * 2 for k in ("width", "height"))
    fps = video1["avg_frame_rate"] if video1.get("avg_frame_rate") not in (None, "0/0") else "30"
    parts = []
    for i, info in enumerate((first, second)):
        parts.append(f"[{i}:v:0]fps={fps},scale={w}:{h}:force_original_aspect_ratio=decrease,"
                     f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv444p,settb=AVTB,setpts=PTS-STARTPTS[v{i}]")
        audio = (f"[{i}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad"
                 if any(s["codec_type"] == "audio" for s in info["streams"]) else "anullsrc=r=48000:cl=stereo")
        parts.append(f"{audio},atrim=duration={durations[i]},asetpts=PTS-STARTPTS[a{i}]")
    parts.extend([f"[v0][v1]xfade=transition={transition}:duration={seconds}:offset={durations[0]-seconds},format=yuv420p[v]",
                  f"[a0][a1]acrossfade=d={seconds}:c1=qsin:c2=qsin[a]"])
    return ";".join(parts)


def apply(r, a):
    dest = a.output.resolve()
    if dest.suffix.lower() != ".mp4" or dest.exists():
        raise ValueError("Choose a new .mp4 destination")
    spec = route(r)
    kind = spec["adapter"]
    args = ["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(a.input.resolve())]
    if getattr(a, "port", None) and kind != "multi-input":
        raise ValueError("--port applies to multi-input filters")
    if kind == "xfade":
        if not a.next or a.param:
            raise ValueError("A named transition needs --next and accepts --duration")
        graph = transition_graph(vm_env.ffprobe(a.input), vm_env.ffprobe(a.next), a.duration, spec["transition"])
        args += ["-i", str(a.next.resolve()), "-filter_complex", graph, "-map", "[v]", "-map", "[a]"]
    elif kind == "recipe":
        if a.param or not math.isfinite(a.duration) or a.duration <= 0:
            raise ValueError("Use a positive duration and the recipe's named inputs")
    elif kind == "gl-transition":
        if not a.next:
            raise ValueError("A shader transition needs --next")
    elif kind in ("audio-filter", "video-filter", "visualizer", "multi-input"):
        if a.next and kind != "multi-input":
            raise ValueError("--next is only used with a transition")
        opts = []
        name = spec["filter"]
        help_text = vm_env.run(["ffmpeg", "-hide_banner", "-h", "filter=" + name]).stdout
        for param in a.param:
            key, sep, value = param.partition("=")
            if (not sep or not re.fullmatch(r"[a-zA-Z_]\w*", key) or not re.fullmatch(r"[-+a-zA-Z0-9_.%/]+", value)
                    or not re.search(r"^\s+" + re.escape(key) + r"\s+<", help_text, re.M)):
                raise ValueError(f"Expected a documented option and a scalar value: {param}")
            opts.append(param)
        specifier = name + ("=" + ":".join(opts) if opts else "")
        if kind == "visualizer":
            args += ["-filter_complex", f"[0:a:0]{specifier}[vis]", "-map", "[vis]", "-map", "0:a:0"]
        elif kind == "multi-input":
            ports, out_port = spec["ports"].split("->")
            others = ([a.next] if a.next else []) + (a.port or [])
            count = 1 + len(others)
            if ports == "N":
                ports = out_port * count
            if count != len(ports):
                raise ValueError(f"{name} needs {len(ports)} inputs. Add --port FILE for each extra input.")
            for file in others:
                args += ["-i", str(file.resolve())]
            labels = "".join(f"[{i}:{port.lower()}:0]" for i,port in enumerate(ports))
            args += ["-filter_complex", labels + specifier + "[result]", "-map", "[result]"]
            if out_port == "V":
                args += ["-map", "0:a:0?"]
        elif kind == "audio-filter":
            args += ["-map", "0:a:0", "-map", "0:v:0?", "-af", specifier]
        else:
            args += ["-map", "0:v:0", "-map", "0:a:0?", "-vf", specifier]
    else:
        raise ValueError(f"This entry needs its construction or host adapter: {spec}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        if kind == "gl-transition":
            from vm_atlas_gl import render_overlap
            args += render_overlap(spec["shader"], a, Path(tmp), vm_env.ffprobe(a.input), vm_env.ffprobe(a.next))
        if kind == "recipe":
            from vm_atlas_recipes import command
            args += command(spec["recipe"], a, Path(tmp))
        movie = Path(tmp) / "result.mp4"
        vm_env.run(args + ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", str(movie)], timeout=1800, cwd=tmp)
        vm_env.run(["ffmpeg", "-xerror", "-v", "error", "-i", str(movie), "-f", "null", "-"], timeout=1800)
        # Link the complete file exclusively; another render may have claimed this destination.
        dest.hardlink_to(movie)
    return {"entry": r["id"], "adapter": kind, "render": str(dest), "verified": "decoded"}
