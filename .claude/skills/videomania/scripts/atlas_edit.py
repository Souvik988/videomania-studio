"""Atlas Edit: time remaps and sound treatments from the editing atlas, applied to a window of a clip.

Picture time ops remap which source frame shows at each output frame (the clip length never changes, so a film's
voice stays in sync): freeze, reverse, rewind, speed_ramp, ramp_to_freeze, stutter, ping_pong, step_print,
instant_replay, time_compress_reveal, jump_cut_punch, cut_to_black, flash_frames.
Sound ops treat the audio in a window: tape_stop, filter_sweep, reverse_reverb, delay_throw, telephone, underwater,
silence_drop, pitch_drop, stutter_audio, riser, radio, reverb_tail.

  python atlas_edit.py list
  python atlas_edit.py picture speed_ramp clip.mp4 -o out.mp4 --at 2.0 --dur 1.2
  python atlas_edit.py sound tape_stop clip.mp4 -o out.mp4 --at 4.0 --dur 0.8
"""
import argparse
import json
import math
import subprocess
import tempfile
from pathlib import Path

import numpy as np

SR = 48000


# ----------------------------------------------------------------------------------------------- picture: time maps
# Each map takes x in 0..1 across the window and returns the source offset in seconds relative to the window start
# (may be negative = earlier material, may exceed the window = later material). dur = window length.
def _smooth(x):
    return x * x * (3 - 2 * x)


PICTURE = {
    "freeze": (lambda x, d: 0.0, "Hold the first frame of the window: a record-scratch, 'this is me'."),
    "reverse": (lambda x, d: d * (1 - x), "Play the window backwards: undo, a rewind of fate."),
    "rewind": (lambda x, d: d * (1 - 3 * x) if x < .5 else d * (-0.5 + 2 * (x - .5) * 1.5), "Rush back through time then replay: 'let me show you again'."),
    "speed_ramp": (lambda x, d: d * (x + 0.7 * math.sin(2 * math.pi * x) / (2 * math.pi)),
                   "Fast, slow-motion through the middle, fast again: the action beat, a sports highlight."),
    "ramp_to_freeze": (lambda x, d: d * 0.6 * (1 - (1 - min(1, x / .7)) ** 2.4), "Decelerate into a held frame: the decisive moment."),
    "stutter": (lambda x, d: d * 0.12 * ((x * 6) % 1) + d * 0.12 * min(int(x * 6), 2) / 3, "A tiny fragment repeats rhythmically: a stammer, a beat drop."),
    "ping_pong": (lambda x, d: d * (2 * x if x < .5 else 2 - 2 * x), "Forward then backward (boomerang): a loop, a playful gesture."),
    "step_print": (lambda x, d: d * math.floor(x * d * 8) / (d * 8), "Choppy stepped frames (step printing): frantic, a memory jolt."),
    "instant_replay": (lambda x, d: (d * x * 2) if x < .5 else d * (x - .5) * 2 * 0.5, "The action, then again at half speed: did you see that?"),
    "time_compress_reveal": (lambda x, d: d * 3 * x if x < .6 else d * 1.8 + d * (x - .6), "Race through the setup, real time for the payoff."),
    "fast_motion": (lambda x, d: d * 3 * x, "Triple speed: hustle, time passing, a timelapse feel."),
    "slow_motion": (lambda x, d: d * 0.35 * x, "Slow motion: grace, weight, emotion."),
}
SPECIAL = {
    "jump_cut_punch": "Same shot jumps forward with a tighter crop: vlog energy, removing the boring bit.",
    "cut_to_black": "Cut abruptly to black for the window: a shock ending, a beat of silence.",
    "flash_frames": "Two white frames punctuate the cut point: a camera flash, a new world.",
}


def probe(path):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration",
                                   "-of", "json", str(path)], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    num, den = (int(x) for x in v["r_frame_rate"].split("/"))
    return int(v["width"]), int(v["height"]), num / den, float(j["format"]["duration"]), any(s["codec_type"] == "audio" for s in j["streams"])


def read_frames(path, w, h):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    n = len(raw) // (w * h * 3)
    return np.frombuffer(raw[:n * w * h * 3], np.uint8).reshape(n, h, w, 3)


def encode(frames, fps, src, dest, audio=None):
    h, w = frames[0].shape[:2]
    with tempfile.TemporaryDirectory() as tmp:
        vid = Path(tmp) / "v.mp4"
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"{fps}", "-i", "-",
                              "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", str(vid)], stdin=subprocess.PIPE)
        for f in frames:
            p.stdin.write(np.ascontiguousarray(f).tobytes())
        p.stdin.close()
        p.wait()
        a_src = audio or src
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-i", str(a_src), "-map", "0:v", "-map", "1:a?", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-shortest", str(dest)], check=True)
    return dest


def read_range(path, w, h, t0, t1):
    """Decode only [t0, t1) seconds: a film never has to fit in memory."""
    t0 = max(0.0, t0)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t0:.4f}", "-i", str(path), "-t", f"{max(0.04, t1 - t0):.4f}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    n = len(raw) // (w * h * 3)
    return np.frombuffer(raw[:n * w * h * 3], np.uint8).reshape(n, h, w, 3)


def window_frames(op, src, at, dur, w, h, fps, total):
    """Return the replacement frames for [at, at+dur) without decoding the rest of the film."""
    n_out = max(1, int(round(dur * fps)))
    if op in PICTURE:
        fn = PICTURE[op][0]
        offs = [fn(j / max(1, n_out - 1), dur) for j in range(n_out)]
        lo, hi = min(offs), max(offs)
        frames = read_range(src, w, h, at + lo, min(total, at + hi + 2 / fps))
        base = int(round(max(0.0, at + lo) * fps))
        out = []
        for off in offs:
            j = int(round((at + off) * fps)) - base
            out.append(frames[min(len(frames) - 1, max(0, j))])
        return out
    frames = read_range(src, w, h, at, min(total, at + dur + 0.5))
    if op == "jump_cut_punch":
        import cv2
        skip = int(fps * 0.35)
        m = cv2.getRotationMatrix2D((w / 2, h * .45), 0, 1.15)
        return [cv2.warpAffine(frames[min(len(frames) - 1, j + skip)], m, (w, h), borderMode=cv2.BORDER_REFLECT) for j in range(n_out)]
    if op == "cut_to_black":
        return [np.zeros((h, w, 3), np.uint8)] * n_out
    if op == "flash_frames":
        return [np.full((h, w, 3), 255, np.uint8) if j < 2 else frames[min(j, len(frames) - 1)] for j in range(n_out)]
    raise ValueError(f"Unknown picture op {op}")


def apply_many(src, dest, ops):
    """ops = [{"op", "at", "dur"}]: render each window, then splice them all into the film in one encode."""
    w, h, fps, total, has_audio = probe(src)
    ops = sorted((o for o in ops if 0 <= o["at"] < total - 0.1), key=lambda o: o["at"])
    clean, last = [], 0.0
    for o in ops:                       # no overlaps
        if o["at"] >= last:
            o = dict(o, dur=min(o["dur"], total - o["at"] - 0.05))
            clean.append(o); last = o["at"] + o["dur"]
    if not clean:
        import shutil
        shutil.copyfile(src, dest)
        return dest
    with tempfile.TemporaryDirectory() as tmp:
        inputs, parts, k = ["-i", str(src)], [], 1
        cursor = 0.0
        for o in clean:
            seg = Path(tmp) / f"seg{k}.mp4"
            frames = window_frames(o["op"], src, o["at"], o["dur"], w, h, fps, total)
            p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"{fps}", "-i", "-",
                                  "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(seg)], stdin=subprocess.PIPE)
            for f in frames:
                p.stdin.write(np.ascontiguousarray(f).tobytes())
            p.stdin.close(); p.wait()
            inputs += ["-i", str(seg)]
            parts.append(("src", cursor, o["at"])); parts.append(("seg", k, len(frames) / fps))
            cursor = o["at"] + len(frames) / fps
            k += 1
        parts.append(("src", cursor, total))
        chains, labels = [], []
        for n, part in enumerate(parts):
            if part[0] == "src":
                if part[2] - part[1] < 1 / fps:
                    continue
                chains.append(f"[0:v]trim=start={part[1]:.5f}:end={part[2]:.5f},setpts=PTS-STARTPTS,fps={fps},format=yuv420p,setsar=1[p{n}]")
            else:
                chains.append(f"[{part[1]}:v]setpts=PTS-STARTPTS,fps={fps},format=yuv420p,setsar=1[p{n}]")
            labels.append(f"[p{n}]")
        graph = ";".join(chains) + ";" + "".join(labels) + f"concat=n={len(labels)}:v=1:a=0[v]"
        cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-map", "[v]"]
        cmd += (["-map", "0:a", "-c:a", "copy"] if has_audio else []) + ["-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p",
                                                                         "-movflags", "+faststart", str(dest)]
        subprocess.run(cmd, check=True)
    return dest


def picture(op, src, dest, at, dur):
    return apply_many(src, dest, [{"op": op, "at": at, "dur": dur}])


# ----------------------------------------------------------------------------------------------- sound
def read_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def write_wav(path, a):
    import wave
    a = np.clip(a, -1, 1)
    with wave.open(str(path), "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((a * 32767).astype("<i2").tobytes())


def _sos(kind, f):
    from scipy.signal import butter
    return butter(4, f, btype=kind, fs=SR, output="sos")


def _filt(x, kind, f):
    from scipy.signal import sosfilt
    return sosfilt(_sos(kind, f), x, axis=0).astype(np.float32)


def _echo(x, delay, decay, taps=5):
    out = x.copy()
    d = int(delay * SR)
    for k in range(1, taps + 1):
        if d * k >= len(x):
            break
        out[d * k:] += x[:-d * k] * decay ** k
    return out


def _reverb(x, size=0.6):
    out = x.copy()
    for dl, g in ((0.029, .5), (0.037, .45), (0.041, .4), (0.053, .35), (0.067, .3), (0.079, .26)):
        out += _echo(x, dl * (1 + size), g * size, 8) - x
    return out / 2.2


def sound_window(op, a, i0, i1):
    seg = a[i0:i1].copy()
    n = len(seg)
    if n < 10:
        return a
    if op == "tape_stop":
        rate = np.cumsum(np.linspace(1.0, 0.05, n))
        idx = np.clip(rate.astype(int), 0, n - 1)
        seg = seg[idx] * np.linspace(1, 0, n)[:, None] ** .3
    elif op == "filter_sweep":
        chunks = np.array_split(np.arange(n), 24)
        out = np.zeros_like(seg)
        for c, ids in enumerate(chunks):
            f = 18000 * (0.012 ** (c / 23))  # 18 kHz down to ~200 Hz
            out[ids] = _filt(seg[ids], "lowpass", max(150, f))
        seg = out
    elif op == "reverse_reverb":
        wet = _reverb(seg[::-1], 1.0)[::-1]
        pre = min(i0, n)
        swell = wet[:pre] * np.linspace(0, 1, pre)[:, None] ** 2
        a = a.copy()
        a[i0 - pre:i0] += swell
        return a
    elif op == "delay_throw":
        tail = np.zeros((n * 3, 2), np.float32)
        tail[:n] = seg
        tail = _echo(tail, 0.24, 0.55, 6)
        a = a.copy()
        end = min(len(a), i0 + len(tail))
        a[i0:end] += (tail[:end - i0] - np.pad(seg, ((0, len(tail) - n), (0, 0)))[:end - i0]) * 0.8
        return a
    elif op == "reverb_tail":
        tail = np.zeros((n * 3, 2), np.float32); tail[:n] = seg
        tail = _reverb(tail, 1.0)
        a = a.copy(); end = min(len(a), i0 + len(tail)); a[i0:end] = a[i0:end] * 0.6 + tail[:end - i0] * 0.7
        return a
    elif op in ("telephone", "radio"):
        seg = _filt(_filt(seg, "highpass", 350 if op == "telephone" else 500), "lowpass", 3400 if op == "telephone" else 2600)
        seg = np.tanh(seg * 2.5) / 1.6
    elif op == "underwater":
        seg = _filt(seg, "lowpass", 420) * 1.6
        seg = seg * (1 + 0.15 * np.sin(np.arange(n) / SR * 2 * np.pi * 3))[:, None]
    elif op == "silence_drop":
        env = np.ones(n); f = min(n // 6, int(.02 * SR)); env[f:-f or None] = 0.0
        env[:f] = np.linspace(1, 0, f); env[-f:] = np.linspace(0, 1, f)
        seg = seg * env[:, None]
    elif op == "pitch_drop":
        idx = np.clip((np.arange(n) * np.linspace(1, .55, n)).astype(int), 0, n - 1)
        seg = seg[idx]
    elif op == "stutter_audio":
        piece = seg[:max(1, int(.09 * SR))]
        rep = np.tile(piece, (n // len(piece) + 1, 1))[:n]
        seg = rep * np.tile(np.r_[np.linspace(0, 1, 40), np.ones(len(piece) - 80), np.linspace(1, 0, 40)], n // len(piece) + 1)[:n, None]
    elif op == "riser":
        t = np.arange(n) / SR
        noise = np.random.default_rng(3).standard_normal((n, 2)).astype(np.float32) * 0.2
        out = np.zeros_like(noise)
        for c, ids in enumerate(np.array_split(np.arange(n), 16)):
            out[ids] = _filt(noise[ids], "bandpass", [300 + 400 * c, 900 + 700 * c])
        tone = np.sin(2 * np.pi * (180 * t + 900 * t * t / (2 * max(t[-1], 1e-3))))[:, None] * 0.12
        level = float(np.sqrt(np.mean(a ** 2))) + 1e-4
        a = a.copy(); a[i0:i1] += (out + tone) * np.linspace(0, 1, n)[:, None] ** 2 * min(1.0, level * 2.2)
        return a
    else:
        raise ValueError(f"Unknown sound op {op}")
    a = a.copy()
    a[i0:i1] = seg
    return a


SOUND = {
    "tape_stop": "Playback slows to a halt with falling pitch: a stop, a fail, a record scratch.",
    "filter_sweep": "Low-pass sweep closes the sound: going under, a muffled memory, a transition.",
    "reverse_reverb": "A reversed reverb swells into the word: horror, a ghostly entrance.",
    "delay_throw": "The phrase throws an echo tail: emphasis on the last word.",
    "reverb_tail": "The sound rings on in a big space after the cut: a cathedral, an ending.",
    "telephone": "Band-limited phone voice: a call, a quote, someone else speaking.",
    "radio": "Small radio speaker: archive, news, a broadcast.",
    "underwater": "Muffled underwater sound: drowning, sleep, a flashback.",
    "silence_drop": "Everything drops to silence for the beat: shock, a punchline, a heartbeat moment.",
    "pitch_drop": "The sound slides down in pitch: defeat, slow motion, a power-down.",
    "stutter_audio": "A tiny slice repeats: a DJ stutter, a glitch, nervous repetition.",
    "riser": "A rising noise and tone build into the moment: anticipation before a reveal.",
}


def sound(op, src, dest, at, dur):
    w, h, fps, total, has_audio = probe(src)
    if not has_audio:
        raise ValueError("The clip has no audio")
    a = read_audio(src)
    i0, i1 = int(at * SR), min(len(a), int((at + dur) * SR))
    a = sound_window(op, a, i0, i1)
    peak = float(np.max(np.abs(a))) + 1e-9
    if peak > 0.98:
        a *= 0.98 / peak
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "a.wav"
        write_wav(wav, a)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", str(dest)], check=True)
    return dest


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("list")
    for name, choices in (("picture", [*PICTURE, *SPECIAL]), ("sound", list(SOUND))):
        p = sp.add_parser(name)
        p.add_argument("op", choices=choices); p.add_argument("input"); p.add_argument("-o", "--output", required=True)
        p.add_argument("--at", type=float, required=True); p.add_argument("--dur", type=float, default=1.0)
    a = ap.parse_args(argv)
    if a.cmd == "list":
        for k, v in PICTURE.items():
            print(f"picture {k:22s} {v[1]}")
        for k, v in SPECIAL.items():
            print(f"picture {k:22s} {v}")
        for k, v in SOUND.items():
            print(f"sound   {k:22s} {v}")
    elif a.cmd == "picture":
        print(picture(a.op, a.input, a.output, a.at, a.dur))
    else:
        print(sound(a.op, a.input, a.output, a.at, a.dur))


if __name__ == "__main__":
    main()
