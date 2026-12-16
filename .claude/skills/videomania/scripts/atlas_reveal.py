"""Original transitions built from the outgoing frame's light, a spatial field and an animated edge."""
import math

import cv2
import numpy as np


def recipe(motif, rng):
    # The outgoing image itself determines the reveal order. Geometry can follow movement,
    # enclose a subject, or follow image detail. Each run is replayable from its saved parameters.
    return {"axis": rng.choice(["radial", "diagonal"]) if motif in ("reveal", "intimate", "memory") else "diagonal",
            "angle": round(rng.uniform(-0.6, 0.6) + (math.pi if rng.random() < 0.5 else 0), 4),
            "focus": [round(rng.uniform(0.32, 0.68), 3), round(rng.uniform(0.32, 0.68), 3)],
            "luma_weight": round(rng.uniform(0.25, 0.5) if motif in ("memory", "reveal") else rng.uniform(0.1, 0.3), 3),
            "ripple": round(rng.uniform(0.01, 0.06) if motif in ("momentum", "digital") else rng.uniform(0, 0.015), 4),
            "edge": round(rng.uniform(0.04, 0.14), 3), "glow": round(rng.uniform(0.025, 0.09), 3)}


def render(img, amount, u, i, rng, ctx):
    if "shader" in ctx:
        # Frame data travels top-down in OpenCV and bottom-up in the GL framebuffer.
        from vm_atlas_gl import FrameRenderer, gpu
        if "renderer" not in ctx:
            h, w = img.shape[:2]
            manager = gpu()
            device = manager.__enter__()
            try:
                ctx["renderer"] = FrameRenderer(device, ctx["shader"], (w, h), ctx.get("shader_params", {}), ctx.get("mask"))
            except BaseException:
                manager.__exit__(None, None, None)
                raise
            ctx["gpu_manager"] = manager
            ctx["outgoing"] = (ctx["buf"][-1] if ctx["buf"] else img)[::-1].tobytes()
        data = ctx["renderer"].frame(ctx["outgoing"], img[::-1].tobytes(), u)
        return np.frombuffer(data, np.uint8).reshape(img.shape)[::-1]
    if "axis" not in ctx:  # standalone preset gallery and legacy cue documents
        import random
        ctx.update(recipe("reveal", random.Random(ctx.get("seed", 1))))
    if "plate" not in ctx:
        ctx["plate"] = (ctx["buf"][-1] if ctx["buf"] else img).copy()
        h, w = img.shape[:2]
        xs = np.linspace(0, 1, w, dtype=np.float32)[None, :]
        ys = np.linspace(0, 1, h, dtype=np.float32)[:, None]
        cx, cy = ctx["focus"]
        if ctx["axis"] == "radial":
            axis = np.hypot((xs-cx)*w/h, ys-cy)
        else:
            axis = math.cos(ctx["angle"])*xs + math.sin(ctx["angle"])*ys
        light = cv2.cvtColor(ctx["plate"], cv2.COLOR_RGB2GRAY).astype(np.float32)/255
        weight = ctx["luma_weight"]
        field = (1-weight)*axis + weight*light + ctx["ripple"]*np.sin(ys*29 + light*4)
        ctx["field"] = cv2.normalize(field, None, 0, 1, cv2.NORM_MINMAX)
    edge = max(0.005, ctx["edge"])
    t = u*u*(3-2*u)
    mask = np.clip(((1+2*edge)*t - ctx["field"])/edge, 0, 1)[..., None]
    mix = ctx["plate"]*(1-mask) + img*mask
    return np.clip(mix + ctx["glow"]*255*4*mask*(1-mask), 0, 255).astype(np.uint8)
