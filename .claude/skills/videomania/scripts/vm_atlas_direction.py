"""Apply a creative decision to a planned beat. The worker resumes from the picture build."""
import json

import vm_atlas as atlas
import vm_atlas_adapters as adapters
import vm_atlas_director as director
import vm_env
import vm_run


def direct(film, number, patch):
    p = vm_run.proj(film, create=False)
    if not (p / director.PLAN).is_file():
        raise ValueError("Run through the plan stage before directing a beat")
    allowed = {"why", "atlas_ids", "layers", "amount", "camera", "composition", "insert", "shader"}
    if not isinstance(patch, dict) or not patch or set(patch)-allowed:
        raise ValueError("Use one or more of " + ", ".join(sorted(allowed)))
    with vm_run.run_lock(p):
        state = vm_run.state(p)
        if state.get("line", {}).get("plan", {}).get("status") != "done":
            raise ValueError("The plan stage is incomplete")
        plan = vm_env.read_json(p / director.PLAN)
        if not 1 <= number <= len(plan["beats"]):
            raise ValueError("Beat is outside the planned timeline")
        beat = plan["beats"][number-1]
        for field in ("why", "composition"):
            if field in patch and not isinstance(patch[field], str):
                raise ValueError(field + " must be text")
        if "atlas_ids" in patch:
            if not isinstance(patch["atlas_ids"], list):
                raise ValueError("atlas_ids must be a list")
            for key in patch["atlas_ids"]:
                atlas.record(key)
        if "layers" in patch:
            layers = patch["layers"]
            if not isinstance(layers,list) or not 1 <= len(layers) <= 3 or any(x not in director.PRESETS for x in layers):
                raise ValueError("Use one to three registered local layers")
            if number == 1 and director.PRESETS[layers[0]]["family"] != "hook" and layers[0] not in ("zoom_punch","digital_glitch","shake"):
                raise ValueError("The first layer of the opening beat needs a hook")
        if "amount" in patch and (type(patch["amount"]) not in (float,int) or not 0 < patch["amount"] <= 1):
            raise ValueError("Use a layer amount above zero and at most one")
        if "camera" in patch and patch["camera"] not in ("push","slide","pull"):
            raise ValueError("Camera must be push, slide or pull")
        if patch.get("insert") is not None and "insert" in patch:
            insert = patch["insert"]
            if not isinstance(insert,dict) or "id" not in insert:
                raise ValueError("An insert needs its atlas ID")
            route = adapters.route(atlas.record(insert["id"]))
            if route["adapter"] not in ("recipe","video-filter"):
                raise ValueError("This entry needs its host or composition route: " + json.dumps(route))
        if "shader" in patch:
            shader = patch["shader"]
            if number == 1 or shader not in adapters.shaders() or shader in ("LumaWipe","DisplacementMap"):
                raise ValueError("Use a non-opening beat and a two-texture shader")
            beat["reveal"] = {"shader": shader}
        if "layers" in patch and "shader" not in patch:
            beat.pop("reveal", None)
        beat.update({k:v for k,v in patch.items() if k != "shader"})
        beat["directed"] = True
        scenes_path = p / "storyboard/scenes.json"
        scenes = vm_env.read_json(scenes_path) if scenes_path.is_file() else None
        if scenes and ("camera" in patch or "composition" in patch):
            frame = round(beat["at"]*scenes["fps"])
            scene = next((s for s in scenes["scenes"] if s["first"] <= frame < s["end"]), None)
            if scene:
                if "camera" in patch:
                    scene["camera"] = patch["camera"]
                if "composition" in patch:
                    scene["prompt"] += " " + patch["composition"]
        # Invalidate downstream checkpoints first so an interrupted edit cannot publish a stale render.
        for name in ("build","fx","sound","qa","deliver"):
            state["line"].pop(name,None)
        vm_run.save(p,state)
        from vm_library import publish_json
        publish_json(p / director.PLAN,plan,indent=2)
        if scenes:
            publish_json(scenes_path,scenes,indent=2)
        return {"film":film,"beat":number,"decision":beat,"resume":"vm run " + film}
