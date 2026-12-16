# Build guide

## Setup
Needs Node 22+, ffmpeg, Python 3 with `numpy scipy pillow` (and `faster-whisper` for word timing), and Chrome headless shell.
```bash
cp -r .claude/skills/3d-stickman/engine projects/myfilm && cd projects/myfilm && (cd tools && npm install)
npx @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/puppeteer   # or set CHROME_PATH
node tools/shoot.mjs still film.html snaps/a "2.0,31.9" 0.4                              # proves the engine works
```
A real GPU renders about 7-10 frames a second. A cloud machine without a GPU uses software rendering (`GL_ANGLE=swiftshader`): expect it to be very slow, so write and check with small stills there and do the full render on a PC with a GPU.

## Files (`engine/`)
| File | What it holds |
|---|---|
| `assets/js/ng-core.js` | renderer, materials, outline, depth of field, motion blur, grade, captions, springs, `NG.keys` camera |
| `ng-cast.js`, `ng-roster.js` | body rig, face rig, hair, cloth; one entry per person |
| `ng-body.js` | physical layer: inertia, steps, grips, collision audit |
| `ng-town.js` | street, shops, showroom, upper floor, city at day and night |
| `ng-ui.js`, `ng-props.js`, `ng-props2.js` | app screens as live canvases; phones, boxes, notes, jars, gavel, dust, confetti, 3D words |
| `ng-film.js` | `FILM.shot(a,b,{tod,sh,cam,act,post,capY,keep})`, `ST` acting helpers, `FILM.keys` |
| `ng-words.js` | word timings; `act1.js`-`act4.js`: the example film, shot by shot. Read these before writing your own |
| `assets/score/` | `synth.py` instruments, `fxgen.py`, `score3.py` music, `sfx2.py` foley cue sheet, `mix3.py` desk |

## A shot
`cam(t)` returns keys of position, look-at, fov, roll; `act(t)` poses everybody and everything; `post(t)` sets focus and exposure. **Every draw is a pure function of t**: no state, no unseeded random, no loops that can fail to end.
Acting: `ST.stand/sit/who/go/ride`, `p.act(t,[[time,'shock'],...])`, `p.gait`, `p.hand`, `p.cloth`, `ST.lamp(i,pos,power,colour,dist)`.
Grips: `ST.own(person,prop,pos,rot,scale)` puts the prop in body space; `ST.grab(person,'L'|'R',prop,'pinch'|'cup'|'side'|'top',{...})` wraps the real fingers round its surface; `ST.palm` rests a hand on a surface; `ST.poke` lands a fingertip on a button; `ST.paddle` is a sign on a stick; `ST.ghost(dim)` gives a shape to hold for notes or bundles. Keep paper flat where it is held. Give wrists a believable direction (`f`).
`s.phys = 0` turns inertia off for a shot.

## Commands (from the project folder)
```bash
python tools/words.py vo/voice.mp3 script.txt                        # word timings
node tools/shoot.mjs still film.html snaps/x "12.1,12.6,13.0" 0.4    # stills (use a new folder each time)
python tools/sheet.py snaps/x 6 360 snaps/x.png                      # contact sheet to look at
node tools/shoot.mjs audit film.html x "0,168,0.14"                  # hands through props, broken wrists
node tools/shoot.mjs video film.html out/test.mp4 26.9 31.1 30       # moving test
cd assets/score && python score3.py && python sfx2.py && python mix3.py && cd ../..   # needs vo/voice.mp3
bash tools/render.sh 168.2667            # all parts; add "3" to redo only part 3
bash tools/master.sh final.mp4 3         # join, limit, encode, measure
```
For a new film change `DUR` and the section tables in `score3.py`, `sfx2.py`, `mix3.py`, and write new music sections: the tables are timed to the example voice.
The voice recording and finished films are not in this repository. Without `vo/voice.mp3` the picture works but the mix does not.

## Traps
A `while` loop that can stop adding items hangs the page. Strong chromatic aberration ruins the picture. Aerial cameras must stay out of buildings. Faces in shade need a small warm fill lamp in front. Check a time inside the shot, not exactly on its cut.
