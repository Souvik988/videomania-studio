"""Dictation for the editor's mic button: speech in a short recording -> text, on this computer (faster-whisper small, CPU).

    python vm_dictate.py <audio file>      -> {"text": "...", "language": "en", "seconds": 4.2}
    (vm dictate <audio>; the Studio route POST /api/projects/<id>/dictate runs it, set up by `vm openfilm setup`)
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = sys.argv[1:] if argv is None else argv
    if not args:
        raise SystemExit("usage: vm dictate <audio file>")
    src = Path(args[0])
    with tempfile.TemporaryDirectory() as d:
        wav = Path(d) / "a.wav"
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ac", "1", "-ar", "16000", str(wav)], capture_output=True, text=True)
        if r.returncode:
            raise SystemExit("could not read the recording: " + r.stderr[-300:])
        from faster_whisper import WhisperModel
        model = WhisperModel("small", device="cpu", compute_type="int8")
        segs, info = model.transcribe(str(wav), vad_filter=True, beam_size=1)
        text = " ".join(s.text.strip() for s in segs).strip()
    print(json.dumps({"text": text, "language": info.language, "seconds": round(info.duration, 2)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
