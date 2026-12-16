// OpsGen motion kit — the technique catalogue: every professional motion-design technique mapped to how the
// editor builds it. status: 'engine' = a kit function does it; 'recipe' = a few lines of GSAP/CSS/SVG (the how
// says exactly which); 'approx' = no true engine yet, the how gives the convincing approximation.
// Search with `opsgen motion list <words>`.
const E = 'engine', R = 'recipe', A = 'approx';
const T = (cat, rows) => rows.map(([name, how, status = E]) => ({ cat, name, how, status }));

export const CATALOGUE = [
  ...T('motion graphics', [
    ['Kinetic Typography', 'MK.type3D / MK.karaoke / MK.textWave on word timings (vo words.json); one bold word per beat'],
    ['Morphing Animation', 'MK.morph(tl, path, [dA, dB, …], times) — arc-length resampled, start-aligned'],
    ['Liquid Motion Graphics', 'transitions goo (metaballs), MK.ripple kind warp/turb, mk-three blob'],
    ['Elastic Animation', "ease 'elastic.out(1,0.3)' or MK.springEase(0.25, 3)"],
    ['Squash and Stretch', 'MK.squash(tl, el, t) on impact; MK.stretch for letters; origin at the contact point'],
    ['Procedural Animation', 'MK.drive + MK.noise / MK.wiggle; fields.mjs patterns'],
    ['Generative Motion Graphics', 'fields.mjs canvas patterns, MK.fractalTree, MK.forceParticles, mk-three shaderBg'],
    ['Parametric Animation', 'drive a param object (p.k) with tweens; onUpdate re-poses everything from it (MK.drive)'],
    ['Reactive Animation', 'MK.react(tl, el, env, …) with audio-env.mjs rms/bands'],
    ['Staggered Animation', "GSAP stagger {each, from:'center'|index|[r,c], grid}"],
    ['Cascade Animation', 'stagger with grid + from a point; MK.heatmap / transitions tiles'],
    ['Follow-Through Animation', 'child part tweens end later with MK.springEase / pendulumEase (tags, hair, antennas)'],
    ['Overlapping Action', 'parent moves first, children offset 40–120 ms with softer eases'],
    ['Smear Animation', 'MK.smear(tl, el, t, dur, from, to) — stretch along velocity; or MK.followPath trail'],
    ['Overshoot Animation', "ease 'back.out(1.6–2.4)'"],
    ['Spring Animation', 'MK.springEase(zeta, freq) as any tween ease'],
    ['Loop Animation', 'MK.loop(tl, t, period, cycles, fn) — finite, seek-safe (never repeat:-1)'],
    ['Boomerang Animation', 'MK.boomerang(tl, t, period, cycles, fn)'],
    ['Exponential Motion', "ease 'expo.in/out', MK.inertiaEase(k)"],
    ['Organic Motion', 'MK.wiggle low freq + MK.noise offsets per element, never identical timings'],
  ]),
  ...T('transitions', [
    ['Punch Zoom', 'camera wrapper scale 1→1.15 in 0.12 s + shake (MK.shake)', R], ['Crash Zoom', 'transitions zoomword, or wrapper scale ×6 + blur in 0.25 s', E],
    ['Cross Zoom', 'outgoing scales up + blur while incoming scales from 0.6 + blur, crossfade 0.3 s', R], ['Infinite Zoom', 'nested frames each at 1/k scale; camera scale k^p (MK.drive)', R],
    ['Tunnel Zoom', 'fields dots pattern / MK.camera dolly through layered rings', E], ['Dolly Zoom', 'cam.dollyZoom(tl, t, dur, {z0, z1, subjectZ})', E],
    ['Spin Transition', 'wrapper rotation 0→180 + scale 0.6 + blur, new scene spins in', R], ['Barrel Roll', 'cam.rollTo(…360) with motion blur', E],
    ['Spinback', 'rotation overshoot back.out after a fast spin', R], ['3D Flip', 'two faces, backface-visibility hidden, rotationY 0→180 with transformPerspective', R],
    ['Cube Rotation', 'two faces at translateZ(±w/2) on a preserve-3d box, box rotationY 0→-90', R],
    ['Whip Pan', 'wrapper x ±1600 in 0.2 s + data-motion-blur, incoming from the opposite side', R], ['Whip Tilt', 'same on y', R],
    ['Camera Push', 'cam.dolly', E], ['Camera Pull', 'cam.dolly negative', E], ['Match Move', 'carry one object across the cut (carrier dot / shared element)', E],
    ['Shape Morph', 'MK.morph between scene shapes', E], ['Object Morph', 'MK.morph silhouette, crossfade fills', E], ['Face Morph', 'not built (needs landmarks); crossfade + MK.puppet warp', A],
    ['Morph Cut', 'MK.glyphMorph / blur crossfade between near-identical frames', A],
    ['Mask Reveal', 'clip-path inset/circle tween, MK.maskReveal', E], ['Object Wipe', 'a foreground object crosses the frame and the next scene is revealed behind it (clip-path tied to its x)', R],
    ['Occlusion Transition', 'something passes in front (a card/hand) and the cut happens while it covers', R], ['Luma Wipe', 'MK.lumaMask with an animated gradient mask', E], ['Alpha Reveal', 'mask-image linear-gradient tween', R],
    ['Liquid Warp', 'MK.ripple kind warp during the cut', E], ['Fluid Morph', 'transitions goo', E], ['Ink Spread', 'transitions goo / iris from a point', E], ['Ripple Displacement', 'MK.ripple kind ripple', E],
    ['RGB Split', 'MK.rgbSplit', E], ['Datamoshing', 'MK.datamosh (block motion vectors)', E], ['Digital Distortion', 'MK.sliceGlitch + MK.rgbSplit', E], ['Pixel Sorting', 'MK.pixelSort', E], ['VHS Glitch', 'MK.vhs', E],
    ['Light Leak', 'MK.lightLeak', E], ['Lens Flare', 'MK.lensFlare', E], ['Film Burn', 'MK.filmBurn', E], ['Flash', 'MK.flash', E], ['Light Sweep', 'MK.sweep', E],
    ['Turbulent Displacement', 'MK.ripple kind turb', E], ['Wave Warp', 'MK.ripple kind warp', E], ['Lens Distortion', 'scale + feDisplacementMap radial map', A], ['Chromatic Aberration', 'MK.rgbSplit', E],
    ['Iris Wipe', 'transitions iris', E], ['Radial Wipe', 'transitions radial', E], ['Diamond Wipe', "clip-path polygon diamond scale 0→1", R], ['Hexagonal Wipe', 'transitions tiles with hex clip-path cells', R], ['Split-Screen', 'two halves slide in (s16 pattern) / transitions slice', E],
    ['Dust Disintegration', 'MK.forceParticles from the object outline + fade the object', E], ['Particle Dissolve', 'MK.assemble with out', E], ['Shatter', 'transitions shatter', E], ['Pixel Disintegration', 'transitions tiles with tiny tiles + random stagger', E],
    ['Paper Tear', 'two clip-paths along a jagged polyline, halves fall (like the s2 seal crack)', R], ['Page Curl', 'transitions fold (book) / rotationY with gradient shadow', E], ['Glass Shatter', 'transitions shatter', E], ['Folding Transition', 'transitions fold', E],
    ['Directional Blur', 'filter blur + motion blur during a fast x move', R], ['Radial Blur', 'scale + blur on the camera wrapper', A], ['Gaussian Blur', 'filter blur crossfade', R], ['Zoom Blur', 'scale ×1.5 + blur 20 in 0.2 s', R],
    ['Graphic Match Cut', 'end on a shape, start the next scene on the same shape (9:00 → lock screen)', R], ['Motion Match Cut', 'keep the motion vector across the cut (exit right → enter from left at the same speed)', R],
    ['Invisible Cut', 'cut while a full-frame element covers (transitions any type)', E], ['Masked Cut', 'cut inside an object’s silhouette (clip-path)', R],
    ['3D Perspective Shift', 'MK.camera orbit / pan', E], ['Depth Transition', 'cam.dolly through the layer stack into the next', E], ['Parallax Transition', 'MK.parallax with the outgoing layers at different depths', E],
  ]),
  ...T('typography', [
    ['Per-Character Animation', 'MK.splitChars + stagger; MK.type3D'], ['Per-Word Animation', 'captions generator (make_caps.mjs) / MK.karaoke'],
    ['Glyph Morphing', 'MK.glyphMorph (approximation)', A], ['Variable Font Animation', 'MK.varAxis (needs a variable font file)'], ['Text Scramble', 'MK.scramble'], ['Text Decoding', 'MK.scramble with chars "01"'],
    ['Typewriter Animation', 'MK.typeOn / MK.terminal'], ['Text Mask Reveal', 'MK.maskReveal'], ['Text Extrusion', 'MK.extrude (CSS) or mk-three text3D (real 3D)'],
    ['Text on Path', 'MK.textOnPath'], ['Text Tracking Animation', 'per-char x offsets or scaleX (letterSpacing snaps to pixels)', R], ['Text Displacement', 'MK.textWave / MK.ripple on text'],
    ['Text Fragmentation', 'MK.fragment'], ['Text Replication', 'MK.replicate'], ['Stroke Reveal', 'MK.strokeReveal'], ['Handwriting Animation', 'MK.handwrite along a path'],
    ['Rolling Typography', 'MK.carousel'], ['Text Carousel', 'MK.carousel'], ['Perspective Typography', 'MK.camera layers with text at depth'], ['Text Stretch', 'MK.stretch'],
    ['Karaoke Animation', 'MK.karaoke'], ['Text Particle Assembly', 'MK.assemble'], ['3D Typography', 'MK.type3D + extrude, or mk-three text3D'],
  ]),
  ...T('illustration', [
    ['Vector Animation', 'inline SVG + GSAP attr tweens'], ['SVG Animation', 'GSAP attr / MK.trimPath / MK.morph'], ['Doodle Animation', 'MK.doodle'], ['Whiteboard Animation', 'MK.handwrite + a hand image following the tip (MK.followPath)'],
    ['Line Art Animation', 'MK.trimPath on every stroke, staggered'], ['Trim Path Animation', 'MK.trimPath'], ['Shape Path Morphing', 'MK.morph'], ['Flat Illustration Animation', 'SVG parts as groups, FK rotations at pivots', R],
    ['Isometric Animation', 'MK.isoStage + blocks'], ['Isometric Exploded View', 'MK.isoStage + MK.explode on z'], ['Cutout Animation', 'nested divs per part (FK) + MK.ikArm', R], ['Paper Craft Animation', 'pop-up hinges (rotationX from -90) + drop shadows (s15 shop)', R],
    ['Collage Animation', 'generated cutouts (rig/cut_sheet.py) + MK.stopMotion', R], ['Frame-by-Frame Animation', 'OpsGen Rig image frames [{t, src}] / steps() ease', R], ['Cel Animation', 'sprite frames + steps(12fps)', R], ['Stop-Motion Simulation', 'MK.stopMotion'],
    ['Rotoscoping Animation', 'local cutouts (RVM/rembg) per frame → trace with SVG', A], ['Looping Illustration', 'MK.loop'], ['Brush Stroke Animation', 'MK.brush'], ['Animated Iconography', 'icons as SVG parts: MK.trimPath + squash + overshoot', R],
    ['Path Following Animation', 'MK.followPath'], ['Mesh Deformation', 'MK.puppet'], ['Repeater Animation', 'MK.repeater'], ['Metaball Animation', 'transitions goo filter on any circles'], ['Stroke-to-Fill Animation', 'MK.strokeReveal'],
  ]),
  ...T('camera', [
    ['Dolly In / Dolly Out', 'cam.dolly'], ['Dolly Zoom', 'cam.dollyZoom'], ['Truck Left / Right', 'cam.truck'], ['Pedestal Up / Down', 'cam.pedestal'], ['Orbital Camera', 'cam.orbit / mk-three splineCamera'], ['Arc Shot', 'cam.arc'],
    ['Crane Shot', 'cam.crane'], ['Flythrough', 'mk-three splineCamera / cam.dolly through layers'], ['Camera Roll', 'cam.rollTo'], ['Rack Focus', 'cam.rackFocus / MK.rackFocus'], ['Depth-of-Field Animation', 'cam.rackFocus (DOM) / studio({dof}) (Three)'],
    ['Handheld Simulation', 'cam.handheld'], ['Camera Shake', 'cam.shake / MK.shake'], ['Camera Reprojection', 'image on a plane in mk-three, camera moves (2.5D projection)', A], ['Multi-Plane Camera', 'MK.camera layers at z'], ['2.5D Parallax', 'MK.parallax / camera layers'],
    ['Perspective Shift', 'cam.panTilt'], ['Camera Tracking', 'opsgen rig track (LK optical flow) → follow a feature; full 3D solve not built', A], ['Bullet Time', 'freeze the subject + cam.orbit around it', R],
  ]),
  ...T('character', [
    ['Skeletal Animation', 'nested divs/SVG groups as bones, rotations at joints (FK)', R], ['Inverse Kinematics (IK)', 'MK.ik2 / MK.ikArm'], ['Forward Kinematics (FK)', 'nested parents rotated in order'], ['Puppet Animation', 'MK.puppet'],
    ['Null-Based Rigging', 'OpsGen Rig null + parent, or wrapper divs as nulls'], ['Facial Rigging', 'pose sprites per expression (mascot poses)', A], ['Lip Synchronization', 'not faked (user rule) until a real talking rig exists', A],
    ['Blend Shape Animation', 'MK.morph between SVG shapes', E], ['Motion Capture (MoCap)', 'opsgen rig track points → drive layers', A], ['Pose-to-Pose Animation', 'mascot pose swap with anticipation → overshoot → settle'], ['Procedural Walk Cycle', 'MK.walk'],
    ['Skinning', 'MK.puppet mesh follows pins', A], ['Weight Painting', 'MK.puppet stiffness (falloff exponent)', A], ['Ragdoll Physics', 'MK.verlet sticks between joints (a stick figure)', A], ['Muscle Deformation', 'squash/stretch on parts', A],
    ['Cloth Simulation', 'MK.verlet cloth'], ['Hair Simulation', 'MK.verlet ropes per strand', A], ['Retargeting', 'not built', A], ['Rotomation', 'opsgen rig track + parent the character to the track', A],
  ]),
  ...T('ui', [
    ['UI Microinteraction', 'MK.press'], ['UI Choreography', 'MK.EASE + staggers 40–80 ms, hero moves last'], ['Interface Morphing', 'MK.sharedElement'], ['Shared Element Transition', 'MK.sharedElement'], ['Dashboard Animation', 'MK.bars / lineChart / odometer'],
    ['Card Stacking Animation', 'MK.cardStack'], ['Bento Grid Animation', 'MK.bento'], ['Floating UI Animation', 'MK.floatUI'], ['3D Interface Projection', 'MK.camera layers / MK.cornerPin onto a tilted plane'], ['Cursor Choreography', 'MK.cursorPath'],
    ['Glassmorphism Animation', 'MK.glass + MK.sweep'], ['Neumorphic Animation', 'MK.neu'], ['HUD Animation', 'MK.hud'], ['Terminal Animation', 'MK.terminal'], ['Code Typing Animation', 'MK.codeType'],
    ['Node Graph Animation', 'MK.network'], ['Network Topology Animation', 'MK.network'], ['Pipeline Animation', 'MK.pipeline'], ['Data Flow Animation', 'MK.network packets / MK.followPath dots'], ['Server Infrastructure Animation', 'MK.isoStage blocks + MK.network packets', R],
    ['Device Mockup Animation', 'phone with a back plate (s14), screens as layers'], ['Skeleton Loading Animation', 'MK.skeleton'],
  ]),
  ...T('data', [
    ['Numeric Counter Animation', 'MK.odometer'], ['Odometer Animation', 'MK.odometer'], ['Bar Chart Race', 'MK.barRace'], ['Line Chart Reveal', 'MK.lineChart'], ['Radial Progress Animation', 'MK.radial'], ['Donut Chart Animation', 'MK.donut'],
    ['Sankey Animation', 'MK.sankey'], ['Animated Heatmap', 'MK.heatmap'], ['Geospatial Animation', 'fields map pattern + MK.mapRoute', A], ['Map Route Animation', 'MK.mapRoute'], ['Choropleth Animation', 'region SVG paths coloured by value with stagger', R],
    ['Network Graph Animation', 'MK.network'], ['Timeline Visualization', 'MK.timelineViz'], ['Particle Data Visualization', 'MK.forceParticles with count = the number'], ['Dynamic Infographic', 'bars + odometer + icons + MK.camera moves'],
  ]),
  ...T('particles & physics', [
    ['Particle Emitter Animation', 'MK.emitter'], ['Particle Swarm', 'MK.boids'], ['Particle Attraction', "MK.forceParticles fields {type:'attract'}"], ['Particle Repulsion', "fields {type:'repel'}"], ['Particle Assembly', 'MK.assemble'],
    ['Particle Disintegration', 'MK.forceParticles from an outline + curl'], ['Fluid Simulation', 'MK.forceParticles curl (advection) + goo filter', A], ['Smoke Simulation', 'MK.smoke'], ['Volumetric Simulation', 'MK.smoke layers + MK.godRays', A],
    ['Soft Body Dynamics', 'MK.verlet blob'], ['Rigid Body Dynamics', 'MK.bodies + MK.playBodies'], ['Collision Dynamics', 'MK.bodies'], ['Gravity Simulation', 'MK.fall / MK.bodies / MK.emitter gravity'], ['Spring Dynamics', 'MK.springEase / MK.verlet sticks'],
    ['Force Field Animation', 'MK.forceParticles fields'], ['Flocking Simulation', 'MK.boids'], ['Trail Animation', 'MK.followPath trail / MK.echo'], ['Noise-Driven Animation', 'MK.noise / MK.wiggle / MK.curl'], ['Fractal Animation', 'MK.fractalTree'], ['Fluid Advection', "MK.forceParticles curl"],
  ]),
  ...T('vfx & compositing', [
    ['Alpha Compositing', 'transparent layers + CSS blend'], ['Chroma Keying', 'MK.chromaKey (canvas) / OpsGen RVM cutouts for people'], ['Luma Keying', 'MK.lumaMask'], ['Difference Keying', 'canvas |frame − clean plate| threshold', A],
    ['Rotoscoping', 'local cutout models (RVM / rembg) in OpsGen', E], ['Point Tracking', 'opsgen rig track'], ['Planar Tracking', 'track 4 corners → MK.cornerPinAnim', A], ['3D Camera Solving', 'not built', A], ['Object Tracking', 'opsgen rig track --box'],
    ['Screen Replacement', 'MK.cornerPinAnim with tracked corners'], ['Set Extension', 'generated plate + mask blend', A], ['Matte Painting', 'generated stills (Higgsfield / ChatGPT) as layered plates', A], ['Projection Mapping', 'mk-three: image texture on geometry', A],
    ['Corner Pinning', 'MK.cornerPin'], ['Displacement Mapping', 'MK.ripple (feDisplacementMap)'], ['Clean Plate Compositing', 'generated clean plate under cutouts', A], ['Object Removal', 'not built (needs inpainting)', A], ['Digital Relighting', 'gradient overlays with blend modes + light wrap', A],
    ['Light Wrapping', 'MK.lightWrap'], ['Volumetric Lighting', 'MK.godRays'], ['Depth Map Compositing', 'camera layers at z = depth; videomania world_build.py for photos', A], ['Normal Map Lighting', 'mk-three materials (MeshPhysicalMaterial normalMap)', A],
    ['Subpixel Motion Blur', 'data-motion-blur="on" (renderer sub-frame sampling)'], ['Optical Flow', 'rig/track.py (Lucas–Kanade)'],
  ]),
  ...T('3d', [
    ['3D Product Animation', 'mk-three turntable + studio lights'], ['Extrusion Animation', 'mk-three text3D / ExtrudeGeometry'], ['Cloner Animation', 'mk-three cloner'], ['MoGraph Effectors', 'mk-three cloner effect(t, i, x, z)'],
    ['Geometry Nodes Animation', 'mk-three cloner + per-instance procedural transforms', A], ['Vertex Animation', 'mk-three blob'], ['Mesh Morphing', 'Three morphAttributes (morph targets)', R], ['Material Animation', 'mk-three animateMaterial'],
    ['Shader Animation', 'mk-three shaderBg (custom ShaderMaterial)'], ['UV Animation', 'texture.offset tween in onFrame', R], ['Displacement Animation', 'mk-three blob'], ['Exploded View Animation', 'mk-three explode / MK.explode (DOM)'],
    ['Boolean Animation', 'clipping planes / CSG not built', A], ['Spline Animation', 'mk-three splineCamera / CatmullRomCurve3 for objects'], ['Instanced Animation', 'mk-three cloner (InstancedMesh)'], ['Ray-Traced Animation', 'not built (rasterised PBR + ACES instead)', A], ['Volumetric Rendering', 'not built; fog + godRays', A],
  ]),
  ...T('time', [
    ['Velocity Editing', 'MK.remap with MK.speedRamp'], ['Speed Ramping', 'MK.speedRamp([[0,1],[0.4,0.2],[0.7,3],[1,1]])'], ['Time Remapping', 'MK.remap(tl, child, t, dur, curve)'], ['Time Displacement', 'per-row/column time offset into a drive function', R],
    ['Frame Interpolation', 'motion blur + renderer sub-frames; true interpolation not built', A], ['Frame Blending', 'data-motion-blur', A], ['Freeze Frame Compositing', 'curve holds (speed 0) + graphics continue'], ['Echo Effect', 'MK.echo'], ['Temporal Smearing', 'MK.followPath trail / MK.echo'],
    ['Reverse Motion', 'MK.remap curve p ⇒ 1 − p (the rewind gag)'], ['Jump Cut', 'hard state change on a beat + flash/shake', R], ['Match Cut', 'carrier object across the cut'], ['J-Cut', 'next scene’s sound starts before its picture (SOUND block offsets)', R], ['L-Cut', 'previous scene’s sound continues under the new picture', R],
    ['Beat-Synchronized Montage', 'audio-env.mjs beats → cuts/field flips'], ['Multi-Exposure Effect', 'two layers mix-blend screen/multiply with offset timing', R], ['Hyperlapse', 'cam.dolly with stepped frames (steps ease) over a moving plate', A],
  ]),
  ...T('audio-reactive', [
    ['Audio Spectrum Animation', 'MK.spectrumBars (audio-env spectrum)'], ['Audio Waveform Animation', 'fields wave pattern / rms → bar heights'], ['FFT-Driven Animation', 'audio-env spectrum/bands → any property'], ['Amplitude-Driven Animation', 'MK.react with rms'],
    ['Beat Detection', 'audio-env beats'], ['Onset Detection', 'audio-env onsets'], ['Frequency Band Mapping', 'MK.bandsAt → bass=scale, mid=rotation, treble=sparkle'], ['Audio-Driven Particles', 'emitter birth rate / speed from rms'], ['Phoneme-Driven Animation', 'not built (no fake lip-sync rule)', A], ['Rhythmic Motion Choreography', 'snap tweens to beats; layout change every bar'],
  ]),
  ...T('timing & interpolation', [
    ['Cubic Bézier Interpolation', "CustomEase-like: MK.EASE (bezier solver) or ease strings"], ['Hermite / Catmull–Rom Splines', 'MK.lineChart smoothing; mk-three CatmullRomCurve3; RIG to/ti tangents'], ['Hold Keyframes', 'OpsGen Rig hold key / ease steps(1)'],
    ['Spatial Interpolation', 'MK.bezier paths (arc-length)'], ['Temporal Interpolation', 'eases per segment'], ['Back Easing', "'back.out(1.7)'"], ['Bounce Easing', "'bounce.out' / MK.fall"], ['Velocity Matching', 'outgoing speed = incoming speed across keys (expo.in → expo.out)', R],
    ['Inertial Decay', 'MK.inertiaEase'], ['Arc-Length Parameterization', 'MK.bezier().at(f)'],
  ]),
  ...T('styles', [
    ['Swiss Motion Design', 'grid, one sans family, big numerals, hard cuts animated by masks; red/black/white'], ['Brutalist Motion Design', 'raw blocks, mono type, hard steps eases, no rounded corners'],
    ['Minimalist Motion Design', 'one element, long eases (emphasized), lots of space — still rigs + physics'], ['Bauhaus Animation', 'primary shapes, MK.morph between circle/square/triangle'], ['Maximalist Motion Design', 'dense layers, fields + replicate + particles'],
    ['Retro-Futuristic Animation', 'chrome gradients, grids, mk-three shaderBg'], ['Cyberpunk Motion Graphics', 'neon on black, MK.hud, glitch, rgbSplit'], ['Y2K Motion Design', 'glossy blobs (mk-three blob), chrome type'],
    ['Editorial Motion Design', 'Vox-style posters, paper, mask reveals'], ['Corporate Motion Design', 'Material easing, bento, charts'], ['Mixed Media Animation', 'footage + cutouts + doodles'], ['Surrealist Motion Design', 'impossible camera moves, morphs'],
    ['Abstract Motion Design', 'fields + morph + particles'], ['Pixel Art Animation', 'image-rendering:pixelated, steps eases'], ['Claymation', 'MK.stopMotion + soft shadows + generated clay assets', A], ['Hand-Drawn Animation', 'MK.handwrite/doodle + stopMotion'],
    ['Monochromatic Animation', 'one hue fields, contrast by value'], ['Cinematic Motion Design', 'camera rig, DoF, grain, letterbox, slow eases'], ['Generative Art', 'fields + fractal + forceParticles'], ['Tech Explainer Animation', 'UI + data + network engines'],
  ]),
];

export function searchCatalogue(q = '') {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return CATALOGUE.filter((e) => words.every((w) => `${e.cat} ${e.name} ${e.how}`.toLowerCase().includes(w)));
}
export const COUNTS = () => CATALOGUE.reduce((a, e) => { a[e.status] = (a[e.status] || 0) + 1; return a; }, {});
