"""Word times of a voiceover, for OpsGen Create (studio/server/create.mjs).

    python vm_words.py <audio> <out.json> [--model small] [--lang en]

Writes {"duration": s, "language": "en", "words": [{"t0", "t1", "w"}...]} with faster-whisper on the CPU (int8).
Local only: the audio never leaves this computer.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path


def duration(path: str) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True, check=True)
    return round(float(out.stdout.strip() or 0), 3)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--model", default="small")
    ap.add_argument("--lang", default=None)
    a = ap.parse_args(argv)
    from faster_whisper import WhisperModel
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segments, info = model.transcribe(a.audio, word_timestamps=True, language=a.lang, vad_filter=True)
    words = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word.strip()
            if text:
                words.append({"t0": round(w.start, 3), "t1": round(w.end, 3), "w": text})
    Path(a.out).write_text(json.dumps({"duration": duration(a.audio), "language": info.language, "words": words}, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"words": len(words), "language": info.language}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
