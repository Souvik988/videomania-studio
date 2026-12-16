# design.md — Starter Template

This is the one file that stops Claude Design from producing the same slides as
everyone else.

Fill it in once. Paste it at the start of any Claude Design session. Everything
Claude generates after that inherits your rules instead of its defaults.

**How to use it**
1. Replace every `→` line below with your own answer. Delete what does not apply.
2. Paste the whole finished file into Claude Design as your first message.
3. Say: *"Build a design system from this brief. Show me type scale, colour
   roles, and three layout patterns before you build any slide."*
4. Once the system looks right, say: *"Turn this into a reusable template."*

Keep the file short. A brief that fits on one screen gets followed. A brief that
runs three pages gets averaged.

---

## 1. What this is for

→ **Output type:** (slide deck / carousel / one-pager / social post / landing page)
→ **Where it gets seen:** (LinkedIn feed on a phone / projected in a room / PDF sent cold)
→ **Reader has how long:** (3 seconds scrolling / 20 minutes seated)
→ **One job of the artefact:** (get a reply / get a signup / make a decision land)

> Why this comes first: a deck read on a phone and a deck projected in a room
> need different type sizes and different amounts of text per slide. Say which.

---

## 2. Audience

→ **Who:** (role, seniority, industry)
→ **What they already know:** (assume nothing / assume they know the category / expert)
→ **What they distrust:** (hype, jargon, vendor pitches, unsourced numbers)
→ **Reading posture:** (skimming / evaluating / looking for a reason to say no)

---

## 3. Voice

→ **We sound like:** (three adjectives — e.g. direct, dry, specific)
→ **We never sound like:** (three adjectives — e.g. salesy, cute, breathless)
→ **Sentence length:** (short and clipped / medium / long and considered)
→ **Person:** (we / I / neutral third person)

**Banned words and phrases**
→ (list yours — e.g. unlock, leverage, game-changer, revolutionise, seamless,
   "in today's fast-paced world", "the future of")

**Copy rules**
→ Headline max length: (e.g. 7 words)
→ Body max length per slide: (e.g. 25 words)
→ Numbers: (always cite the source / no unsourced stats)
→ Claims: (say what happened, not what it means)

---

## 4. Colour

Give roles, not just hex codes. Claude uses roles correctly; it guesses with a
bare palette.

→ **Background:** `#______`
→ **Surface / card:** `#______`
→ **Border / divider:** `#______`
→ **Primary text:** `#______`
→ **Secondary text:** `#______`
→ **Accent (one only):** `#______`
→ **Accent is used for:** (exactly one thing — e.g. the single number that matters)

**Rules**
→ Accent appears at most once per slide.
→ No gradient unless: (state the one case, or write "never")
→ Contrast floor: body text ≥ 4.5:1 against its background. No exceptions.

*No palette yet? Pick your background and text first, then one accent. Two
neutrals and one accent beats five colours every time.*

---

## 5. Type

→ **Display / headline font:** ______  weight ____
→ **Body font:** ______  weight ____
→ **Mono (code, data):** ______
→ **Type scale:** (e.g. 64 / 40 / 24 / 16 — four sizes, no more)
→ **Line height:** headlines ____ , body ____
→ **Letter spacing:** headlines ____ (tight display type reads as designed)
→ **Alignment:** (left / centred — pick one and hold it)

**Rules**
→ Two font families maximum.
→ Never centre a paragraph over two lines.
→ Smallest type on screen: ____ (below this it is decoration, not information)

---

## 6. Layout

→ **Canvas:** (16:9 / 4:5 / 1:1 / 1080×1920)
→ **Margin:** ____ (a real number — this is the single biggest quality signal)
→ **Grid:** (12-col / 8-col / none)
→ **Spacing scale:** (e.g. 8 / 16 / 24 / 48 — everything snaps to these)
→ **Max elements per slide:** ____ (3 is usually right)
→ **Where the eye lands first:** (top-left headline / centred number / image)

**Rules**
→ One idea per slide. If it needs "and", split it.
→ Whitespace is not empty space. Do not fill it.
→ Every slide uses one of the named patterns in §7. No improvised layouts.

---

## 7. Layout patterns to build

Name the handful of slide types you actually use. Claude builds a real system
from named patterns and produces mush from "make some slides".

→ **Title:** (what's on it)
→ **Statement:** (one sentence, large, nothing else)
→ **Big number:** (the figure + one line of context + source)
→ **Two-column compare:** (before / after, us / them)
→ **List:** (max ____ items, no sub-bullets)
→ **Chart:** (one series, labelled directly, no legend)
→ **Closing / CTA:** (the single action)

---

## 8. Imagery and graphics

→ **Photography:** (yes / no — if yes: style, treatment, source)
→ **Illustration:** (yes / no — if yes: style)
→ **Icons:** (set name, stroke weight, or "none")
→ **Charts:** (bar / line only — no pie, no 3D, no dual axis)
→ **Screenshots:** (cropped to the relevant region, real border, never a device mockup)

**Banned**
→ Stock photos of people pointing at whiteboards.
→ Decorative blobs, swooshes, glow orbs.
→ Text over a busy photo without a solid backing shape.

---

## 9. Brand furniture

→ **Logo placement:** (which corner, or "title and closing slide only")
→ **Logo minimum size:** ____
→ **Slide numbers:** (yes / no — position)
→ **Footer:** (what it says, or "none")
→ **URL / handle shown on:** (closing slide only / every slide)

---

## 10. Export

→ **Formats needed:** (PowerPoint / PDF / web page / PNG set)
→ **Editable after export:** (yes — keep text as text, not outlines / no)
→ **Fonts:** (embed / substitute to ______)
→ **File naming:** (e.g. `2026-07-topic-v1`)

---

## 11. The reject test

Before Claude ships anything, it should check its own output against this list.
Add yours.

→ Does every slide follow a named pattern from §7?
→ Is the accent colour used once, on the thing that matters?
→ Does any body text drop below the contrast floor?
→ Is there a slide carrying two ideas?
→ Did a banned word survive?
→ Could a stranger name the one action after the closing slide?

Paste this section back to Claude as a final instruction:
*"Audit what you just built against §11 and fix every failure before showing me."*

---

## Paste-ready session opener

Once the file is filled in, this is the message that starts the work:

```
Here is my design brief. Read it fully before generating anything.

[paste your finished design.md]

Build a design system from this brief. Before any slide, show me:
1. The type scale with real sizes
2. Colour roles and where each is allowed to appear
3. The layout patterns from section 7, as wireframes

Then wait for my approval.
```

After the system is approved:

```
Turn the approved system into a reusable template I can apply to future decks.
Keep the patterns named exactly as in section 7.
```

That is the whole system: brief → design system → template. The brief is the
part everyone skips, and it is the part that does the work.
