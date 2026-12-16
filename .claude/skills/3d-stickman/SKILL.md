---
name: 3d-stickman
description: Build a complete 3D-stickman story film (vertical 1080x1920, 30 fps) from a script or voiceover, in the exact look, physics, sound and quality of "Khaali Dabba" (elc01). Use whenever the user says "3D stickman", "stickman", "3D universe", "one universe", "like Khaali Dabba", or asks for a story reel with 3D characters. Ships the full working engine, the finished film as a worked example, the synthesised score and sound effects, the render and QA tools, and every rule the user gave.
---

# 3D stickman films

## THINK HARDEST. EVERY TIME.
This applies to every model that runs this skill, on every film and every shot. Use your maximum reasoning effort.
- Before each shot, stop and ask: **"What is the hardest, most creative, most physical, most realistic thing I can make happen for exactly this line?"** Think of three answers, throw away the first (it is the cliché), build the strongest one.
- Then ask: "Would this stop a thumb?" and "Is this better than the same beat in the example film?" If not, think again.
- Never accept a fade, a slide, a hold, a floating infographic or a character who only stands there. Something hard happens every 2-3 seconds.
- Code heavily: 200-300+ lines per scene's worth of action, 500-700 for the hook, a drop or a turning point.
- The example film is the **floor**, not the target. Never copy its story or shots into a new film; reuse the engine and beat it.
- Look at your own frames and criticise them before the user has to. Finished means checked, not rendered.

## Read first
1. `references/user-taste.md`: every correction the user has made. Breaking one of these means a redo.
2. `references/story-rules.md`: how scripts are written. 3. `references/build-guide.md`: the engine and all commands.
4. `../reel-motion/references/motion-bible.md`: sections 0 and 6.1.

## The job, in order
1. **Voice and script.** The user supplies both, or a script to be voiced. Use the user's own file if there is one. Time every word with `tools/words.py`, then check names and numbers.
2. **Shot list.** Cut on the verb, 1.2-1.8 s a shot, one 4-6 s breath at the emotional beat. Per shot write: the line, what physically happens, who holds what with which hand, camera, light, sound. For every shot check **story truth**: nothing appears before it exists in the story, and the picture shows the action the line says.
3. **Assets.** Draw product packshots, app pictures and props with the `gpt-image` MCP server (`generate_image`, then `image_status`). Start several at once. No real brand logos.
4. **World and cast.** Start from `engine/`: copy it into the project, keep `ng-*.js`, write new `act*.js`, add people in `ng-roster.js`, places in `ng-town.js`, app screens in `ng-ui.js`, props in `ng-props*.js`.
5. **One hero shot first.** Finish 3 seconds completely. If the still is not beautiful at full size, fix the engine first. Show the user.
6. **All shots**, layer by layer: body and weight -> hands and props -> face -> cloth and hair -> dust, light -> camera -> lens.
7. **Hands.** Every held thing uses a real grip (`ST.grab`, `ST.own`, `ST.palm`, `ST.poke`). Run the audit; fix what it lists.
8. **Sound.** Crisp, contextual score, each section scored to its action, plus foley on every action. See the rules.
9. **Render, master, check** (below). 10. **Deliver** the full-quality file and a light copy, then offer caption, 5 hashtags and thumbnail.

## Done means all of these are true
- [ ] Stills of every shot looked at, at least 20-40 frames, plus one moving test of the hardest action
- [ ] Audit clean: no finger through paper, phone, box or body; no broken wrist
- [ ] Captions never cover a headline or a face; all text fits its box
- [ ] Every character different and the same in every shot; a face never frozen over 1 s
- [ ] Phones are real 3D phones with real, acting screens edge to edge, each one different
- [ ] -14 LUFS, true peak at or below -2 dB, voice always clear, key actions audible (the `KEY` list in `mix3.py`)
- [ ] No black or frozen frames; length matches the voice
- [ ] Said honestly what was not checked

If GPU, voice, Chrome or Codex login is missing, say so and do what can be done. Never fake a result or lower the bar quietly.
