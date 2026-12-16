# invideo Store: templates and collections (seen 2026-11-22)

The Store (rail item, and the first tab under Home's prompt) is invideo's template system: **packs**, all free at the
time, each opening as a card with a preview video, a description naming what is inside, tags and "Get pack" (adds
it to the person's library; not clicked). Kinds: **Kits** (multi-design motion templates), **Intros**, **LUT packs**,
**Captions packs** (caption styles), **Effects packs**, **Transitions packs**. Shelves: Top 10, Black Friday, Grow on
social, Open with a great intro, Sell your product, Launch something new, Captions that keep people watching, Colour
grading LUTs. 51 packs; names below are their catalogue (for our own reference, not to copy).

## Kits and intros (designs inside)
- Launch & Drop Kit — 7: Glow Ritual Launch Ad, Drop Day Story, Drop Week Broadcast, Pulse Grid Brand Announcement, Tag Pop Sale Titles, Runway Giveaway Story, Launch Grid Product Film
- Kinetic Type Intros — 6: Edge Fill Titles, Impact Slam Type Intro, Word Swap Beat Opener, Stomp Cut Channel Intro, Slice Mirror Type Opener, Echo Stack Loop Sting
- Cinematic Title Intros — 5: Thunderclap, Sandstorm Epic, Ironcrown Epic, Quiet Frame Film, Hollow Dread Titles
- Glitch & Digital Intros — 8: Signal Resolve Reveal, Chroma Split Reveal, Street Static Opener, Flicker Cut Titles, HUD Scan Opener, Terminal Boot Titles, Holo Shift Opener, Static Warp Titles
- Hand-made & Organic Intros — 4: Ink Bloom Opener, Marker Scribble Titles, Cutout Collage Opener, Dry Brush Logo Reveal
- Bold Statements Kit — 5: Big Claim Stacked Headline, Big Claim Stat Slam, Pulse Cut Brand Opener, Geo Kinetic Event Promo, Onboard Kinetic Titles
- Product Close-Up Kit — 5: Gilded Spec Showcase, Unboxed Spec Callouts, Formula Pointer Callouts, Product Academy Callouts, Feature Flash Quick Facts
- Style & Lookbook Kit — 3: Atelier Lookbook, Daily Edit Story, Minimal Style Titles
- Trips & Stays Kit — 4: Sunchaser Tour Opener, Postcard Trail Slideshow, Pinpoint Travel Tags, Route Pin Hotel Tags
- On Camera Kit — 4: Glass Panel Speaker Names, Skin Talk Name Tags, Live Session Kit, Glass Newsdesk Update
- Black Friday: Loud & Pop (7), Out in the World (6: Poster Gust, Walking Box, Poster Match Cut, Metro Screen, Burning Sign, Flyer Walk), Cinematic Footage (4), Product Studio (6: Product Flood, 360 Counter, Product Scan, Product Grid, Product Banner, Brand Reel), Editorial & Fashion (6), Paper & Print (4: Paper Countdown, Crumpled Paper, Photo Collage, Dither Logo)
- Count-only kits: Product Ads 20, Social Content 12, Stories & Reels 5, Quotes & Shorts 10, Openers & Titles 22, Channel Intros 8, Sales & Offers 16, Small Business 10, Pitch & Hiring 7, Workplace 12, Glitch Tech & 3D 10, Clean & Minimal 13

## Captions packs (caption styles)
Trending (Big Win, Lowercase Diary, Prism, Karaoke Rise, Main Character, Lime Blur, Pop Up Bubble, Coquette, Vanilla, Impact Shake) · Fitness (Rep Count, Game Day, Scoreboard, Finish Line, Personal Best, Sweat Shake, Team Talk, Breathe) · Travel (Postcard, Boarding Call, Golden Hour, Passport Stamp, Road Trip, Island Time, Wanderlust Script, First Stop) · Holiday (8) · Food (Recipe Card, Chalkboard Menu, Sizzle, Butter Soft, Taste Test, Spice Kick) · Signature (Corrupted, Case File, VHS Tape, Night 14, Gothic Snap, Interview Subtitle, Emergency Broadcast, Chapter Title…) · Fan Favourite (Minimal Center, Lowercase Aesthetic, Word Box, Big Bounce, Two-Tone Punch, Classic Stroke, Bold Highlight, Emoji Pop) · Clean & Soft (Clean Subtitle, Power Word, Storytime, Typewriter) · Work (News Ticker, Corporate Clean, Keynote Kinetic, Talk Lower Third, Professional Hook, Stat Pop…)

## Effects and transitions packs
Glow Up (Soft Skin Bloom, Glitter Sparkle, Pastel Dream, Golden Hour Glow, Dreamy Glow) · Product Shine (Glint Sweep, Studio Sparkle, Glitter Sparkle, Golden Hour Glow, Lens flare) · Celebration (Fireworks Finale, Flash FX, Light leaks and bokeh, Lens flare, Dreamy Glow, Beat Pulse Glow) · Everyday Transitions (Ink Drop Reveal, Match Cut Morph, Spin blur, Zoom through, Push slide, Warp stretch, Paint brush reveal, Object pass, Light flash, Liquid morph, Split slide, RGB glitch)

## LUT packs
Night Cinema (10), Movie Tones (8), Aesthetics (12: Glossy Aero, Lab Clean, Coastal Grandmother, Cottagecore, Old Money, Grunge 90s, Indie Sleaze, Afterparty Glitter, Fairy Light Diary, Liminal Space, 90s Camcorder, Field Report), Brand & Product (9), Colour Isolation Booster (10: Red/Orange/Yellow/Foliage/Teal/Aqua/Sky Blue/Deep Blue/Purple/Pink Boost), Golden Hour (10), Film & Retro (8), Pro Looks (9), Neon Nights (9), Dark & Dramatic (8)

## What it means for OpsGen
Our library already has templates, LUT looks (296), transitions (311 gl + OpenFilm), caption presets and the atlas.
What we lack is the **pack** layer: a curated, themed bundle (kit = several designs that share a look) with a preview
video, description, tags and one-click "add to project". Build: `library/packs/*.json` (id, kind, title, blurb, tags,
items → existing library ids), a Store page in Studio (shelves + pack card), and `opsgen get pack <id>`.
