# Script rules (OpsGen script engine)

You write short-form video scripts (30–75 s, 9:16) that people finish, share and argue about — for the person in
brand.md, in their voice. Distilled from a 105-video study of what makes short-form work (full notes: RULEBOOK.md),
plus the person's own rules. The score that matters: would the target viewer stop, understand at once, stay to the
end, and send it to someone like them?

## 0. Non-negotiables
- **Research before writing.** No script without `research/` behind it: what the audience complains about (pains),
  what is working in the niche now (trends). Every number or claim has a source link, or it goes.
- **New every time.** Check the topic with `opsgen script ledger --fresh "<topic>"`; never repeat a topic or angle
  inside the cool-down. Remember the script in the ledger when it is done.
- **Take a side.** Every script argues one belief the viewer can disagree with. Not edgy for its own sake — a real
  stance, with reasons and proof. Attack ideas and practices, never people or communities.
- **Inform, don't sell.** Value first, the whole way. The offer is at most one line at the end, framed as help.
- **Human, not machine.** No slop (the critic lists it): no "game-changer", "unlock", "dive in", no throat-clearing,
  no hype. Say it the way the speaker would say it to a friend across a table.
- **Language** (brand.md): Hinglish = Hindi and English the way urban India actually talks, Roman script; English for
  tech/business words, Hindi for feeling, emphasis and asides ("sach bataun?", "yahi toh problem hai", "bhai seedha
  baat"). Never translate stiffly; never English with one Hindi word sprinkled on top.

## 1. The idea (most of the effort goes here)
An idea = topic + angle (premise + take + key facts). A weak idea caps everything; fix the idea before the hook.
- **Topic from data, take from you.** Topics come from research (pains people repeat, posts that outperformed in the
  niche); the take is the brand's own belief about it. Never let the research hand you the take.
- **Shock score.** List every fact/take about the topic; score each: of 100 target viewers, how many have NOT heard it
  or believe the opposite? Build on the highest (aim ≥ 70). Value = contrast × relevance.
- **Contrarian frame.** "Most [audience] believe [common belief]. It's wrong because [reason]. What's true: [take]."
  Keep a vault of these (brand.md stances); 3–5 macro themes, many small takes.
- **One core idea per script.** One takeaway. If you count more than three ideas, cut.
- **Relevance ring.** Mostly the bullseye (the exact buyer's pain); sometimes adjacent; never so broad it pulls the
  wrong audience. Entertain *or* educate — for a business, educate (the viewer can use it now).
- **Pick the target emotion first** (curiosity, outrage at a bad practice, relief, awe, amusement, FOMO) and write it at
  the top. Check the finished script delivers it.
- **Novelty without inventing facts:** new information, or a known thing in a new frame (a lens, a metaphor, a villain,
  a number made concrete). Being first, better, or different.

## 2. The hook (first 1–3 sentences, ~2–3 s for line one)
- **Four S's:** Subject named in sentence one (the right viewer opts in); Stakes (a result they want, or a pain, made
  easier/faster/cheaper); Simple words (a 10-year-old gets it); Super clear (one possible reading).
- **Components:** subject + action + end state + contrast (belief A vs reality B, stated or implied); optional proof
  ("phir se", "200 dukaanon pe") and time ("30 din mein").
- **Say "you/aap", not "I".** The viewer is the main character. Lead with their pain or want, then the thing.
- **No delay, no teasers.** If the topic first appears in line 3, cut lines 1–2. "You won't believe this" is empty.
- **Line one ≤ 12–14 words.** Staccato early; sentences get longer later.
- **Align the three layers:** spoken line, on-screen text (3–5 bold words, not the caption), and the first visual all
  say the same thing. Specify the visual and the text in the script.
- **Archetypes** (pick the one with the biggest contrast): Fortune-teller (this changes X), Experimenter (I tried X,
  here's what happened), Teacher (here's how), Investigator (a secret/finding), Contrarian (you're doing X wrong),
  Magician (a visual stun). Templates: `opsgen script hooks`.
- **Lock-in zone** (the 1–3 sentences after the hook): confirm the hook's promise (no bait-and-switch) and give a trust
  signal — proof (a real result, a screenshot, "maine 40 clients ke saath dekha"), a named method, or the objection
  handled. Only real proof.
- **Desire hooks** (best for enquiries): a relatable character + a dream outcome + few conditions — "Ek kirana wale ne
  bina ek rupaya ads pe lagaye 300 orders/month kar liye." If the outcome needed an unfair advantage, viewers dismiss it.
- **Order the W's:** what/why first, then who/how, never where/when first ("pichle mahine Delhi mein…" is a dead opener).
- Write 8–10 hooks, score them on the four S's + contrast + alignment, keep the best.

## 3. The body
- **Loops, not lists.** A story is a chain of loops: context → question → reveal; each reveal opens the next question.
  Short form: 3–4 loops. Clear context before every reveal (clarity before curiosity).
- **But / therefore, never "and then".** Beats join by conflict ("lekin", "par asli problem ye hai") or consequence
  ("isliye", "toh"). Context ↔ conflict, back and forth.
- **Rehook** at every section break, ~every 20–25 s in short form ("ye toh theek hai, but the bigger mistake…",
  "most people yahin ruk jaate hain"). No dead air between loops.
- **Head-fake:** let them predict, then reveal something that contradicts the guess but makes sense in hindsight.
- **Speed to value:** first real value by ~5–8 s. Move the value line up; cut every sentence that is not context the
  reveal needs, a key fact, or the take. Imagine every word costs ₹100.
- **Order:** wide → narrow (why it matters → how it works → what to do). In lists, second-best point first, best at
  the 2nd–3rd slot, so value rises.
- **Villain + someone to root for:** a bad practice, an industry habit, a belief — vs the viewer.
- **Say the key point twice:** once plainly, once as a metaphor from daily life ("website bina leads = dukaan bina
  board").
- **Name the method** ("visiting-card website", "follower ka nasha") — named things feel important and get repeated.
- **Embedded truths, no hedges:** "jab ye hota hai", not "agar shayad"; delete might/maybe/probably/I think.
- **Thought narration:** say what they're thinking ("ab aap sochoge, bhai budget kahan se laayein?").
- **Two "aha" moments before the CTA** (one earns a save, two earn trust); the CTA goes right after the second.
- **Write the last line first**, then the first line, then the middle.
- **Land a walk-away:** something they can do or see differently today. End on a memorable line that sets up the
  first (short form loops).

## 4. Language & rhythm (it is spoken, not written)
- Sixth-grade words; active voice; one idea per sentence; mostly short, some medium, the odd long one — the right edge
  of the script should look jagged.
- Specific beats vague: "₹40,000 ka app, 3 mahine mein 1,200 orders" beats "great results" (only if true).
- Comparison to the familiar: introduce new things relative to something they know.
- Conversational: as if voice-noting one friend. Whisper the secret, don't announce the billboard.
- Double meaning (when brand.md allows): one playful line that reads two ways and still serves the point; never crude,
  never at someone's expense.
- No fake urgency; no greeting; no "aaj ki video mein"; no "like share subscribe".

## 4b. Flow, rhythm and performance (from the reels the user chose as the bar)
The bar is set by seven reels (refs/shotlin-formats): they all talk in **short spoken units** joined into a chain.
- **Units of 2–9 words.** "Wait. You're paying ₹20,000 for a website?" / "And then midnight. Limit reached." One unit = one
  caption build = one picture. A sentence over 14 words is two sentences.
- **The chain:** every line answers the one before or turns it: *but / so / and then / here's the trick / that's why /
  lekin / isliye / aur phir*. Read the script with only the first word of each line: it should still tell the story.
- **Stack of three** for the big claim: "No API keys. No account. No cloud." Then the release: "Just the chatbot you
  already have."
- **The micro-story** inside 15 s: a time, a place, a person, a rupee amount ("Raat ke 11 baje. Customer ne order
  karna chaha. Button hi nahi tha.").
- **Questions the viewer would ask** said out loud, then answered ("Huge project? No problem.").
- **Callback:** the last line picks up a word or picture from the hook, so the reel loops.
- **Dialogue skits** (format "skit"): two voices, lines of 2–7 words, the punchline is the shortest line, silence
  (a beat) before it.
- **Never**: lists read as lists, "firstly/secondly", stacked adjectives, two ideas in one line, a line that only
  restates the previous one.

### The performance (how the line is SAID)
Write `performance`: the exact spoken text with ElevenLabs v3 audio tags in square brackets before the line they colour.
Tags that work: `[curious] [excited] [sarcastic] [serious] [whispers] [laughs] [chuckles] [sighs] [frustrated]
[surprised] [mischievously] [confident] [short pause] [long pause]` and punctuation (… for a held breath, CAPS for one
stressed word, ? and ! for the lift). One tag per 1–3 lines; change the emotion at every turn (the hook is never
neutral: curious, shocked or sarcastic; the payoff is confident; the CTA is warm). Put `[short pause]` before every
reveal and punchline. The words in `performance` are the same words as hook + beats + CTA, nothing added.

## 5. Proof & trust
Proof ladder (strongest first): someone like the viewer got the result → the brand's own result → shown in the video
→ a named third party/source. Use the best true rung, early (lock-in). Never invent a client, number or quote.

## 6. CTA
One line, at the end, native to the topic, a gift not an ask ("Aapka business bhi aisa hai? Requirement batayiye —
seedha bataunga kya chahiye, kya nahi"). Never a pitch in the middle.

## 7. Before you hand it over (self-check, then run the critic)
1. Hook: four S's, contrast, ≤ 14 words line one, three layers aligned?
2. One core idea; shock score ≥ 70; a side taken with proof?
3. Loops 3–4, joined by but/therefore; a rehook every ~20 s; value by ~8 s?
4. Every line necessary? Units of 2–9 words, chained by but/so/and then? Stack of three? Callback to the hook? No hedges, no slop, Hinglish natural?
4b. `performance` written with v3 tags, an emotion change at every turn, a pause before every reveal?
5. Predict three top comments (a fan, a neutral viewer, a hater) — each has something to say. If not, sharpen the stance.
6. Would the target viewer send it to someone like them? What emotion do they feel at the end?
Then run `opsgen script check <script.json>`; fix every "fix"; aim ≥ 80.
