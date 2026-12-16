# 10 · Atlas teacher: grow the editor from what the person shows it

**Read:** `references/atlas-engine.md`, `references/editing-atlas.md`, `references/house-rules.md`.

**Do, when the person gives a tutorial, a link, a reference clip or a name of an effect:**
1. Find it: `vm atlas search "<their words>"` (2,925 entries + their 34 terms). If it exists, `vm atlas show ID` gives the
   local build; render a proof with `vm atlas make ID CLIP -o proof.mp4` and show one frame.
2. If it is a video: `vm dissect <video>` takes the cuts, effects, type and timing apart. Map each effect to an atlas ID.
3. If it is text (article, tutorial, transcript): `vm atlas study <url|file>` stores it; then translate the technique.
4. If nothing local matches the look: write it as a shader and forge it: `vm atlas invent forge new.glsl --input CLIP`
   (header: @name @family @slot @env @dur @job @param). Look at the forge sheet once. Fix and re-forge until the gates pass.
   For a combination of existing looks, a stack is enough: `vm atlas invent breed --n 12 --input CLIP --sheet s.jpg`.
5. If it is a rule about when to use something (taste): `vm atlas teach lesson.json` (keywords, roles, layers, atlas IDs).
6. Publish: `vm library build --only presets` (Studio's preset browser), `bash scripts/install_skills.sh`.

**Hand over:** the new effect IDs (`inv_*`) or lesson names, one proof frame each, and the fidelity you can honestly claim.

**Check:** the effect renders on real footage at 1080x1920 without black frames; flash-type effects stay >= 1 s apart;
nothing copied from a paid plug-in's binaries or presets (rebuild the look, do not redistribute it).

**After every delivered film:** ask for the verdict, then `vm atlas rate FILM <1-5> "<their words>"` so the director's
taste moves; a repeated note becomes a lesson and a house-rule row.
