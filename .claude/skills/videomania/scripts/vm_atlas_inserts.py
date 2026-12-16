"""Turn directed visual treatments into independently editable Studio clips."""
import argparse
import math
import re
import tempfile
from pathlib import Path

import vm_atlas
import vm_atlas_adapters
import vm_env


def requested_title(brief, line):
    for pattern, key in ((r"\b(?:glass|frosted)\s+(?:text|title|typography)\b", "TERM-003"),
                         (r"\bflash[- ]pop[- ]in\b", "TERM-001")):
        hit = re.search(pattern, brief, re.I)
        if hit and not re.search(r"(?:no|without|avoid)\s+(?:a\s+)?$", brief[:hit.start()], re.I):
            quoted = re.search(r'["“]([^"”]+)["”]', brief[hit.end():])
            return {"id": key, "text": quoted[1] if quoted else line.rstrip(".!?")}
    return None


def asset(project, value):
    if not value:
        return None
    file = (project / value).resolve()
    if not file.is_relative_to(project.resolve()):
        raise ValueError("Use a project-local input for a storyboard insert")
    if not file.is_file():
        from vm_run import Wait
        raise Wait(f"Supply {value} for the directed atlas insert, then resume the build")
    return file


def materialize(project, plan):
    manifest = project / "storyboard/atlas_inserts.json"
    beats = plan["beats"]
    base = project / "renders" / (project.name + ".mp4")
    directed = [(i, b) for i, b in enumerate(beats) if b.get("insert")]
    if not directed:
        vm_env.write_json(manifest, [])
        return
    dest = project / "source/atlas-inserts"
    dest.mkdir(parents=True, exist_ok=True)
    results = []
    with tempfile.TemporaryDirectory(dir=dest) as scratch:
        tmp = Path(scratch)
        for i, b in directed:
            spec = b["insert"]
            start = b["at"]
            end = beats[i+1]["at"] if i+1 < len(beats) else plan["duration"]
            duration = min(end-start, float(spec.get("duration", end-start)))
            if not math.isfinite(duration) or duration < 1/30:
                raise ValueError(f"Invalid insert length on beat {i+1}")
            row = vm_atlas.record(spec["id"])
            route = vm_atlas_adapters.route(row)
            if route["adapter"] not in ("video-filter","recipe"):
                raise ValueError(f"{row['id']} needs {route['adapter']}. Provide its rendered shot as a scene asset.")
            source = tmp / f"in-{i}.mp4"
            vm_env.run(["ffmpeg","-v","error","-ss",str(start),"-i",str(base),"-t",str(duration),
                        "-map","0:v:0","-map","0:a:0?","-c:v","libx264","-preset","veryfast","-c:a","aac",str(source)])
            words_path = None
            if route.get("recipe") == "lyric-pop":
                data = vm_env.read_json(project / "transcript/words.json")
                words = data["words"] if isinstance(data, dict) else data
                words_path = tmp / "words.json"
                vm_env.write_json(words_path, [dict(w,start=max(0,w["start"]-start),end=min(duration,w["end"]-start))
                                               for w in words if start <= w["start"] < start+duration])
            cooked = tmp / f"out-{i}.mp4"
            args = argparse.Namespace(input=source, output=cooked, next=asset(project,spec.get("next")),
                                      mask=asset(project,spec.get("mask")), duration=spec.get("transition_seconds",0.5),
                                      param=spec.get("params",[]), text=spec.get("text",b["text"]), words=words_path)
            vm_atlas_adapters.apply(row, args)
            info = vm_env.ffprobe(cooked)
            stream = next(s for s in info["streams"] if s["codec_type"]=="video")
            if abs(float(stream.get("duration") or info["format"]["duration"])-duration) > 0.08:
                raise ValueError("Timeline inserts must preserve duration. Use vm atlas apply for a retimed asset.")
            target = dest / f"beat-{i+1:03d}-{vm_env.sha256(cooked)[:12]}.mp4"
            cooked.replace(target)
            results.append({"id":row["id"], "at":start, "duration":duration, "file":target.relative_to(project).as_posix()})
        inputs = ["-i",str(base)]
        graph = []
        under = "[0:v]"
        for n, r in enumerate(results,1):
            inputs += ["-i",str(project/r["file"])]
            graph += [f"[{n}:v]setpts=PTS-STARTPTS+{r['at']}/TB[layer{n}]",
                      f"{under}[layer{n}]overlay=eof_action=pass:enable='between(t,{r['at']},{r['at']+r['duration']})'[v{n}]"]
            under = f"[v{n}]"
        composed = tmp / "composed.mp4"
        vm_env.run(["ffmpeg","-v","error",*inputs,"-filter_complex",";".join(graph),"-map",under,"-map","0:a:0?",
                    "-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-c:a","copy",str(composed)], timeout=3600)
        composed.replace(base)
    vm_env.write_json(manifest, results)
