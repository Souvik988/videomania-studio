"""Editable scene direction for voice-first productions. Times are integer frames at 30 fps."""
import hashlib
import json
import math
import os
import random
import shutil
import subprocess
from pathlib import Path

import vm_env

FPS = 30
PICTURES = {".jpg", ".jpeg", ".png", ".webp"}
MANIFEST = "storyboard/scenes.json"


def plan(p, a, st, treatment_plan=None):
    voice = p / st["voice"]
    duration = float(vm_env.ffprobe(voice)["format"]["duration"])
    frames = max(1, math.ceil(duration * FPS))
    phrases = vm_env.read_json(p / "transcript/phrases.json")
    if not phrases and st.get("music_only") and treatment_plan:
        phrases = [{"start": b["at"], "text": b["text"]} for b in treatment_plan["beats"]]
    if not phrases:
        raise ValueError("The transcript has no spoken phrases to direct")
    pictures = []
    if a.pictures:
        picture_dir = Path(a.pictures)
        if not picture_dir.is_dir():
            raise ValueError(f"Picture folder is missing: {picture_dir}")
        pictures = sorted(f for f in picture_dir.iterdir() if f.suffix.lower() in PICTURES
                          and not f.stem.endswith("-foreground"))
    treatment = "editorial"
    if st.get("style"):
        import vm_style
        style = vm_style.get(st["style"])
        treatment = f"{style['family']}, {style['frame']['ground']} tonal ground"
    scenes = []
    rb = p / "storyboard" / "recipe_beats.json"
    if rb.exists():                                       # a dissected reference's beats: its rhythm, on this voice
        for b in json.loads(rb.read_text(encoding="utf-8"))["beats"]:
            first = min(frames - 1, max(0, round(b["t0"] * FPS)))
            line = " ".join(ph["text"].strip() for ph in phrases if b["t0"] - 0.05 <= ph["start"] < b["t1"])
            if scenes and first - scenes[-1]["first"] < FPS * 0.5:
                scenes[-1]["line"] = (scenes[-1]["line"] + " " + line).strip()
                continue
            scenes.append({"first": first if scenes else 0, "line": line or "(continues)"})
        phrases = []                                      # the recipe's beats replace the phrase grid
    for phrase in phrases:
        start = min(frames - 1, max(0, round(phrase["start"] * FPS)))
        if scenes and start - scenes[-1]["first"] < FPS * 1.6:
            scenes[-1]["line"] += " " + phrase["text"].strip()
            continue
        scenes.append({"first": start if scenes else 0, "line": phrase["text"].strip()})
    for i, scene in enumerate(scenes):
        key = f"scene-{i + 1:02d}"
        scene.update(id=key, end=scenes[i + 1]["first"] if i + 1 < len(scenes) else frames,
                     camera=("push", "slide", "pull")[i % 3])
        framing = ""
        if treatment_plan:
            beat = min(treatment_plan["beats"], key=lambda b: abs(b["at"] - scene["first"]/FPS))
            scene["camera"] = beat["camera"]
            scene["atlas_ids"] = beat["atlas_ids"]
            framing = beat["composition"] + " "
        scene["prompt"] = (
            f"Create one cinematic editorial photograph for this spoken line: {scene['line']}. "
            f"Film direction: {a.brief or 'a cohesive editorial short'}. "
            f"Reference treatment: {treatment}. "
            f"{framing}Composition {a.format}. Separate subject, midground and background clearly. No lettering.")
        if pictures:
            source = pictures[i % len(pictures)]
            folder = p / "assets" / "scene-art" / key
            folder.mkdir(parents=True, exist_ok=True)
            target = folder / source.name
            if source.resolve() != target.resolve():
                shutil.copy2(source, target)
            scene["image"] = target.relative_to(p).as_posix()
            foreground = source.with_name(source.stem + "-foreground.png")
            if foreground.exists():
                dst = folder / foreground.name
                if foreground.resolve() != dst.resolve():
                    shutil.copy2(foreground, dst)
                scene["foreground"] = dst.relative_to(p).as_posix()
        else:
            digest = hashlib.sha256(scene["prompt"].encode()).hexdigest()[:12]
            scene["image"] = f"assets/scene-art/{key}-{digest}.png"
    vm_env.write_json(p / MANIFEST, {"version": 1, "fps": FPS, "format": a.format,
                                      "frames": frames, "style": st.get("style"), "scenes": scenes})


def scene_asset(p, relative):
    path = (p / relative).resolve()
    if not path.is_relative_to(p.resolve()):
        raise ValueError("Scene artwork must be inside the film folder")
    return path


def animate(image, foreground, camera, size, frames, output):
    w, h = size
    progress = f"on/{max(1, frames - 1)}"
    zoom = {"push": f"1.02+0.12*{progress}", "pull": f"1.14-0.12*{progress}", "slide": "1.14"}[camera]
    x = f"(iw-iw/zoom)*{progress}" if camera == "slide" else "(iw-iw/zoom)/2"
    # Oversampling makes sub-pixel camera translation smooth at delivery resolution.
    base = (f"[0:v]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},scale=iw*2:ih*2,"
            f"zoompan=z='{zoom}':x='{x}':y='(ih-ih/zoom)/2':d={frames}:s={w}x{h}:fps={FPS},setsar=1")
    args = ["ffmpeg", "-v", "error", "-y", "-i", str(image)]
    if foreground:
        args += ["-loop", "1", "-framerate", str(FPS), "-i", str(foreground)]
        base += (f"[bg];[1:v]scale={w}:{h}:force_original_aspect_ratio=decrease,format=rgba[subject];"
                 f"[bg][subject]overlay=x='(W-w)/2+0.07*W*(0.5-t/{frames/FPS:.6f})':y='H-h'")
    vm_env.run(args + ["-filter_complex", base + ",format=yuv420p[v]", "-map", "[v]", "-frames:v",
                       str(frames), "-an", "-c:v", "libx264", "-preset", "veryfast", str(output)], timeout=1800)


def build(p, a, st):
    from vm_montage import SIZES
    spec = vm_env.read_json(p / MANIFEST)
    scenes = spec["scenes"]
    size = SIZES[spec["format"]]
    if spec["version"] != 1 or spec["fps"] != FPS or not scenes:
        raise ValueError("Unsupported or empty scene plan")
    expected = 0
    for scene in scenes:
        if scene["first"] != expected or type(scene["end"]) is not int or scene["end"] <= expected:
            raise ValueError("Scene frame ranges must be continuous")
        expected = scene["end"]
    if expected != spec["frames"]:
        raise ValueError("The scenes do not cover the full voice track")
    clips = p / "source" / "scene-clips"
    clips.mkdir(parents=True, exist_ok=True)
    renders = p / "renders"
    renders.mkdir(exist_ok=True)
    beats = []
    for i, scene in enumerate(scenes):
        n = scene["end"] - scene["first"]
        clip = clips / f"scene-{i + 1:03d}.mp4"
        if scene.get("footage"):
            source = scene_asset(p, scene["footage"])
            start = float(scene.get("source_in", 0))
            if start < 0 or float(vm_env.ffprobe(source)["format"]["duration"]) < start + n/FPS - 0.02:
                raise ValueError(f"Footage does not cover {scene['id']}")
            vm_env.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", str(source), "-vf",
                        f"scale={size[0]}:{size[1]}:force_original_aspect_ratio=increase,crop={size[0]}:{size[1]},fps={FPS},setsar=1",
                        "-frames:v", str(n), "-an", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "veryfast", str(clip)])
        elif scene.get("composition"):
            import vm_comp
            vm_comp.render(scene_asset(p, scene["composition"]), scene.get("comp", "Main"), clip, n)
        else:
            build_art(p, a, scene, scene_asset(p, scene["image"]), size, n, clip)
        beats.append(dict(i=i, file=clip.name, src_in=0, src_out=n/FPS, t0=scene["first"]/FPS,
                          t1=scene["end"]/FPS, words=scene["line"], energy=0.5, long=0))

    finish(p, a, st, beats, clips, size, spec["frames"]/FPS, "directed-scenes")
    return f"{len(scenes)} editable camera shots from {MANIFEST}"



def build_art(p, a, scene, image, size, n, clip):
    from vm_run import Wait
    if not image.is_file():
        bridge = Path(os.environ.get("GPT_IMAGE_BRIDGE") or Path(__file__).with_name("gpt_image_ref.sh"))
        if a.art == "supplied" or not bridge.is_file():
            raise Wait(f"Art director: supply {scene['image']} using the prompt in {MANIFEST}, then resume build.")
        image.parent.mkdir(parents=True, exist_ok=True)
        temporary = image.with_name(image.stem + ".partial.png")
        try:
            vm_env.run([vm_env.bash(), bridge.resolve().as_posix(), scene["prompt"], temporary.resolve().as_posix(), "--size",
                        "1024x1536" if size[1] > size[0] else "1536x1024"], timeout=900)
            vm_env.ffprobe(temporary)
            temporary.replace(image)
        except (RuntimeError, subprocess.TimeoutExpired, OSError) as exc:
            reason = "The CLI rejected the selected coding model." if "model_not_found" in str(exc) else "The local launcher failed."
            raise Wait(f"{reason} Generate {scene['image']} with the session image tool using {MANIFEST}, then resume build.") from exc
    fg = scene_asset(p, scene["foreground"]) if scene.get("foreground") else None
    animate(image, fg, scene["camera"], size, n, clip)

def finish(p, a, st, beats, clips, size, duration, recipe):
    from vm_montage import music_stem, plan_fx, render
    (p / "renders").mkdir(exist_ok=True)
    voice = p / st["voice"]
    music = Path(a.music) if a.music else None
    render(beats, clips, voice, music, p / "renders" / f"{p.name}.mp4", size, duration)
    if music:
        stems = p / "audio/stems"
        stems.mkdir(parents=True, exist_ok=True)
        music_stem(voice, music, stems / "music_bed.wav", duration)
    vm_env.write_json(p / "storyboard/montage.json", {"reels_dir": str(clips), "size":size, "beats":beats})
    vm_env.write_json(p / "source/shots.json", {"size":size, "duration":duration,
                      "shots":[{"id": f"shot-{b['i']:03d}", "t0": b["t0"], "t1": b["t1"], "lines": [b["words"]]}
                               for b in beats]})
    vm_env.write_json(p / "storyboard/fx_cues.json", {"cues":plan_fx(beats, random.Random(p.name))})
    st.update(duration=duration, recipe=recipe, format=a.format)


def cut_source(p, a, st):
    """Keep sync and source order. Each dialogue boundary becomes a trim handle in Studio."""
    from vm_montage import SIZES, scene_cuts
    source = Path(a.clip).resolve()
    source_len = float(vm_env.ffprobe(source)["format"]["duration"])
    voice_len = float(vm_env.ffprobe(p / st["voice"])["format"]["duration"])
    total = math.floor(min(source_len, voice_len) * FPS) / FPS
    if total <= 0:
        raise ValueError("The clip must contain at least one frame")
    phrases = vm_env.read_json(p / "transcript/phrases.json")
    cuts = [float(x["start"]) for x in phrases] if phrases else scene_cuts(source)
    times = sorted({round(t*FPS)/FPS for t in cuts if 0.4 < t < total - 0.4})
    bounds = [0.0, *times, total]
    beats = []
    for i, (start, end) in enumerate(zip(bounds, bounds[1:])):
        words = " ".join(ph["text"] for ph in phrases if start - 0.02 <= ph["start"] < end - 0.02)
        beats.append(dict(i=i, file=source.name, src_in=start, src_out=end, t0=start, t1=end,
                          words=words, energy=0.5, long=0))
    finish(p, a, st, beats, source.parent, SIZES[a.format], total, "source-edit")
    return f"{len(beats)} chronological cuts with source handles"
