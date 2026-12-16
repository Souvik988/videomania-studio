# OpsGen Script Engine — architecture

A script-writing agent that researches before it writes, writes in the person's voice (English or Hinglish), never
repeats a topic, picks a side, and hands a finished script to OpsGen's video pipeline. It is the same agent as Studio's
chat (Claude Code or ChatGPT/Codex, the person's own sign-in) running in **script mode**: a different rulebook and a
different set of hands, the same lean runtime.

## 1. The flow

```
brand.md ──┐                                     ┌── ledger.json (every topic, angle, hook used; what performed)
           ▼                                     ▼
   ① DIG  (research: pains + trends)  →  ② IDEAS (scored, never repeated)  →  ③ ANGLE (side, stakes, controversy dial)
           │                                                                         │
           ▼                                                                         ▼
   research/<niche>/pains.md, trends.md          ④ HOOK LAB (10 hooks from templates, scored, top 3 kept)
                                                                                     │
                                                                                     ▼
                     ⑥ CRITIC (opsgen script check: slop, rhythm, length, rehooks, CTA) ◄── ⑤ DRAFT (beats, spoken lines,
                         │  score < bar → revise (max 3 passes)                                 on-screen text, visual notes)
                         ▼
                     ⑦ SHIP: scripts/<date>-<slug>/script.md + script.json  →  ⑧ VIDEO: OpsGen Create (prompt + beats +
                                                                                 visual notes; voiceover recorded or TTS)
```

Every stage is a command (`opsgen script …`), so a person can run one stage, the chat agent can run them in order, and
`opsgen script daily` can run all of them on a schedule.

## 2. Knowledge (what the agent knows)

| File | What | Loaded |
|---|---|---|
| `scriptwriter/RULES.md` | The compact rulebook (≈4k tokens): idea tests, hook rules + templates, structure, language, anti-slop, the bar | every run (system prompt) |
| `scriptwriter/RULEBOOK.md` | The full distillation of the 105-video corpus, by topic, with sources | read on demand |
| `scriptwriter/slop.json` | Phrases that make a script sound like AI or an ad, greetings, promo lines, hedges (English + Hinglish), Hindi words for the mix check | the critic |
| `~/.opsgen/script/brand.md` | Who the person is: offer, audience, voice, language mix, sides they take, words they never say | every run |
| `~/.opsgen/script/ledger.json` | Every topic/angle/hook used, with date; views/notes added later | ideas + critic |

Rules are the corpus's, written in our own words (no transcript text is shipped).

## 3. Hands (what the agent can do)

- `opsgen research "<topic>"` — trending posts on six platforms (exists).
- `opsgen research --pains "<audience>"` — **new**: where the audience complains and asks (Reddit, Quora, YouTube
  comments, forums, Google articles) → `pains.md`: the problems in their own words, how often, what they tried.
- `opsgen research --read <link>` — one page as markdown (exists).
- `opsgen script ideas|hooks|check|ledger|daily` — **new** (below).
- Video: `opsgen script video <dir>` turns a script into an OpsGen Create job (prompt + beat plan + on-screen text).

## 4. Deterministic parts (code, tested) vs judgement (the model)

Code does what can be checked: the ledger (no repeats, cool-down per topic/angle), the critic's measurable checks
(slop phrases, sentence length and variety, words per second → duration, hook length, a rehook every ~8–10 s,
promotional CTA, banned claims, Hinglish mix ratio), file layout, scheduling. The model does what needs judgement:
choosing ideas, angles, writing, and revising against the critic's report. The critic returns numbers and exact lines
to fix, so a revision is targeted and cheap.

## 5. Script format

`script.json` — `{ topic, angle, side, audience, language, hook: {line, type}, beats: [{t, say, onScreen, visual, purpose}],
cta, sources: [links], score }`; `script.md` — the same for reading and recording (teleprompter), with the research
links that back each claim.

## 6. Where it runs

- **CLI**: `opsgen script write "<idea or niche>"`, `opsgen script daily`.
- **Studio**: a Script mode on the Create home: chat with the script agent; "Make video" on a finished script.
- **Schedule**: `opsgen script daily` from Windows Task Scheduler (opt-in), one script a day into
  `~/.opsgen/script/inbox/`.

## 7. Guardrails

Claims need a source in research; no fake stats. Controversial = a side argued with reasons, not attacks on people or
groups. Double meaning = playful wordplay, never explicit. No promo voice: value first; the CTA is one line.

## 8. As built (2026-11-28)

| Piece | Where |
|---|---|
| Rules (compact, loaded every run) / full merged study | `opsgen/packages/openfilm/scriptwriter/RULES.md`, `RULEBOOK.md` |
| Brand template (copied to `~/.opsgen/script/brand.md` on first use) | `scriptwriter/brand.template.md` |
| Ledger, critic, teleprompter, `opsgen script fresh/check/save/ledger/brand/rules` | `src/scriptwriter.mjs` (+ tests) |
| Pains research (Reddit/Quora/YouTube/web search; Quora + web threads read whole) | `opsgen research --pains` in `src/agent-hands.mjs` |
| The agent in script mode (Claude Code / Codex), Studio chat `/api/script/chat`, `/api/script/latest`, `opsgen script write/daily/video/schedule` | `studio/server/script.mjs` |
| Codex's script hands (it cannot write files) | MCP tools `script_fresh`, `script_check`, `script_save`, `research {pains}` in `studio/server/opsgen-mcp.mjs` |
| Studio: Script mode on the Create home, "Make video from the newest script" | `studio/ui/src/components/CreateHome.tsx` (ScriptDesk), `AgentChat.tsx` (`mode`) |

Known limits: Firecrawl does not read Reddit and Reddit refuses unauthenticated reading (403), so Reddit gives titles
and snippets only. "Make video" starts Create from the script's text; the person records the voiceover from
script.md (no TTS yet). The daily schedule is created only by `opsgen script schedule --at HH:MM` (opt-in).
