"""Atlas Text: kinetic typography for the editing atlas (After Effects text presets, lyric, karaoke, counters).

A text animation = family (how each unit moves) x unit (char, word, line) x order (forward, reverse, center, random)
x stagger x duration, plus an optional exit family. Each unit becomes its own ASS event with absolute layout, so libass
(FFmpeg's `ass` filter) renders it on any clip or colour card. Families are building blocks: the director picks one
per beat, and the inventor can combine an entrance, a loop and an exit into new presets.

  python atlas_text.py families
  python atlas_text.py render pop_scale --text "Stop scrolling" -i clip.mp4 -o out.mp4 --start 0.4 --dur 2.5
  python atlas_text.py gallery -o sheet.jpg
"""
import argparse
import json
import math
import random
import subprocess
import tempfile
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
FONTS = SKILL / "typography" / "fonts" / "open-source"
DEFAULT_FONT = FONTS / "Anton" / "Anton-Regular.ttf"

# from-state (entrance) per family: alpha 0..255 (255 = invisible), dx dy in % of font size, scale %, rotations deg,
# blur, spacing, colour, plus timing shape. `over` = overshoot scale %, `accel` = ASS acceleration.
FAMILIES = {
    "fade_up":       dict(alpha=255, dy=60, ease=1.6, dur=.45, job="Fade up and rise per unit: clean, calm, documentary."),
    "fade_by_char":  dict(alpha=255, unit="char", stagger=.03, dur=.35, job="Characters fade on one after another."),
    "pop_scale":     dict(alpha=255, scale=20, over=118, dur=.32, job="Scale pop with overshoot: the classic punchy reel word."),
    "drop_bounce":   dict(alpha=0, dy=-260, squash=True, dur=.45, ease=2.2, job="Units drop from above and bounce: playful, kids, fun facts."),
    "fly_in_left":   dict(alpha=255, dx=-900, ease=.5, dur=.5, job="Fly in from the left edge: momentum, a list."),
    "fly_in_bottom": dict(alpha=255, dy=420, ease=.5, dur=.5, job="Fly in from below: rising, growth."),
    "spin_in":       dict(alpha=255, rz=-200, scale=30, dur=.55, job="Spin in while growing: energetic, a party, a reveal."),
    "flip_x":        dict(alpha=255, rx=95, dur=.45, job="3D flip down around the X axis: a departure board, a change."),
    "flip_y":        dict(alpha=255, ry=95, dur=.45, job="3D card flip around the Y axis: a turn, a choice."),
    "blur_in":       dict(alpha=255, blur=22, scale=112, dur=.6, job="Out-of-focus to sharp: a thought forming, cinematic title."),
    "tracking_in":   dict(alpha=255, fsp=60, unit="line", dur=.9, ease=.4, job="Letter spacing collapses into place: elegant, luxury, trailer."),
    "stretch_in":    dict(alpha=255, sx=320, sy=60, dur=.4, job="Units stretch in horizontally: speed, tech, sport."),
    "random_fade":   dict(alpha=255, order="random", unit="char", stagger=.025, dur=.4, job="Characters fade up in random order: mystery, magic."),
    "rain_in":       dict(alpha=255, dy=-500, order="random", unit="char", stagger=.03, dur=.5, job="Characters rain down from above in random order."),
    "twirl_in":      dict(alpha=255, rz=360, dx=-120, dur=.6, job="Units twirl into place: whimsical, a dance."),
    "cascade_3d":    dict(alpha=255, rx=-80, ry=40, scale=160, dy=-60, dur=.55, job="3D cascade of units falling forward into place: trailer title."),
    "zoom_through":  dict(alpha=255, scale=600, blur=8, dur=.45, job="Units fly from behind the camera into the screen: impact, a hook word."),
    "slam":          dict(alpha=0, scale=260, dur=.18, ease=.4, shake=True, job="Huge slam down to size with a jolt: a hard claim, BOOM."),
    "flash_in":      dict(alpha=255, flash=True, scale=105, dur=.3, job="Units flash white then settle into colour: a highlight, a stinger."),
    "rise_mask":     dict(alpha=0, dy=110, clip=True, dur=.5, ease=.5, job="Each line rises from behind an invisible edge: premium editorial."),
    "glitch_in":     dict(alpha=0, glitch=True, dur=.4, job="Units jitter, split colour and lock on: tech, AI, error."),
    "flicker_in":    dict(alpha=0, flicker=True, dur=.6, job="Neon flicker on: a sign turning on, nightlife."),
    "typewriter":    dict(special="typewriter", unit="char", stagger=.05, job="Typewriter with a blinking cursor: a message, code, a diary."),
    "decode":        dict(special="decode", unit="char", stagger=.04, dur=.5, job="Random characters scramble then resolve: hacking, encryption, a reveal."),
    "karaoke":       dict(special="karaoke", unit="line", job="Karaoke colour sweep across the line on the words' timing."),
    "word_highlight":dict(special="highlight", unit="word", job="Every word appears; the spoken one lights up in the accent colour."),
    "box_highlight": dict(special="box", unit="word", stagger=.18, dur=.25, job="Words pop in on coloured boxes: news, explainer, Vox."),
    "wave_loop":     dict(alpha=255, dy=40, dur=.35, loop="wave", job="Units bob on a travelling sine wave: ocean, music, carefree."),
    "wiggle_loop":   dict(alpha=255, dur=.3, loop="wiggle", job="Units rattle nervously: fear, cold, cartoon panic."),
    "pulse_loop":    dict(alpha=255, scale=60, dur=.3, loop="pulse", job="The text breathes in scale: a heartbeat, a call to action."),
    "counter":       dict(special="counter", unit="line", job="Number counter rolls up to a value: stats, money, percent, timers."),
    "stroke_fill":   dict(special="stroke", unit="char", stagger=.03, dur=.5, job="Outlines draw first, then fill with colour: a sketch becoming real."),
}
EXITS = {
    "fade_out": dict(alpha=255, dur=.3), "fade_down": dict(alpha=255, dy=50, dur=.35), "fly_off_right": dict(alpha=255, dx=900, dur=.45),
    "rain_out": dict(alpha=255, dy=500, order="random", dur=.45), "twirl_off": dict(alpha=255, rz=300, scale=20, dur=.45),
    "stretch_out": dict(alpha=255, sx=320, sy=50, dur=.35), "blur_out": dict(alpha=255, blur=20, scale=120, dur=.4),
    "zoom_away": dict(alpha=255, scale=10, dur=.35), "zoom_past": dict(alpha=255, scale=700, blur=6, dur=.35),
}


def ass_time(t):
    t = max(0.0, t)
    cs = int(round(t * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def colour(hex_or_rgb, alpha=None):
    if isinstance(hex_or_rgb, str):
        h = hex_or_rgb.lstrip("#")
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    else:
        r, g, b = hex_or_rgb
    return f"&H{(alpha or 0):02X}{b:02X}{g:02X}{r:02X}" if alpha is not None else f"&H{b:02X}{g:02X}{r:02X}&"


def esc(s):
    return s.replace("\\", "⧵").replace("{", "｛").replace("}", "｝")


class Layout:
    def __init__(self, text, font, size, width, height, unit, cy=0.5, max_w=0.86, line_gap=1.08):
        from PIL import ImageFont
        probe = ImageFont.truetype(str(font), size)
        ascent, descent = probe.getmetrics()      # libass sizes by line height, PIL by em: measure at libass's em
        self.font = ImageFont.truetype(str(font), max(4, round(size * size / max(1, ascent + descent))))
        self.size = size
        self.family = self.font.getname()[0]
        words = text.split()
        lines, cur = [], ""
        for w in words:          # greedy wrap to the safe width; explicit \n kept
            parts = w.split("\\n")
            for j, part in enumerate(parts):
                trial = (cur + " " + part).strip()
                if cur and (self.font.getlength(trial) > width * max_w or j > 0):
                    lines.append(cur); cur = part
                else:
                    cur = trial
        if cur:
            lines.append(cur)
        lh = size * line_gap
        top = height * cy - lh * len(lines) / 2 + lh / 2
        self.units = []          # (text, x_center, y_center, line_index, word_index)
        wi = 0
        for li, line in enumerate(lines):
            y = top + li * lh
            left = width / 2 - self.font.getlength(line) / 2
            if unit == "line":
                self.units.append((line, width / 2, y, li, wi)); wi += len(line.split()); continue
            if unit == "word":
                x = left
                for w in line.split(" "):
                    wl = self.font.getlength(w)
                    self.units.append((w, x + wl / 2, y, li, wi)); wi += 1
                    x += wl + self.font.getlength(" ") * .8
                continue
            for ci, ch in enumerate(line):
                if ch == " ":
                    wi += 1
                    continue
                x = left + self.font.getlength(line[:ci]) + self.font.getlength(ch) / 2
                self.units.append((ch, x, y, li, wi))
        self.lines = lines


def order_of(n, order, rng):
    idx = list(range(n))
    if order == "reverse":
        idx.reverse()
    elif order == "random":
        rng.shuffle(idx)
    elif order == "center":
        idx.sort(key=lambda i: abs(i - (n - 1) / 2))
    rank = [0] * n
    for r, i in enumerate(idx):
        rank[i] = r
    return rank


def state_tags(s, size, rest=False):
    """ASS override tags for a from-state (rest=False) or the rest state (rest=True)."""
    if rest:
        return r"\alpha&H00&\fscx100\fscy100\frz0\frx0\fry0\blur0\fsp0"
    tags = []
    if "alpha" in s:
        tags.append(fr"\alpha&H{int(s['alpha']):02X}&")
    sc = s.get("scale")
    tags.append(fr"\fscx{s.get('sx', sc or 100)}\fscy{s.get('sy', sc or 100)}")
    for key, tag in (("rz", "frz"), ("rx", "frx"), ("ry", "fry"), ("blur", "blur"), ("fsp", "fsp")):
        if key in s:
            tags.append(fr"\{tag}{s[key]}")
    return "".join(tags)


def build(text, family="pop_scale", start=0.0, dur=2.5, W=1080, H=1920, unit=None, order=None, stagger=None, exit=None,
          font=None, size=None, color="#FFFFFF", accent="#FFD400", outline=3, shadow=2, cy=0.5, words=None, seed=7,
          count_to=None, count_from=0, prefix="", suffix=""):
    """Return (ass_text, info). `words` = [{word,start,end}] for karaoke / highlight timing (absolute seconds)."""
    fam = dict(FAMILIES[family])
    unit = unit or fam.get("unit", "word")
    order = order or fam.get("order", "forward")
    stagger = stagger if stagger is not None else fam.get("stagger", .06 if unit == "word" else .03 if unit == "char" else .15)
    font = Path(font) if font else DEFAULT_FONT
    size = size or int(W * (.15 if len(text) < 14 else .11 if len(text) < 30 else .08))
    rng = random.Random(seed)
    if fam.get("special") == "counter":
        unit = "line"
    lay = Layout(text if fam.get("special") != "counter" else f"{prefix}{count_to}{suffix}", font, size, W, H, unit, cy)
    n = len(lay.units)
    rank = order_of(n, order, rng)
    ex = EXITS.get(exit) if exit else None
    ex_dur = ex["dur"] if ex else 0
    end = start + dur
    head = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
            f"Style: A,{lay.family},{size},{colour(color, 0)},{colour(accent, 0)},&H00101010,&H90000000,0,0,0,0,100,100,0,0,1,{outline},{shadow},5,0,0,0,1",
            f"Style: Box,{lay.family},{size},{colour('#111111', 0)},{colour(accent, 0)},{colour(accent, 0)},{colour(accent, 0)},0,0,0,0,100,100,0,0,3,{max(6, size // 7)},0,5,0,0,0,1",
            "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    ev = []
    acc = colour(accent)
    base = colour(color)
    d = fam.get("dur", .4)
    for i, (u_text, x, y, li, wi) in enumerate(lay.units):
        t0 = start + rank[i] * stagger
        t_exit = end - ex_dur - (rank[i] * stagger * .5 if ex else 0)
        if t0 >= t_exit:
            t0 = max(start, t_exit - .05)
        ms = int(d * 1000)
        pos = fr"\pos({x:.1f},{y:.1f})"
        body = esc(u_text)
        sp = fam.get("special")
        if sp == "typewriter":
            ev.append((t0, t_exit, "A", "{" + pos + "}" + body))
            continue
        if sp == "decode":
            glyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&@*"
            steps = max(2, int(d / .05))
            for s in range(steps):
                ev.append((t0 + s * .05, t0 + (s + 1) * .05, "A", "{" + pos + fr"\1c{acc}" + "}" + rng.choice(glyphs)))
            ev.append((t0 + steps * .05, t_exit, "A", "{" + pos + r"\t(0,120,\fscx112\fscy112)\t(120,240,\fscx100\fscy100)" + "}" + body))
            continue
        if sp == "stroke":
            ev.append((t0, t_exit, "A", "{" + pos + fr"\1a&HFF&\bord{max(2, size // 22)}\3c{acc}\t({ms//2},{ms},\1a&H00&\bord{outline}\3c&H101010&)" + "}" + body))
            continue
        if sp == "box":
            ev.append((t0, t_exit, "Box", "{" + pos + r"\fscx20\fscy20\t(0,140,\fscx110\fscy110)\t(140,240,\fscx100\fscy100)" + "}" + body))
            continue
        if sp == "highlight" and words:
            w = words[min(wi, len(words) - 1)]
            ws, we = float(w["start"]), float(w["end"])
            ev.append((t0, t_exit, "A", "{" + pos + r"\alpha&HFF&\t(0,120,\alpha&H00&)" + "}" + body))
            ev.append((max(t0, ws), min(t_exit, we + .05), "A", "{" + pos + fr"\1c{acc}\t(0,80,\fscx114\fscy114)\t(80,180,\fscx106\fscy106)" + "}" + body))
            continue
        if sp == "karaoke":
            line_words = [w for w in (words or []) if start <= float(w["start"]) < end] or \
                [{"word": x_, "start": start + j * dur * .8 / max(1, len(u_text.split())), "end": start + (j + 1) * dur * .8 / max(1, len(u_text.split()))}
                 for j, x_ in enumerate(u_text.split())]
            tags = "".join(fr"{{\kf{max(1, int((float(w['end']) - float(w['start'])) * 100))}}}" + esc(w["word"]) + " " for w in line_words)
            ev.append((start, t_exit, "A", "{" + pos + fr"\1c{acc}\2c{base}" + "}" + tags.strip()))
            continue
        if sp == "counter":
            frames = max(2, int((d if d > .8 else dur * .7) * 30))
            for f in range(frames):
                p = 1 - (1 - f / (frames - 1)) ** 3
                val = count_from + (count_to - count_from) * p
                txt = f"{prefix}{val:,.0f}{suffix}" if float(count_to).is_integer() else f"{prefix}{val:,.1f}{suffix}"
                ev.append((start + f / 30, start + (f + 1) / 30 if f < frames - 1 else t_exit, "A", "{" + pos + "}" + txt))
            continue
        tags = pos
        dx = fam.get("dx", 0) * size / 100
        dy = fam.get("dy", 0) * size / 100
        if fam.get("clip"):
            tags += fr"\clip(0,{y - size * .62:.0f},{W},{y + size * .62:.0f})"
        if dx or dy:
            tags = fr"\move({x + dx:.1f},{y + dy:.1f},{x:.1f},{y:.1f},0,{ms})" + (tags[len(pos):] if tags.startswith(pos) else "")
        tags += state_tags(fam, size)
        if fam.get("over"):
            o = fam["over"]
            tags += fr"\t(0,{int(ms*.65)},\alpha&H00&\fscx{o}\fscy{o}\frz0\blur0)\t({int(ms*.65)},{ms},\fscx100\fscy100)"
        else:
            tags += fr"\t(0,{ms},{fam.get('ease', 1)},{state_tags(fam, size, rest=True)})"
        if fam.get("flash"):
            tags += fr"\1c&HFFFFFF&\3c&HFFFFFF&\t(0,{ms},\1c{base}\3c&H101010&)"
        if fam.get("squash"):
            tags += fr"	({ms-30},{ms+60},scx122scy78)	({ms+60},{ms+200},scx100scy100)"
        if fam.get("shake"):
            tags += r"\t(" + f"{ms},{ms+60}" + r",\frz-4)\t(" + f"{ms+60},{ms+140}" + r",\frz2)\t(" + f"{ms+140},{ms+220}" + r",\frz0)"
        if fam.get("glitch"):
            for g in range(5):
                a, b = int(g * ms / 5), int((g + 1) * ms / 5)
                tags += fr"\t({a},{b},\fscx{rng.randint(80, 130)}\1c{acc if g % 2 else base})"
            tags += fr"\t({ms},{ms+1},\fscx100\1c{base})"
        if fam.get("flicker"):
            for g in range(6):
                a = int(g * ms / 6)
                tags += fr"\t({a},{a+1},\alpha&H{'FF' if g % 2 == 0 else '00'}&)"
            tags += fr"\t({ms},{ms+1},\alpha&H00&)"
        loop = fam.get("loop")
        if loop:
            span = int((t_exit - t0) * 1000)
            period = 600
            for p0 in range(ms, span, period // 2):
                phase = (p0 // (period // 2) + rank[i]) % 2
                if loop == "wave":
                    tags += fr"\t({p0},{p0 + period // 2},\fscy{108 if phase else 94})"
                elif loop == "pulse":
                    tags += fr"\t({p0},{p0 + period // 2},\fscx{106 if phase else 100}\fscy{106 if phase else 100})"
                else:
                    tags += fr"\t({p0},{p0 + period // 4},\frz{rng.uniform(-6, 6):.1f})"
        ev.append((t0, t_exit, "A", "{" + tags + "}" + body))
        if ex:
            exd = int(ex["dur"] * 1000)
            ex_dx, ex_dy = ex.get("dx", 0) * size / 100, ex.get("dy", 0) * size / 100
            et = fr"\move({x:.1f},{y:.1f},{x + ex_dx:.1f},{y + ex_dy:.1f},0,{exd})" if (ex_dx or ex_dy) else pos
            et += fr"\t(0,{exd},{state_tags(ex, size)})"
            ev.append((t_exit, t_exit + ex["dur"], "A", "{" + et + "}" + body))
    if FAMILIES[family].get("special") == "typewriter":   # one cursor that follows the last typed character
        last = max(rank) if rank else 0
        cx = max((x for _, x, _, _, _ in lay.units), default=W / 2) + size * .35
        cyy = lay.units[-1][2] if lay.units else H / 2
        tcur = start + (last + 1) * stagger
        blinks = int(max(0, (end - tcur)) / .5)
        for b in range(blinks):
            if b % 2 == 0:
                ev.append((tcur + b * .5, tcur + (b + 1) * .5, "A", "{" + fr"\pos({cx:.1f},{cyy:.1f})\1c{acc}" + "}|"))
    lines = head + [f"Dialogue: 0,{ass_time(a)},{ass_time(b)},{style},,0,0,0,,{txt}" for a, b, style, txt in ev if b > a]
    return "\n".join(lines) + "\n", {"family": family, "unit": unit, "order": order, "units": n, "font": lay.family,
                                     "size": size, "lines": lay.lines}


def render(ass_text, src, dest, font=None, start=None, card=None, W=1080, H=1920, dur=3.0):
    """Burn the animation onto a clip, or onto a colour card (card='#101010') when src is None."""
    font = Path(font) if font else DEFAULT_FONT
    with tempfile.TemporaryDirectory() as tmp:
        sub = Path(tmp) / "t.ass"
        sub.write_text(ass_text, encoding="utf-8")
        esc_path = str(sub).replace("\\", "/").replace(":", r"\:")
        fontsdir = str(font.parent).replace("\\", "/").replace(":", r"\:")
        vf = f"ass='{esc_path}':fontsdir='{fontsdir}'"
        if src:
            cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", vf, "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", str(dest)]
        else:
            cmd = ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c={(card or '#101014').replace('#', '0x')}:s={W}x{H}:r=30:d={dur}",
                   "-vf", vf, "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", str(dest)]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode:
            raise RuntimeError(r.stderr[-800:])
    return dest


def probe_size(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip().split(",")
    return int(out[0]), int(out[1])


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("families")
    r = sp.add_parser("render")
    r.add_argument("family", choices=list(FAMILIES)); r.add_argument("--text", required=True)
    r.add_argument("-i", "--input"); r.add_argument("-o", "--output", required=True)
    r.add_argument("--start", type=float, default=0.3); r.add_argument("--dur", type=float, default=2.5)
    r.add_argument("--unit", choices=["char", "word", "line"]); r.add_argument("--order", choices=["forward", "reverse", "center", "random"])
    r.add_argument("--stagger", type=float); r.add_argument("--exit", choices=list(EXITS)); r.add_argument("--font")
    r.add_argument("--size", type=int); r.add_argument("--color", default="#FFFFFF"); r.add_argument("--accent", default="#FFD400")
    r.add_argument("--y", type=float, default=.5, help="vertical centre 0..1"); r.add_argument("--words", help="timed words JSON")
    r.add_argument("--count-to", type=float); r.add_argument("--prefix", default=""); r.add_argument("--suffix", default="")
    r.add_argument("--card", help="colour card instead of a clip, e.g. #101014"); r.add_argument("--size-wh", default="1080x1920")
    g = sp.add_parser("gallery"); g.add_argument("-o", required=True); g.add_argument("--text", default="MAKE IT MOVE")
    a = ap.parse_args(argv)
    if a.cmd == "families":
        for k, v in FAMILIES.items():
            print(f"{k:16s} {v['job']}")
        print("exits:", ", ".join(EXITS))
        return
    if a.cmd == "render":
        W, H = probe_size(a.input) if a.input else tuple(int(x) for x in a.size_wh.split("x"))
        words = None
        if a.words:
            data = json.loads(Path(a.words).read_text(encoding="utf-8"))
            words = data["words"] if isinstance(data, dict) else data
        ass, info = build(a.text, a.family, a.start, a.dur, W, H, a.unit, a.order, a.stagger, a.exit, a.font, a.size, a.color,
                          a.accent, cy=a.y, words=words, count_to=a.count_to if a.count_to is not None else 100, prefix=a.prefix, suffix=a.suffix)
        render(ass, a.input, a.output, a.font, card=a.card, W=W, H=H, dur=a.start + a.dur + 0.6)
        print(json.dumps(dict(info, render=a.output)))
        return
    # gallery: one frame per family at the moment the entrance is mid-way and settled
    import numpy as np
    from PIL import Image, ImageDraw
    W, H = 640, 360
    tiles = []
    with tempfile.TemporaryDirectory() as tmp:
        for fam in FAMILIES:
            ass, _ = build(a.text, fam, 0.1, 2.0, W, H, count_to=2026)
            mp4 = Path(tmp) / f"{fam}.mp4"
            render(ass, None, mp4, W=W, H=H, dur=2.2)
            row = []
            for t in (0.25, 1.4):
                raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", str(mp4), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                     capture_output=True, check=True).stdout
                row.append(np.frombuffer(raw, np.uint8).reshape(H, W, 3))
            tiles.append((fam, np.hstack(row)))
    cols = 3
    th, tw = H // 2, W
    sheet = Image.new("RGB", (cols * tw, math.ceil(len(tiles) / cols) * (th + 20)), (10, 10, 12))
    d = ImageDraw.Draw(sheet)
    for n, (fam, img) in enumerate(tiles):
        x, y = (n % cols) * tw, (n // cols) * (th + 20)
        sheet.paste(Image.fromarray(img).resize((tw, th)), (x, y))
        d.text((x + 4, y + th + 3), fam, fill=(230, 230, 230))
    sheet.save(a.o, quality=88)
    print(a.o)


if __name__ == "__main__":
    main()
