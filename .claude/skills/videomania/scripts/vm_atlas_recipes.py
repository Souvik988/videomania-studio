"""Original local constructions for the atlas guide's examples and common personal terms."""
import math
from pathlib import Path

import vm_env

RECIPES = {
    "flash-pop": ("TERM-001", "TERM-024", "VE-01326"),
    "glass-title": ("TERM-003", "VE-01853"),
    "clone-trail": ("TERM-011", "VE-01113"),
    "background-wipe": ("TERM-012",),
    "lyric-pop": ("TERM-023", "VE-02036"),
    "monochrome": ("TERM-004",), "negative-monochrome": ("TERM-007",),
    "negative": ("TERM-027",), "mirror": ("TERM-028",), "rotate": ("TERM-029",),
    "reverse": ("TERM-030",), "punch-in": ("TERM-031",), "pull-back": ("TERM-002",),
    "waveform": ("TERM-019",), "spectrum": ("TERM-020",), "silhouette": ("TERM-021",),
    "exclusion": ("TERM-014",), "overlay": ("TERM-018", "TERM-022"),
}
BY_ID = {key: name for name, ids in RECIPES.items() for key in ids}
NEEDS = {"flash-pop": "--text", "glass-title": "--text", "clone-trail": "--mask with the isolated subject",
         "background-wipe": "--next and --mask with the isolated subject", "lyric-pop": "--words transcript JSON",
         "silhouette": "--mask with the isolated subject", "waveform": "an audio stream", "spectrum": "an audio stream",
         "exclusion": "--next overlay", "overlay": "--next overlay"}


def title_mask(text, size, dest):
    from PIL import Image, ImageDraw, ImageFont
    w, h = size
    if not text or not text.strip():
        raise ValueError("Provide --text for the title")
    if len(text) > 500:
        raise ValueError("Use a title of up to 500 characters")
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    fonts = [Path("C:/Windows/Fonts/arialbd.ttf"), Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
             Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf")]
    face = next((str(path) for path in fonts if path.is_file()), "DejaVuSans-Bold.ttf")
    for n in range(max(12, min(w, h)//4), 7, -2):
        font = ImageFont.truetype(face, n)
        box = draw.multiline_textbbox((0, 0), text, font=font, align="center")
        if box[2]-box[0] < w*0.90 and box[3]-box[1] < h*0.72:
            break
    else:
        raise ValueError("Title exceeds the safe area. Supply shorter lines.")
    draw.multiline_text(((w-box[2]-box[0])/2,(h-box[3]-box[1])/2), text, font=font, align="center", fill=255)
    mask.save(dest)


def lyrics(words_file, size, dest):
    if not words_file:
        raise ValueError("Supply --words with timed word, start and end fields")
    from vm_dissect import _ass_time
    data = vm_env.read_json(words_file)
    words = data["words"] if isinstance(data, dict) else data
    w, h = size
    lines = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {w}", f"PlayResY: {h}", "[V4+ Styles]",
             "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
             f"Style: Pop,Arial,{int(h*.075)},&H00FFFFFF,&H00FFFFFF,&H00181818,&H80000000,-1,0,0,0,100,100,0,0,1,2,0,2,12,12,{int(h*.18)},1",
             "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    previous = -1
    for word in words:
        start, end = float(word["start"]), float(word["end"])
        if not (math.isfinite(start) and math.isfinite(end) and 0 <= start < end and previous <= start):
            raise ValueError("Invalid timed word")
        previous = start
        text = str(word["word"]).strip().replace("\\", "＼").replace("{", "｛").replace("}", "｝").replace("\n", " ")
        lines.append(f"Dialogue: 0,{_ass_time(start)},{_ass_time(end)},Pop,,0,0,0,,"
                     + r"{\fscx75\fscy75\t(0,80,\fscx112\fscy112)\t(80,155,\fscx100\fscy100)}" + text)
    if not words:
        raise ValueError("The timed word list is empty")
    dest.write_text("\n".join(lines), encoding="utf-8")


def command(name, a, folder):
    info = vm_env.ffprobe(a.input)
    vid = next(s for s in info["streams"] if s["codec_type"] == "video")
    size = w,h = int(vid["width"]),int(vid["height"])
    length = float(vid.get("duration") or info["format"]["duration"])
    audio = any(s["codec_type"] == "audio" for s in info["streams"])
    extra = []
    filters = {"monochrome":"hue=s=0", "negative-monochrome":"hue=s=0,negate", "negative":"negate",
               "mirror":"hflip", "rotate":"hflip,vflip", "reverse":"reverse",
               "punch-in":f"crop=trunc(iw*.82/2)*2:trunc(ih*.82/2)*2,scale={w}:{h}",
               "pull-back":f"zoompan=z='max(1,1.28-0.28*on/{max(1,round(length*30)-1)})':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:fps=30:s={w}x{h}"}
    if name in filters:
        vf = ("fps=30," if name == "pull-back" else "") + filters[name]
        return ["-map","0:v:0","-map","0:a:0?","-vf",vf] + (["-af","areverse"] if name=="reverse" and audio else [])
    if name == "lyric-pop":
        lyrics(a.words, size, folder/"lyrics.ass")
        return ["-map","0:v:0","-map","0:a:0?","-vf","ass=lyrics.ass"]
    if name in ("waveform", "spectrum"):
        if not audio:
            raise ValueError("An audio stream is required")
        height = max(8, h//5)
        vis = (f"showwaves=s={w}x{height}:mode=line:rate=30:colors=white" if name == "waveform" else
               f"showfreqs=s={w}x{height}:mode=bar:rate=30:ascale=log:fscale=log:colors=white")
        graph = f"[0:a]{vis},format=rgba,colorkey=black:0.05:0.04[vis];[0:v][vis]overlay=0:H-h[v]"
    elif name in ("flash-pop", "glass-title"):
        title_mask(a.text, size, folder/"title.png")
        extra = ["-loop","1","-framerate","30","-i","title.png"]
        if name == "glass-title":
            graph = ("[0:v]split=2[base][copy];[copy]gblur=sigma=6,eq=brightness=0.15:saturation=0.78[glass];"
                     "[1:v]format=gray,split=2[matte][edge];[base][glass][matte]maskedmerge[frost];"
                     "[edge]edgedetect=low=0.03:high=0.12,format=gray[outline];[frost][outline]blend=all_mode=screen[v]")
        else:
            graph = (f"[1:v]format=gray,split[mask][white];[white]lut=y=255,format=rgb24[col];[col][mask]alphamerge,"
                     "scale=w='trunc(iw*(if(lt(t,0.13),0.72+3*t,1+0.11*exp(-16*(t-0.13))))/2)*2':h=-2:eval=frame[title];"
                     "[0:v]eq=brightness='if(lt(t,0.067),0.12,0)':eval=frame[base];[base][title]overlay=(W-w)/2:(H-h)/2[v]")
    elif name in ("exclusion","overlay"):
        if not a.next:
            raise ValueError("Provide the overlay clip with --next")
        extra = ["-i",str(a.next.resolve())]
        graph = f"[1:v]scale={w}:{h},setsar=1[over];[0:v][over]blend=all_mode={name}:all_opacity=0.7[v]"
    else:
        if not a.mask or (name == "background-wipe" and not a.next):
            raise ValueError(NEEDS[name])
        idx = 1
        if name == "background-wipe":
            extra += ["-i",str(a.next.resolve())]
            idx += 1
        extra += ["-i",str(a.mask.resolve())]
        graph = f"[{idx}:v]scale={w}:{h},format=gray[matte];"
        if name == "background-wipe":
            graph += (f"[0:v]split[old][subject];[1:v]scale={w}:{h}[new];"
                      f"[old][new]blend=all_expr='if(lt(X/W,T/{a.duration}),B,A)'[background];"
                      "[background][subject][matte]maskedmerge[v]")
        elif name == "silhouette":
            graph += "[0:v]split[base][copy];[copy]lutrgb=r=0:g=0:b=0[ink];[base][ink][matte]maskedmerge[v]"
        else:
            graph += ("[0:v]split[base][copy];[copy][matte]alphamerge,format=rgba,"
                      "tpad=start_duration=0.18:start_mode=clone[clone];[base][clone]overlay=W*0.18:0[v]")
    return extra + ["-filter_complex",graph,"-map","[v]","-map","0:a:0?","-t",str(length)]
