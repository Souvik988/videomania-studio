"""Compile every atlas entry (2,925 records + 34 personal terms) to something this workstation renders.

Engines: glsl (atlas_fx operator), gl-transition (bundled shader), xfade (FFmpeg transition), ffmpeg (native filter),
text (atlas_text family), time / sound (atlas_edit op), edit (a director rule realised in planning and assembly),
graphic (HyperFrames motion kit), tool (an existing vm command), control (a parameter in the operator language).

Fidelity says how close the local build is, and it is always reported:
  exact     the same documented algorithm (FFmpeg filter, the named shader)
  close     the same visual construction rebuilt locally
  family    a local member of the same visual family (host-specific look not reproduced)
  editorial an editing decision the director makes (cut grammar, structure, shot choice)
  footage   needs a particular kind of source shot; the director prefers such clips or substitutes a digital move
  control   a rig/utility control: in this system it is a parameter of an operator

  python atlas_compile.py build      -> atlas/compiled.json + coverage
  python atlas_compile.py show VE-00001
"""
import argparse
import json
import re
from collections import Counter
from functools import lru_cache

import vm_env

OUT = vm_env.SKILL_DIR / "atlas" / "compiled.json"
STOP = {"bcc", "s", "cc", "filter", "effect", "the", "and", "a", "of", "to", "in", "on", "by", "with", "ml", "for",
        "ntsc", "pal", "basic", "advanced", "studio", "fast", "2", "3", "ii", "iii", "i", "2d", "-", "layer", "markers"}


def norm(name):
    s = re.sub(r"^(BCC\+?\s*|S_|CC\s+)", "", name)
    s = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", s).replace("_", " ").replace(":", " ")
    return re.sub(r"[^a-z0-9 &/+-]+", " ", s.lower()).strip()


def tokens(s):
    return {t for t in re.findall(r"[a-z0-9]+", s.lower()) if t not in STOP and len(t) > 1}


@lru_cache(maxsize=1)
def op_index():
    import atlas_fx
    return {k: (tokens(o["keys"] + " " + k.replace("_", " ")), " " + o["keys"].lower() + " ") for k, o in atlas_fx.OPS.items()}


def best_op(name, purpose="", slots=None):
    import atlas_fx
    n, toks, ptoks = norm(name), tokens(norm(name)), tokens(purpose)
    best, score = None, 0.0
    for k, (keys, text) in op_index().items():
        if slots and atlas_fx.OPS[k]["slot"] not in slots:
            continue
        s = 0.0
        if f" {n} " in text:
            s += 3.0
        s += 1.2 * len(toks & keys) / max(1, len(toks))
        s += 0.25 * len(ptoks & keys) / max(1, len(ptoks))
        if s > score:
            best, score = k, s
    return best, score


@lru_cache(maxsize=1)
def shader_index():
    from vm_atlas_adapters import shaders
    return {s: tokens(norm(s)) for s in shaders()}


def best_shader(name):
    toks = tokens(norm(name)) - {"wipe", "dissolve", "transition"} or tokens(norm(name))
    best, score = None, 0.0
    for s, st in shader_index().items():
        if not st:
            continue
        sc = len(toks & st) / len(toks | st)
        if norm(s).replace(" ", "") == norm(name).replace(" ", ""):
            sc = 2
        if sc > score:
            best, score = s, sc
    return best, score


XFADE = [("dip to black|fade - dip to black|fade through black|fade to/from black|cut to black", "fadeblack"),
         ("dip to white|flash to white|fade through white|fade - flash", "fadewhite"), ("dip to color", "fadeblack"),
         ("cross dissolve|additive dissolve|film dissolve|optical dissolve|^dissolve$|blur dissolve|match dissolve", "dissolve"),
         ("clock", "radial"), ("iris|circle", "circleopen"), ("barn door|split", "horzopen"), ("push|slide", "slideleft"),
         ("wipe", "wipeleft"), ("squeeze|stretch", "squeezeh"), ("pixel", "pixelize"), ("zoom", "zoomin"), ("fade|luma", "fade")]

TEXT = [("typewriter|type on|typeon|insert text|word processor|write-on|write on", "typewriter"),
        ("decod|encod|encrypt|shuffle|scramble|algorithm|data|alphabet|dealer|exchange|dictionary|chaotic", "decode"),
        ("rain|drip|snowflake", "rain_in"), ("karaoke", "karaoke"), ("word-by-word|lyric|buzz word|pop buzz", "word_highlight"),
        ("counter|countdown|number|percentage|currency|timecode|time format|frame number|comp time|time date", "counter"),
        ("box|bars|yellow boxes|hazard|white trim|cut shapes|text bar", "box_highlight"), ("stroke|fill", "stroke_fill"),
        ("glitch|bad reception|electro|transporter|algorithm loop|warp 9", "glitch_in"), ("flicker|fluorescent|neon|blinky|office light", "flicker_in"),
        ("flash|exposure|spin flash|broadway|sonar|emerge|shadows|silhouettes|overlay|light", "flash_in"),
        ("typo|tracking|contract|extend|spacing|stretchy|spasm|magnify", "tracking_in"), ("stretch", "stretch_in"),
        ("blur|foggy|evaporate|smokey|bullet train", "blur_in"), ("3d|cascade|tumble|fly down|position z|flutter", "cascade_3d"),
        ("flip|back flip|front|backside|somersault", "flip_x"), ("rotate y|swing", "flip_y"),
        ("spin|twirl|whirl|spiral|pinwheel|rotat|lasso|newton|retrograde|tire|dust devil|clockwise|loop", "twirl_in"),
        ("zoom|vanishing|superhero|large scale|zoom forward", "zoom_through"), ("slam|punching|karate|six-shooter|explosion", "slam"),
        ("drop|bounce|hop|leapfrog|bungee|yo-yo|springy|balloon|raquetball|hurdles|bump", "drop_bounce"),
        ("random", "random_fade"), ("fly|slide|jetstream|zippy|incoming|conveyor|roadtrip|angle|stack", "fly_in_left"),
        ("wave|ocean|ripple|wobble|sea-sick|current|tide|wheatfield|wind|serpent|squirmy|centipede|organism|ant", "wave_loop"),
        ("wiggl|rattle|quiver|jitter|simmer|boiling|insect|horsefly|hummingbird|frenzy|nest|chewing|rubber", "wiggle_loop"),
        ("pulse|breath|let's dance|scale up|scale down|grow", "pulse_loop"), ("wipe|rise|insert|underscore|sprouts|climber", "rise_mask"),
        ("fade up", "fade_up"), ("fade", "fade_by_char"), ("pop|scale|bounce", "pop_scale")]
TEXT_EXIT = [("raining characters out|rain", "rain_out"), ("fly off|slide off|downhill slide off|down and out", "fly_off_right"),
             ("twirl off|spiral exit", "twirl_off"), ("stretch out", "stretch_out"), ("zoom away", "zoom_away"), ("fade out|out", "fade_out")]

EDIT = {  # editorial grammar: name -> (engine target, how the director realises it)
    "J-cut": ("audio_lead", "Next shot's sound starts 0.3-0.8 s before its picture (montage audio offset)."),
    "L-cut": ("audio_tail", "Outgoing sound continues 0.3-0.8 s over the new picture."),
    "Split edit": ("audio_lead", "Audio and picture boundaries differ (J or L)."),
    "Jump cut": ("time:jump_cut_punch", "Skip time inside the same shot with a 15 % tighter crop."),
    "Punch-in cut": ("glsl:punch_in", "Instant tighter crop on the emphasis word."),
    "Smash cut": ("smash", "Hard cut from loud to quiet (or reverse) with an exposure hit and a silence drop."),
    "Cut to black": ("time:cut_to_black", "Picture to black for a held beat."),
    "Flash insert": ("time:flash_frames", "2-4 frame insert of a different image or white frames."),
    "Quick shot": ("pace:short", "A 0.3-0.6 s shot as an accent."),
    "Breather clip": ("pace:long", "A calmer 3-5 s shot after a dense passage; effects off."),
    "Cut on the beat": ("pace:beat", "Picture cuts snap to music beats within 140 ms."),
    "Match cut": ("shot:match", "Choose the next clip whose composition/colour matches the outgoing frame."),
    "Graphic match": ("shot:match", "Next clip chosen by shape/colour similarity of frames."),
    "Motion match cut": ("shot:match_motion", "Next clip chosen by similar dominant motion direction."),
    "Match on action": ("shot:match_motion", "Continue the movement across the cut."),
    "Cutaway": ("shot:cutaway", "Insert related B-roll while the voice continues."),
    "Cut-in": ("glsl:punch_in", "Move from wide to a detail inside it (digital cut-in on the same clip)."),
    "Axial cut": ("glsl:punch_in", "Jump closer along the same axis (stepped crop)."),
    "Crosscutting": ("structure:alternate", "Alternate two clip banks to link parallel actions."),
    "Contrast cut": ("shot:contrast", "Choose the next clip opposite in brightness/colour/motion."),
    "Reveal cut": ("shot:reveal", "Withhold then show: wide reveal after a detail."),
    "Reaction cut": ("shot:people", "Cut to a face/person clip after a claim."),
    "Callback cut": ("shot:callback", "Reuse an earlier clip near the end to reframe it."),
    "Invisible cut": ("transition:whip_pan", "Hide the cut in fast motion or a dark frame."),
    "Sound match cut": ("sound:stinger", "Link scenes with a matching sound hit across the cut."),
    "Jump-scare cut": ("smash", "Silence then a loud hit with an abrupt picture."),
    "Eye-trace cut": ("shot:eyetrace", "Keep the next point of interest near the previous one."),
    "Elliptical edit": ("pace:ellipsis", "Drop the obvious middle of an action."),
    "Straight cut": ("pace:cut", "A plain cut."),
}


def route_text(r):
    n = r["name"].lower()
    sub = (r.get("subcategory") or "").lower()
    if "animate out" in sub or re.search(r"\bout\b|off\b|exit|away", n):
        exit_ = next((e for pat, e in TEXT_EXIT if re.search(pat, n)), "fade_out")
        return dict(engine="text", target="fade_up", exit=exit_, fidelity="family", how=f"vm atlas text render fade_up --exit {exit_}")
    fam = next((f for pat, f in TEXT if re.search(pat, n)), None)
    unit = "char" if "character" in n or "chars" in n else "line" if "line" in n else "word" if "word" in n else None
    fid = "close" if fam and any(x in n for x in ("typewriter", "fade", "pop", "flip", "spin", "rain", "decod", "tracking", "karaoke", "counter", "blur", "stretch", "bounce")) else "family"
    fam = fam or ("cascade_3d" if "3d" in sub else "wave_loop" if "organic" in sub or "paths" in sub else "pop_scale")
    out = dict(engine="text", target=fam, fidelity=fid, how=f"vm atlas text render {fam} --text ...")
    if unit:
        out["unit"] = unit
    return out


AUDIO_FX = [("delay|echo|multitap", "aecho"), ("reverb", "aecho"), ("chorus|flange", "chorus"), ("phaser", "aphaser"),
            ("deesser", "deesser"), ("hum", "bandreject"), ("denoise|noise reduction|click", "afftdn"), ("compress|dynamics|limiter|mastering|tube", "acompressor"),
            ("loudness|amplify|channel volume|volume", "volume"), ("eq|equaliz|bass|treble|tone|scientific|fft|notch|bandpass|pass", "equalizer"),
            ("pitch", "rubberband"), ("invert", "aeval"), ("swap|fill left|fill right|channel mixer|stereo", "pan"),
            ("distortion|guitar|blaster|modulator", "acrusher"), ("backwards", "areverse"), ("vocal enhancer", "highpass")]
SOUND_EDIT = [("tape-stop|tape stop", "tape_stop"), ("filter-sweep|filter sweep", "filter_sweep"), ("reverse reverb|reverse-cymbal", "reverse_reverb"),
              ("delay throw", "delay_throw"), ("reverb-tail|reverb tail", "reverb_tail"), ("silence drop|music hard stop", "silence_drop"),
              ("riser", "riser"), ("perspective", "underwater")]
SOUND_MIX = {"Whoosh transition": "sfx whoosh at the cut (fx_pass sounds)", "Stinger accent": "sfx stinger at the cut",
             "Foley-accented cut": "sfx hit synced to the action", "Sound bridge": "music continues across the cut (sound_mix)",
             "Room-tone bridge": "ambience bed under gaps (sound_mix --amb)", "Seamless ambience loop": "acrossfade loop of ambience",
             "Beat-aligned audio splice": "music edits on beats (music_map)", "Phrase-based music edit": "music_map phrase sections",
             "Diegetic-to-score transition": "filter_sweep reversed into full mix", "Offscreen sound reveal": "J-cut sound lead",
             "Audio crossfade": "acrossfade", "Equal-power crossfade": "acrossfade c1=qsin c2=qsin", "Linear-gain crossfade": "acrossfade c1=tri c2=tri",
             "Microfade": "afade 5 ms at every cut", "Audio fade": "afade", "Dialogue overlap": "J/L cut", "Dialogue checkerboarding": "separate stems in sound_mix"}

CAMERA = {"Dolly zoom": "dolly_zoom", "Dutch angle": "dutch_tilt", "Handheld shot": "handheld", "Ken Burns move": "ken_burns",
          "Snap zoom": "punch_in", "Rack focus": "rack_focus", "Shallow-focus composition": "lens_bokeh", "Inverted shot": "mirror_fold",
          "Digital reframing": "punch_in", "Subject-locked reframing": "punch_in", "Dolly shot": "ken_burns", "Optical zoom": "punch_in",
          "Pan shot": "ken_burns", "Tilt shot": "ken_burns", "Truck shot": "ken_burns", "Pedestal move": "ken_burns", "Crane shot": "pull_out",
          "Tracking shot": "ken_burns", "Arc shot": "perspective_tilt", "Body-mounted shot": "handheld", "Gimbal shot": "ken_burns",
          "Close-up": "punch_in", "Extreme close-up": "punch_in", "Medium close-up": "punch_in", "Symmetrical composition": "mirror_fold",
          "Frame within a frame": "frame_inset", "Bird's-eye view": "perspective_tilt"}
FOOTAGE = {"Establishing shot", "Extreme wide shot", "Wide shot", "Eye-level shot", "Group shot", "High-angle shot", "Low-angle shot",
           "Master shot", "Medium long shot", "Medium shot", "Over-the-shoulder shot", "Point-of-view shot", "Two-shot", "Locked-off shot",
           "Deep-focus composition", "Negative-space composition", "One-point perspective composition", "Rule-of-thirds composition"}
TIME = [("freeze|hold segment", "freeze"), ("reverse|rewind", "reverse"), ("speed ramp|beat-matched|speed-ramp", "speed_ramp"),
        ("ramp to a freeze", "ramp_to_freeze"), ("stutter|alternating", "stutter"), ("ping-pong|action loop", "ping_pong"),
        ("step|pixilation|stop-motion|stepped", "step_print"), ("instant replay", "instant_replay"), ("time-compressed", "time_compress_reveal"),
        ("fast motion|hyperlapse|time-lapse", "fast_motion"), ("slow|frame-rate conform|optical-flow|frame-blended", "slow_motion")]
STRUCTURE = "Editing styles"

TERMS = {"TERM-001": ("text", "pop_scale", "close"), "TERM-002": ("glsl", "pull_out", "close"), "TERM-003": ("recipe", "glass-title", "close"),
         "TERM-004": ("glsl", "mono_punch", "close"), "TERM-005": ("edit", "pace:long", "editorial"), "TERM-006": ("glsl", "handheld", "family"),
         "TERM-007": ("recipe", "negative-monochrome", "close"), "TERM-008": ("glsl", "exposure_flash", "close"), "TERM-009": ("glsl", "film_grain", "family"),
         "TERM-010": ("edit", "pace:short", "editorial"), "TERM-011": ("recipe", "clone-trail", "close"), "TERM-012": ("recipe", "background-wipe", "close"),
         "TERM-013": ("text", "pop_scale", "family"), "TERM-014": ("recipe", "exclusion", "close"), "TERM-015": ("tool", "vm media key", "close"),
         "TERM-016": ("glsl", "iris_punch", "family"), "TERM-017": ("gl-transition", "LumaWipe", "close"), "TERM-018": ("recipe", "overlay", "close"),
         "TERM-019": ("ffmpeg", "showwaves", "exact"), "TERM-020": ("ffmpeg", "showfreqs", "exact"), "TERM-021": ("recipe", "silhouette", "close"),
         "TERM-022": ("recipe", "overlay", "close"), "TERM-023": ("text", "word_highlight", "close"), "TERM-024": ("text", "pop_scale", "close"),
         "TERM-025": ("time", "slow_motion", "close"), "TERM-026": ("glsl", "handheld", "close"), "TERM-027": ("glsl", "invert", "exact"),
         "TERM-028": ("ffmpeg", "hflip", "exact"), "TERM-029": ("ffmpeg", "vflip", "exact"), "TERM-030": ("time", "reverse", "exact"),
         "TERM-031": ("glsl", "punch_in", "close"), "TERM-032": ("tool", "scripts/greenscreen_key.py", "close"), "TERM-033": ("edit", "transition", "editorial"),
         "TERM-034": ("edit", "pace:cut", "editorial")}

HOW = {"glsl": "vm atlas fx render {t} CLIP -o OUT", "gl-transition": "vm atlas apply {id} A.mp4 --next B.mp4 -o OUT",
       "xfade": "ffmpeg xfade transition={t}", "ffmpeg": "vm atlas apply {id} CLIP -o OUT", "text": "vm atlas text render {t} --text ...",
       "time": "vm atlas edit picture {t} CLIP -o OUT --at S", "sound": "vm atlas edit sound {t} CLIP -o OUT --at S",
       "recipe": "vm atlas apply {id} CLIP -o OUT", "edit": "director rule {t}", "graphic": "HyperFrames motion kit (vm graphic / motion-kit)",
       "tool": "{t}", "control": "operator parameter"}


def mk(engine, target, fidelity, **extra):
    return dict(engine=engine, target=target, fidelity=fidelity, **extra)


EXPLICIT = {"Transform": ("glsl", "punch_in", "family"), "Auto Reframe": ("tool", "vm media reframe", "close"), "Spacer": ("control", "parameter", "control"),
            "HDR Tools filter": ("glsl", "film_print", "family"), "Minimax": ("ffmpeg", "erosion", "close"), "Twisty Ribbons 2": ("graphic", "twisty ribbons", "family"),
            "BCC WitnessProtection": ("glsl", "mosaic", "close"), "Basic Text": ("text", "fade_up", "family"), "Path Text": ("text", "wave_loop", "family"),
            "Detail-preserving Upscale": ("ffmpeg", "scale", "close")}
CATEGORY_DEFAULT = {"Blur & focus": "gauss_blur", "Distortion": "turbulence", "Color & grading": "grade", "Light & glow": "glow", "Stylization": "cartoon",
                    "Texture & grain": "film_grain", "Tiling & patterns": "tile_grid", "Time & motion": "echo_feedback", "3D & perspective": "perspective_tilt",
                    "Camera & framing": "punch_in", "Framing & layout": "frame_inset", "Keying & compositing": "luma_displace", "360 & immersive": "polar_warp",
                    "Legacy & compatibility": "film_grain", "Graphics & generators": "fog_drift", "Particles & simulation": "embers"}


def compile_entry(r):
    c = _compile_entry(r)
    if c["engine"] == "glsl" and not c.get("target"):
        c.update(target=CATEGORY_DEFAULT.get(r.get("category"), "grade"), fidelity="family")
    return c


def _compile_entry(r):
    from vm_atlas_adapters import route
    if r["id"].startswith("TERM-"):
        e, t, f = TERMS[r["id"]]
        return mk(e, t, f)
    name, cat, sub = r["name"], r.get("category", ""), r.get("subcategory", "")
    group, purpose = r.get("research_group"), r.get("what_it_does", "")
    base = route(r)
    if base["adapter"] == "recipe":
        return mk("recipe", base["recipe"], "close")
    if group == "gl_transitions":
        return mk("gl-transition", name, "exact")
    if group == "ffmpeg":
        if base["adapter"] == "xfade":
            return mk("xfade", base["transition"], "exact")
        return mk("ffmpeg", name, "exact", ports=base.get("ports"))
    n = name.lower()
    if name in EXPLICIT:
        e, t, f = EXPLICIT[name]
        return mk(e, t, f)
    if re.search(r"page (turn|curl|peel)|\bcurl\b", n):
        return mk("gl-transition", "InvertedPageCurl", "close")
    if re.search(r"convolve|kernel", n):
        return mk("glsl", "sharpen", "family")
    if re.search(r"scoop mask|lower third|left third", n):
        return mk("graphic", "lower third", "family", rule="Lower-third panel from the motion kit.")
    if group != "ffmpeg" and re.search(r"\bkey\b|keyer|keylight|key cleaner", n) and "key light" not in n:
        if re.search("luma|linear luma|make alpha|inner/outer|two way", n):
            return mk("ffmpeg", "lumakey", "close")
        return mk("tool", "scripts/greenscreen_key.py (or ffmpeg chromakey)", "close")
    if name in EDIT:
        t, how = EDIT[name]
        return mk("edit", t, "editorial", rule=how)
    if group == "editorial":
        if cat == "Camera & framing":
            if name in CAMERA:
                return mk("glsl", CAMERA[name], "close" if name in ("Dolly zoom", "Dutch angle", "Ken Burns move", "Rack focus", "Snap zoom", "Digital reframing") else "family")
            return mk("edit", "shot:" + norm(name).replace(" ", "_"), "footage", rule="Prefer a source clip of this shot type (vm see tags); else a digital reframe.")
        if cat == "Time & motion":
            op = next((o for pat, o in TIME if re.search(pat, n)), "speed_ramp")
            return mk("time", op, "close")
        if cat == "Audio & sound":
            op = next((o for pat, o in SOUND_EDIT if re.search(pat, n)), None)
            if op:
                return mk("sound", op, "close")
            return mk("edit", "sound:" + norm(name).replace(" ", "_"), "editorial", rule=SOUND_MIX.get(name, "sound_mix rule"))
        if cat == "Editing styles":
            return mk("edit", "structure:" + norm(name).replace(" ", "_"), "editorial", rule=purpose)
        if cat == "Cuts & editing":
            return mk("edit", "timeline:" + norm(name).replace(" ", "_"), "editorial", rule=purpose + " (opsgen edit / vm edit)")
        if cat == "Transitions":
            sh, sc = best_shader(name)
            op, os_ = best_op(name, purpose, {"cut", "accent", "hook"})
            if sc >= .5:
                return mk("gl-transition", sh, "close")
            if os_ >= 1:
                return mk("glsl", op, "close")
            xf = next((x for pat, x in XFADE if re.search(pat, n)), None)
            return mk("xfade", xf, "close") if xf else mk("gl-transition", sh or "Fade", "family")
        if cat == "Audio visualization":
            return mk("ffmpeg", "showfreqs" if "spectrum" in n else "showwaves", "family")
    if cat == "Text & typography":
        return route_text(r)
    if cat == "Transitions":
        sh, sc = best_shader(name)
        xf = next((x for pat, x in XFADE if re.search(pat, n)), None)
        op, os_ = best_op(name, purpose, {"cut", "accent", "hook"})
        if sc >= .6:
            return mk("gl-transition", sh, "close")
        if os_ >= 1.2:
            return mk("glsl", op, "family", centre="around")
        if xf:
            return mk("xfade", xf, "close" if re.search("dissolve|dip|wipe|slide|push|iris|clock", n) else "family")
        return mk("gl-transition", sh or "Fade", "family")
    if cat == "Audio & sound":
        f = next((x for pat, x in AUDIO_FX if re.search(pat, n)), "anequalizer")
        return mk("ffmpeg", f, "family")
    if cat == "Audio visualization":
        return mk("ffmpeg", "showfreqs" if "spectrum" in n or "ring" in n else "showwaves", "family")
    if cat == "Rigging & utilities":
        m = {"Motion Tile": ("glsl", "mirror_tile"), "Flip": ("ffmpeg", "vflip"), "Flop": ("ffmpeg", "hflip"), "Flip + Flop": ("ffmpeg", "transpose"),
             "Apply Color LUT": ("ffmpeg", "lut3d"), "Crop Edges": ("ffmpeg", "crop"), "Rounded Crop": ("glsl", "frame_inset"),
             "Stroke": ("graphic", "stroke"), "Simple Text": ("text", "fade_up"), "BCC Beat Reactor": ("tool", "vm media beats"),
             "Metadata & Timecode Burn-in": ("ffmpeg", "drawtext"), "Auto Align": ("tool", "vm media stabilize")}
        if name in m:
            return mk(m[name][0], m[name][1], "close")
        return mk("control", "parameter", "control", rule="Expressed as an operator parameter or a vm/opsgen control.")
    if cat == "Restoration":
        m = [("noise|grain", "hqdn3d"), ("deband|band", "deband"), ("flicker", "deflicker"), ("interlace|field", "bwdif"),
             ("block|dv", "pp7"), ("dust|scratch|pixel fixer|dropout", "median"), ("stabil|optical", "deshake"), ("up ?res|uprez|upscale|sharp", "scale"),
             ("safe|broadcast|limiter", "limiter"), ("lens", "lenscorrection"), ("spill|fringe", "despill"), ("remov|wire|clone", "removelogo"),
             ("frame|repair", "minterpolate"), ("beauty", "smartblur"), ("reframe", "crop")]
        f = next((x for pat, x in m if re.search(pat, n)), "hqdn3d")
        return mk("ffmpeg", f, "family")
    if cat == "Keying & compositing":
        if re.search("chroma|green|keylight|primatte|ultra key|color difference|color key|color range|linear color|two way|spill", n):
            return mk("tool", "scripts/greenscreen_key.py (or ffmpeg chromakey)", "close")
        if re.search("luma|light matte|extract", n):
            return mk("ffmpeg", "lumakey", "close")
        if re.search("roto|matte|mask|cryptomatte|depth|face|subject|holdout|garbage|refine|choker|silhouette|cutout", n):
            return mk("tool", "vm media key / vm object (subject matte)", "close")
        if re.search("blend|composite|arithmetic|calculations|math|mix|add|difference|multiply|screen|overlay|exclusion|soft light", n):
            return mk("ffmpeg", "blend", "close")
        op, _ = best_op(name, purpose)
        return mk("glsl", op, "family")
    if cat == "Blending modes":
        return mk("ffmpeg", "blend", "exact" if not re.search("alpha", n) else "close")
    if cat == "Tracking & stabilization" or re.search("tracker|match move|mocha|corner pin studio", n):
        return mk("tool", "vm media track", "close")
    if cat == "Motion animation" and re.search(r"\bout\b", n):
        exit_ = {"Fade Out": "fade_out", "Slide Out": "fly_off_right", "Spin Out": "twirl_off", "Tumble Out": "rain_out", "Shrink Out": "zoom_away",
                 "Grow Out": "zoom_past", "Pop Out": "zoom_away", "Bungee Out": "zoom_away", "Flicker Out": "fade_out"}.get(name, "fade_out")
        return mk("text", "fade_up", "family", exit=exit_)
    if cat == "Motion animation":
        m = [("fade", "fade_up"), ("pop|scale bounce|grow|bungee", "pop_scale"), ("spin|rotate", "spin_in"), ("slide", "fly_in_left"),
             ("tumble", "cascade_3d"), ("flicker|blink|random on", "flicker_in"), ("wiggl|jitter", "wiggle_loop"), ("pulse|breathe|bob|yoyo|wave", "pulse_loop"),
             ("shrink", "pop_scale"), ("autoscroll|drift", "fly_in_bottom")]
        fam = next((f for pat, f in m if re.search(pat, n)), None)
        if fam:
            return mk("text", fam, "family", rule="Layer animation; for footage use the matching camera operator.")
        return mk("control", "parameter", "control", rule="Expression/behaviour driver: an operator parameter over time.")
    if cat == "Graphics & generators":
        if re.search("spectrum|waveform|phase scope|graph|bar graph|radial bars", n):
            return mk("ffmpeg", "showfreqs" if "spectrum" in n or "bar" in n else "showwaves", "family")
        if re.search("timecode|time date|numbers", n):
            return mk("text", "counter", "close")
        if re.search("gradient|ramp|4-color|color solid|fill|paint bucket", n):
            return mk("glsl", "color_wash", "close")
        if re.search("grid|checker|cross|stripes|lines|op art|truchet|japanese|concentric|polka|circles|spiral|mandala|kaleid", n):
            op, s = best_op(name, purpose)
            return mk("glsl", op if s >= 1 else "grid_overlay", "family")
        if re.search("flare|ray|sun|beam|light|laser|lightning|star", n):
            op, _ = best_op(name, purpose, {"accent", "overlay"})
            return mk("glsl", op, "family")
        if re.search("noise|fractal|cloud|texture|caustic|smoke|fog|aurora|plasma|cell|membrane|marble|wood|rock|granite|grunge|silk|weave|reptil|steel|brick|night sky|luna", n):
            op, s = best_op(name, purpose)
            return mk("glsl", op if s >= 1 else "fog_drift", "family")
        return mk("graphic", norm(name), "family", rule="Shape/sprite element built in the HyperFrames motion kit (vm graphic).")
    if cat == "3D & perspective":
        m = [("shadow", ("text", "pop_scale")), ("bevel", ("glsl", "emboss")), ("sphere", ("glsl", "sphere_wrap")), ("cylinder", ("glsl", "sphere_wrap")),
             ("depth of field|depth matte|fog 3d", ("glsl", "lens_bokeh")), ("spotlight", ("glsl", "spotlight")), ("3d glasses", ("glsl", "rgb_drift")),
             ("extruded text|type on|title studio", ("text", "cascade_3d")), ("basic 3d|deformer|environment", ("glsl", "perspective_tilt")),
             ("shatter", ("gl-transition", "Shatter"))]
        hit = next((v for pat, v in m if re.search(pat, n)), None)
        if hit:
            return mk(hit[0], hit[1], "family")
        return mk("tool", "vm world / raea (3D outside AE)", "family", rule="Host 3D (Cinema 4D, camera tracker, IDs) replaced by the voxel/3D lane.")
    if cat == "Particles & simulation":
        m = [("snow", "snowfall"), ("rain|drizzle", "rainfall"), ("bubble|orb|ball", "bokeh_lights"), ("spark|cinder|fire|muzzle|star burst|dust", "embers"),
             ("caustic|wave world|foam|mercury", "caustics"), ("shatter|card|polly|scatter|pin art|wild cards", "tile_scramble")]
        op = next((v for pat, v in m if re.search(pat, n)), "embers")
        return mk("glsl", op, "family")
    if cat == "Time & motion":
        m = [("posterize time|jitter|looper|sequencer|random edits|nearest", "posterize_time"), ("echo|trail|wide ?time|temporal blur|time average|motion blur", "echo_feedback"),
             ("time displace|time slice|time warp rgb|timewarprgb|timedisplace|time difference|motion detect|scrub", "time_rgb"),
             ("feedback", "trails_zoom"), ("strobe|flicker", "strobe")]
        op = next((v for pat, v in m if re.search(pat, n)), None)
        if op:
            return mk("glsl", op, "family")
        tm = [("freeze|get ?frame", "freeze"), ("reverse", "reverse"), ("retime|velocity|remap|timewarp|retimer", "speed_ramp")]
        top = next((v for pat, v in tm if re.search(pat, n)), None)
        if top:
            return mk("time", top, "close")
        return mk("tool", "vm media track / vm media blur", "family")
    if cat == "360 & immersive":
        if re.search("projection|converter|sphere to plane|plane to sphere|reorient|rotate sphere", n):
            return mk("ffmpeg", "v360", "close")
        if "tiny planet" in n:
            return mk("glsl", "polar_warp", "close")
    op, s = best_op(name, purpose)
    fid = "close" if s >= 3 else "family"
    return mk("glsl", op, fid)


def build():
    import vm_atlas
    rows = {}
    for r in list(vm_atlas.catalogue()["entries"]) + list(vm_atlas.catalogue()["user_terms"]):
        c = compile_entry(r)
        c["how"] = HOW[c["engine"]].format(t=c["target"], id=r["id"])
        c["name"] = r.get("name") or r.get("user_term")
        rows[r["id"]] = c
    OUT.write_text(json.dumps(rows, ensure_ascii=False, indent=0), encoding="utf-8")
    return coverage(rows)


@lru_cache(maxsize=1)
def compiled():
    if not OUT.exists():
        build()
    return json.loads(OUT.read_text(encoding="utf-8"))


def coverage(rows=None):
    rows = rows or compiled()
    return {"entries": len(rows), "by_engine": dict(Counter(r["engine"] for r in rows.values()).most_common()),
            "by_fidelity": dict(Counter(r["fidelity"] for r in rows.values()).most_common()),
            "renders_locally": sum(r["engine"] not in ("edit", "control", "graphic", "tool") for r in rows.values())}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("build"); sp.add_parser("coverage"); sp.add_parser("show").add_argument("id")
    a = ap.parse_args(argv)
    if a.cmd == "build":
        print(json.dumps(build(), indent=1))
    elif a.cmd == "coverage":
        print(json.dumps(coverage(), indent=1))
    else:
        print(json.dumps(compiled()[a.id.upper()], indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
