"""Author an editable EffectCraft composition or render it as an insert for the timeline."""
import argparse
import json
import os
import shutil
import uuid
from pathlib import Path

import vm_env


def executable():
    configured = os.environ.get("EFFECTCRAFT_CLI") or shutil.which("effectcraft-cli")
    if configured:
        return configured
    folder = vm_env.workbench() / "research/effectcraft-bin"
    found = next(folder.rglob("effectcraft-cli.exe"), None)
    if not found:
        raise FileNotFoundError("Set EFFECTCRAFT_CLI to the installed effectcraft-cli executable")
    return str(found)


def render(project, comp, output, frames=None):
    destination = Path(output).resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    temp = destination.with_name(f".{destination.stem}-{uuid.uuid4().hex[:8]}.mp4")
    args = [executable(), "render", "--project", str(Path(project).resolve()), "--comp", comp,
            "--format", "h264", "--audio", "off", "--fps", "30", "--out", str(temp)]
    if frames:
        args += ["--start", "0", "--end", str(frames / 30)]
    try:
        vm_env.run(args, cwd=Path(project).resolve().parent, timeout=3600)
        stream = next(s for s in vm_env.ffprobe(temp)["streams"] if s["codec_type"] == "video")
        if frames and int(stream.get("nb_frames", 0)) < frames:
            raise ValueError(f"{comp} is shorter than its scene ({frames} frames required)")
        temp.replace(destination)
    finally:
        temp.unlink(missing_ok=True)
    return str(destination)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    make = sub.add_parser("author", help="run an authored JSX file in an empty project")
    make.add_argument("script", type=Path)
    make.add_argument("project", type=Path)
    job = sub.add_parser("render")
    job.add_argument("project", type=Path)
    job.add_argument("--comp", default="Main")
    job.add_argument("-o", "--output", required=True)
    a = parser.parse_args(argv)
    if a.action == "render":
        print(json.dumps({"render": render(a.project, a.comp, a.output)}))
        return
    project = a.project.resolve()
    project.parent.mkdir(parents=True, exist_ok=True)
    temp = project.with_name(f".{project.stem}-{uuid.uuid4().hex[:8]}.ecproj")
    try:
        vm_env.run([executable(), "script", str(a.script.resolve()), "--empty", "--save-as", str(temp)],
                   cwd=a.script.resolve().parent, timeout=300)
        temp.replace(project)
    finally:
        temp.unlink(missing_ok=True)
    print(json.dumps({"project": str(project)}))

