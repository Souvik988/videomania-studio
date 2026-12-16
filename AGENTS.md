# AGENTS.md: for any coding agent (Codex, Cursor, Gemini CLI, Qoder, …)

Read `CLAUDE.md`: it is the operating guide for this repo and applies to every agent, not only Claude.
The skill itself is plain Markdown plus Python and Node scripts in `.claude/skills/videomania/`. Start
from its `SKILL.md`. Agents that don't load `.claude/skills` automatically should open that file
directly and follow it step by step.

## Making a video, in any IDE and with any model

1. Open `.claude/skills/videomania/SKILL.md` and `.claude/skills/videomania/crew/README.md`.
2. Check the machine: `python .claude/skills/videomania/scripts/vm_engines.py doctor` (clone missing
   engines with `sync`), then `python .claude/skills/videomania/scripts/pocket.py build` once.
3. For a request like "edit this video" or "make a video about X", run
   `python .claude/skills/videomania/scripts/pocket.py menu "<the request>" --has <footage,voiceover,topic,product>`,
   use the options to direct the edit automatically. Show a menu when the person requests alternatives. Honour named styles and record the decisions in the film plan.
4. Scout before building a new film. Use vm run and its scout checkpoint. When CLI search is unavailable use the active Firecrawl connector, including Instagram reel search, and pass the result to --scout-results. See docs/claude-editor/PRODUCTION.md.
5. Work the nine crew jobs in order. For each job: open its page, read only the files it lists, write
   the hand-over file, run its check, and go on only when the check passes.
6. Build from the kits and templates the skill ships with. Write new code only for a film's one
   signature idea. Never judge your own work from the code: render frames and look at them, and run
   the QA scripts.

Nothing here needs Claude-only features. Where an IDE has sub-agents, the critic runs as a separate
agent; where it has a question box, the menu uses it. Otherwise use a numbered list.

Setup on Linux or a cloud VM: `bash scripts/cloud-setup.sh`. On Windows or macOS, use the skill's
`scripts/bootstrap.sh`.

Pushing: commit to a branch and open a pull request. Don't commit renders, frame dumps or files over
100 MB (`.gitignore` covers the usual ones). Never commit API keys or `.env` files.

## Order for every video, every model (user rule, no exceptions)
**Think hardest, every time.** For every line ask what is the hardest, most creative, most physical and realistic motion that can be coded for exactly that line; discard the first idea, build the strongest, then look at your own frames and improve them. The examples are the floor, never the target.
- "3D stickman" -> use `.claude/skills/3d-stickman/SKILL.md`. Other reels -> `.claude/skills/reel-motion/SKILL.md` and its `references/motion-bible.md` (section 0).
- The user's corrections in `.claude/skills/3d-stickman/references/user-taste.md` apply to every film.
- Images: the `gpt-image` MCP server (`generate_image`, `image_status`).
