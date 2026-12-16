// rest02 "Shotlin Restaurant OS": the SFX cue sheet. Every slam, tap, stamp, print, typing burst, ping, flight and reveal
// in the 17 hand-built scenes. Each list is in SCENE-LOCAL time, the same numbers as the scene's `const T` word table
// and its beat comments; L() shifts it to global time. plan.mjs imports this file.
// Types: whoosh hit drop pop click key tick chime camera glitch swipe paper cash error stamp braam scratch.
// (The desk bell, the WhatsApp ting, the ECG beeps, heartbeats, slide whistles and crickets are in score.py.)
// Rules for this film:
//   · Act 1 (the satire hook) leans on hit, stamp, cash, paper. The product acts lean on click, key, chime, pop, swipe.
//   · NOTHING in the clean silences: 3.00–3.92 (BAND KARO freeze) carries only its own hits; 74.72–75.44
//     ("Commission?") is a record scratch then nothing until ZERO; 95.64–96.52 ("Ye hai…") is the ECG only;
//     112.54–113.78 ("Nahi toh…") is a light-switch click + the psst pop.
//   · Transition whooshes follow the cut type; the cut into s15 (the brand drop) arrives silent.
const L = (a, list) => list.map(([t, type, x = {}]) => ({ t: +(a + t).toFixed(3), type, ...x }));
const S = [0, 7.95, 14.68, 22.44, 29.24, 38.99, 44.12, 51.70, 57.56, 65.70, 70.58, 76.26, 81.88, 86.60, 95.64, 103.56, 108.10];
const TR = ['shatter', 'iris', 'zoomword', 'swipe', 'tiles', 'slice', 'fold', 'bars', 'radial', 'goo', 'glitch', 'swipe', 'tiles', 'zoomword', 'shatter', 'iris'];
const TRANS = TR.flatMap((type, i) => {
  const at = S[i + 1];
  if (at === 95.64) return []; // "Ye hai…" arrives out of silence
  if (type === 'glitch') return [{ t: +(at - 0.04).toFixed(3), type: 'glitch', g: 0.45 }, { t: +(at - 0.16).toFixed(3), type: 'whoosh', len: 0.3, g: 0.22 }];
  if (type === 'shatter') return [{ t: +(at - 0.18).toFixed(3), type: 'whoosh', len: 0.3, g: 0.3 }, { t: +(at - 0.02).toFixed(3), type: 'hit', g: 0.5 }];
  if (type === 'tiles' || type === 'bars') return [{ t: +(at - 0.2).toFixed(3), type: 'swipe', g: 0.35 }];
  return [{ t: +(at - 0.16).toFixed(3), type: 'whoosh', len: 0.35, g: 0.28 }];
});
const g = (v, x = {}) => ({ g: v, ...x });

const ALL = [
  ...TRANS,
  // s01 HOOK: the pill slams in on chains, the galla rises, four tickets drop their coins, COMMISSION, the drain, the
  // STOP hand freezes time, BAND KARO, whip to Pet-Pooja, six chips orbit, the tape prints, STOP #2, snip, BAND KARO
  ...L(S[0], [[0.0, 'braam', g(0.7)], [0.0, 'hit', g(1.0)], [0.02, 'glitch', g(0.3)], [0.56, 'whoosh', g(0.3, { len: 0.3 })],
    [0.86, 'cash', g(0.4)], [1.14, 'cash', g(0.35)], [1.52, 'cash', g(0.35)], [1.80, 'hit', g(0.7)], [1.95, 'cash', g(0.5)],
    [2.30, 'cash', g(0.35)], [2.62, 'cash', g(0.3)], [3.00, 'hit', g(1.0)], [3.02, 'glitch', g(0.4)], [3.20, 'stamp', g(0.55)],
    [3.34, 'whoosh', g(0.3, { len: 0.4 })], [3.70, 'swipe', g(0.45)], [3.92, 'drop', g(0.55)], [4.56, 'pop', g(0.3)],
    [4.88, 'pop', g(0.3)], [5.12, 'pop', g(0.3)], [5.44, 'paper', g(0.4)], [5.70, 'tick', g(0.35, { len: 1.2 })],
    [6.00, 'cash', g(0.4)], [6.36, 'paper', g(0.35)], [7.06, 'whoosh', g(0.45, { len: 0.25 })], [7.12, 'hit', g(1.0)],
    [7.24, 'paper', g(0.45)], [7.36, 'stamp', g(0.6)], [7.36, 'braam', g(0.55)]]),
  // s02 the waiter: crash zoom out, the sprint, call bubbles + counter, clones, NAHI collision, dizzy stars, LEKIN
  // spotlight, the hero phone rises, EIGHT phones drop, beams, HO SAKTA HAI
  ...L(S[1], [[0.10, 'whoosh', g(0.4, { len: 0.4 })], [0.53, 'swipe', g(0.35)], [0.95, 'pop', g(0.25)], [1.20, 'pop', g(0.25)],
    [1.45, 'pop', g(0.25)], [1.70, 'pop', g(0.25)], [1.95, 'pop', g(0.25)], [1.02, 'tick', g(0.3, { len: 1.1 })],
    [2.21, 'whoosh', g(0.35)], [2.77, 'hit', g(0.9)], [2.90, 'stamp', g(0.5)], [3.04, 'drop', g(0.4)], [3.20, 'chime', g(0.22)],
    [4.05, 'hit', g(0.55)], [4.33, 'whoosh', g(0.35, { len: 0.6 })], [5.09, 'hit', g(0.42)], [5.09, 'drop', g(0.3)],
    // "ho sakta hai" (13.64-14.4) sits on the APP drop: everything under it whispers (v2, the user couldn't hear it)
    [5.22, 'chime', g(0.18)], [5.69, 'whoosh', g(0.1)], [5.84, 'chime', g(0.08)], [6.13, 'pop', g(0.1)]]),
  // s03 table 5: reticle snaps + lock, the dive, punch-through, the "5" odometer lands, Riya + Aman drop in, the QR
  // springs up, viewfinder + laser, pixels stream in, link banner, iris, logo, TABLE 5 plate, KHUL GAYA burst
  ...L(S[2], [[0.10, 'click', g(0.4)], [0.35, 'click', g(0.4)], [0.55, 'click', g(0.5)], [0.62, 'whoosh', g(0.45, { len: 0.5 })],
    [1.10, 'hit', g(0.6)], [1.22, 'tick', g(0.35, { len: 0.4 })], [1.56, 'drop', g(0.5)], [2.20, 'swipe', g(0.3)], [2.34, 'pop', g(0.3)],
    [2.52, 'pop', g(0.3)], [2.70, 'click', g(0.3)], [3.72, 'pop', g(0.45)], [4.20, 'whoosh', g(0.3)], [4.44, 'camera', g(0.5)],
    [4.70, 'click', g(0.35)], [5.04, 'whoosh', g(0.35, { len: 0.4 })], [5.24, 'pop', g(0.35)], [5.80, 'whoosh', g(0.3)],
    [6.12, 'chime', g(0.4)], [6.44, 'stamp', g(0.45)], [7.00, 'pop', g(0.4)], [7.14, 'chime', g(0.35)]]),
  // s04 the menu: the paper menu crashes, gets sucked into the phone, SHUTTER + polaroids, tap Dum Biryani, the spice
  // slider ignites, Chef steams, FULL portion, the offer card + starburst stamp, the 360 spin and the dish ring
  ...L(S[3], [[0.04, 'hit', g(0.7)], [0.16, 'paper', g(0.4)], [0.36, 'whoosh', g(0.4, { len: 0.6 })], [0.56, 'paper', g(0.3)],
    [0.90, 'chime', g(0.3)], [1.12, 'camera', g(0.6)], [1.26, 'pop', g(0.3)], [1.40, 'pop', g(0.3)], [1.56, 'whoosh', g(0.25)],
    [2.28, 'click', g(0.45)], [2.40, 'whoosh', g(0.3)], [2.84, 'swipe', g(0.35)], [3.24, 'hit', g(0.6)], [3.30, 'whoosh', g(0.35)],
    [3.50, 'pop', g(0.3)], [4.04, 'click', g(0.45)], [4.16, 'tick', g(0.3, { len: 0.4 })], [4.40, 'pop', g(0.3)],
    [4.60, 'whoosh', g(0.35)], [5.00, 'stamp', g(0.5)], [5.20, 'scratch', g(0.3)], [5.40, 'chime', g(0.3)],
    [5.84, 'whoosh', g(0.4, { len: 0.5 })], [6.04, 'pop', g(0.4)], [6.30, 'chime', g(0.3)]]),
  // s05 ek TAP → kitchen: hearts, cart bar, crash zoom + tap, iris, the KOT ticket tears off, whip up a storey, the
  // ticket slams the TV, chef, the parchi flashback tears in, ✕, crumple, bin, Bhaiya!!, the NO sign, more orders, LIVE,
  // timers fast-forward, the stopwatch
  ...L(S[4], [[0.10, 'pop', g(0.25)], [0.32, 'pop', g(0.25)], [0.60, 'swipe', g(0.3)], [1.04, 'whoosh', g(0.45, { len: 0.3 })],
    [1.24, 'click', g(0.6)], [1.26, 'hit', g(0.5)], [1.42, 'chime', g(0.4)], [1.83, 'paper', g(0.45)], [2.48, 'whoosh', g(0.5, { len: 0.4 })],
    [3.00, 'hit', g(0.8)], [3.04, 'glitch', g(0.3)], [3.20, 'swipe', g(0.3)], [3.60, 'pop', g(0.3)], [4.20, 'paper', g(0.5)],
    [4.50, 'stamp', g(0.5)], [4.80, 'paper', g(0.35)], [5.00, 'drop', g(0.35)], [5.20, 'pop', g(0.3)], [5.50, 'whoosh', g(0.3)],
    [6.04, 'hit', g(0.8)], [6.16, 'error', g(0.4)], [6.40, 'whoosh', g(0.3)], [6.90, 'whoosh', g(0.3)], [7.24, 'pop', g(0.3)],
    [7.48, 'pop', g(0.3)], [7.88, 'chime', g(0.35)], [8.68, 'tick', g(0.4, { len: 1.0 })], [8.92, 'pop', g(0.4)]]),
  // s06 waiting: hourglass flip, time-lapse clock, the corkscrew phone shatters the hourglass, the router lands, waves,
  // the password decodes, Copy, Connected, the flip to booking, calendar pages rip, tap Sat, guests, ticket, BOOKED
  ...L(S[5], [[0.05, 'whoosh', g(0.35)], [0.30, 'tick', g(0.35, { len: 0.8 })], [1.00, 'whoosh', g(0.45, { len: 0.4 })],
    [1.13, 'hit', g(0.7)], [1.16, 'drop', g(0.4)], [1.65, 'drop', g(0.45)], [1.78, 'chime', g(0.3)], [2.05, 'tick', g(0.35, { len: 0.4 })],
    [2.40, 'click', g(0.45)], [2.60, 'chime', g(0.4)], [2.81, 'whoosh', g(0.4)], [3.01, 'paper', g(0.4)], [3.20, 'paper', g(0.35)],
    [3.33, 'stamp', g(0.35)], [3.60, 'click', g(0.4)], [3.90, 'click', g(0.3)], [4.05, 'click', g(0.3)], [4.21, 'whoosh', g(0.35)],
    [4.49, 'stamp', g(0.5)], [4.62, 'pop', g(0.3)]]),
  // s07 the waiter call: waving, the 5-min chip ticks, the phone shoulders in, TAP (desk bell in score), whip to the
  // staff tablet, the floor map, table 5 throbs + radar, the alert banner, the dash, 8 SEC, the skid
  ...L(S[6], [[0.04, 'whoosh', g(0.25)], [0.30, 'tick', g(0.3, { len: 0.7 })], [1.08, 'whoosh', g(0.4)], [1.18, 'hit', g(0.5)],
    [1.72, 'click', g(0.6)], [1.74, 'hit', g(0.7)], [2.06, 'whoosh', g(0.5, { len: 0.4 })], [2.36, 'swipe', g(0.35)],
    [2.92, 'click', g(0.3)], [3.72, 'error', g(0.35)], [4.00, 'chime', g(0.3)], [4.52, 'pop', g(0.35)], [4.64, 'tick', g(0.3, { len: 0.8 })],
    [5.48, 'whoosh', g(0.5, { len: 0.4 })], [5.72, 'whoosh', g(0.3)], [6.24, 'hit', g(0.8)], [6.36, 'chime', g(0.35)],
    [7.00, 'scratch', g(0.45)], [7.14, 'pop', g(0.3)]]),
  // s08 the bill: three chomps, the folder slams, card-flips into the phone, the receipt prints, the copy pops, split
  // toggle, the RIP, the halves fly, tip coin arcs into the jar (clink), totals tick, pay push, the ring, PAID
  ...L(S[7], [[0.10, 'pop', g(0.3)], [0.35, 'pop', g(0.3)], [0.60, 'pop', g(0.3)], [1.10, 'hit', g(0.7)], [1.50, 'whoosh', g(0.35)],
    [1.82, 'paper', g(0.35)], [2.00, 'paper', g(0.3)], [2.42, 'pop', g(0.3)], [2.62, 'click', g(0.4)], [2.94, 'paper', g(0.5)],
    [3.08, 'whoosh', g(0.3)], [3.54, 'click', g(0.45)], [3.66, 'whoosh', g(0.25)], [3.90, 'cash', g(0.5)], [4.04, 'tick', g(0.3, { len: 0.4 })],
    [4.38, 'click', g(0.45)], [4.50, 'swipe', g(0.3)], [4.90, 'tick', g(0.3, { len: 0.3 })], [5.18, 'hit', g(0.6)], [5.20, 'chime', g(0.5)],
    [5.34, 'pop', g(0.35)]]),
  // s09 payments: UPI, the card spins, the cash fan, the ₹ river, the claw lunges and misses, the pill is flicked away,
  // credits + cha-ching, whip to WhatsApp (ting in score), review tap, the 5th star, stars burst out
  ...L(S[8], [[0.04, 'hit', g(0.6)], [0.08, 'chime', g(0.3)], [0.92, 'whoosh', g(0.35)], [0.95, 'hit', g(0.5)], [1.48, 'cash', g(0.5)],
    [1.62, 'paper', g(0.3)], [2.20, 'whoosh', g(0.35, { len: 0.6 })], [2.34, 'cash', g(0.4)], [2.70, 'whoosh', g(0.35)],
    [2.90, 'error', g(0.35)], [3.20, 'pop', g(0.3)], [3.48, 'chime', g(0.4)], [3.60, 'cash', g(0.5)], [3.88, 'cash', g(0.4)],
    [4.52, 'whoosh', g(0.4)], [4.84, 'pop', g(0.4)], [5.96, 'click', g(0.45)], [6.10, 'whoosh', g(0.25)], [7.32, 'click', g(0.5)],
    [7.36, 'chime', g(0.45)], [7.48, 'pop', g(0.35)], [7.60, 'hit', g(0.4)]]),
  // s10 the app goes home: the spin-drop, the portal opens, toast, ottoman, the split into two stores, Install / GET,
  // progress, Open, the giant icon crashes in, the slot reel clunks on Tadka House, the crown, the strike, ✓
  ...L(S[9], [[0.02, 'whoosh', g(0.35)], [0.40, 'hit', g(0.6)], [1.06, 'whoosh', g(0.4, { len: 0.6 })], [1.60, 'chime', g(0.35)],
    [1.80, 'pop', g(0.3)], [2.06, 'swipe', g(0.4)], [2.40, 'click', g(0.45)], [2.54, 'tick', g(0.3, { len: 0.4 })], [2.94, 'chime', g(0.3)],
    [3.06, 'click', g(0.45)], [3.62, 'hit', g(0.8)], [3.76, 'tick', g(0.35, { len: 0.5 })], [4.22, 'stamp', g(0.45)],
    [4.34, 'drop', g(0.4)], [4.48, 'scratch', g(0.3)], [4.62, 'chime', g(0.35)]]),
  // s11 online order → own rider → tracking → "Commission?" (record scratch, then silence) → ZERO.
  ...L(S[10], [[0.10, 'click', g(0.45)], [0.22, 'whoosh', g(0.25)], [0.38, 'click', g(0.45)], [0.44, 'chime', g(0.35)],
    [0.60, 'whoosh', g(0.35)], [0.94, 'whoosh', g(0.5, { len: 0.4 })], [1.00, 'drop', g(0.4)], [1.30, 'whoosh', g(0.3, { len: 0.6 })],
    [2.46, 'swipe', g(0.4)], [2.62, 'tick', g(0.3, { len: 0.6 })], [3.26, 'drop', g(0.5)], [3.40, 'pop', g(0.3)], [3.60, 'chime', g(0.4)],
    [4.14, 'scratch', g(0.5)], [4.86, 'hit', g(1.0)], [4.86, 'braam', g(0.6)], [4.90, 'drop', g(0.6)], [5.30, 'cash', g(0.5)]]),
  // s12 birthday: the calendar slams, pages flip, balloons, the auto-pilot card crashes in, the toggle snaps ON by
  // itself, the gift arcs, the push banner, the coupon flips out, Riya squeals, tap, the U-turn whip, bulbs, the cake,
  // REPEAT CUSTOMER stamp + confetti
  ...L(S[11], [[0.10, 'hit', g(0.5)], [0.54, 'paper', g(0.4)], [0.70, 'paper', g(0.35)], [0.90, 'pop', g(0.3)], [1.66, 'hit', g(0.6)],
    [1.90, 'click', g(0.5)], [2.02, 'chime', g(0.3)], [2.18, 'whoosh', g(0.35)], [2.50, 'chime', g(0.4)], [2.78, 'whoosh', g(0.3)],
    [2.92, 'pop', g(0.35)], [3.22, 'click', g(0.45)], [3.74, 'whoosh', g(0.45, { len: 0.5 })], [3.92, 'swipe', g(0.35)],
    [4.30, 'chime', g(0.3)], [4.65, 'pop', g(0.3)], [5.14, 'stamp', g(0.5)], [5.26, 'pop', g(0.4)]]),
  // s13 website + Google: the browser builds itself (bar, URL typing, hero, tiles, badges), hinge swing, search phone,
  // the query typed word for word, radar, the pin, results cascade, Tadka rockets to #1, the medal
  ...L(S[12], [[0.04, 'hit', g(0.5)], [0.14, 'key', g(0.4, { len: 0.4 })], [0.30, 'drop', g(0.4)], [0.50, 'pop', g(0.25)],
    [0.64, 'pop', g(0.25)], [0.78, 'pop', g(0.25)], [0.92, 'click', g(0.3)], [1.06, 'whoosh', g(0.4)], [1.32, 'swipe', g(0.3)],
    [2.07, 'key', g(0.45, { len: 1.1 })], [2.92, 'chime', g(0.3)], [3.16, 'drop', g(0.5)], [3.37, 'swipe', g(0.3)],
    [3.80, 'whoosh', g(0.45)], [4.04, 'stamp', g(0.5)], [4.16, 'chime', g(0.4)]]),
  // s14 the dashboard: the tablet lifted, hands grip, CRT power-on, KPIs count, the drone dive panel to panel (ping,
  // switch, stock drain + toast, staff salute, the printer), the lights click off one by one, the tablet falls, the
  // report phone rises, bars wave, coins + stars
  ...L(S[13], [[0.28, 'whoosh', g(0.4, { len: 0.5 })], [0.64, 'hit', g(0.4)], [1.32, 'glitch', g(0.4)], [1.44, 'chime', g(0.35)],
    [1.64, 'tick', g(0.35, { len: 0.8 })], [2.56, 'whoosh', g(0.45)], [2.92, 'chime', g(0.35)], [3.60, 'whoosh', g(0.3)],
    [3.80, 'click', g(0.4)], [4.36, 'whoosh', g(0.3)], [4.60, 'error', g(0.3)], [4.80, 'chime', g(0.3)], [5.04, 'whoosh', g(0.3)],
    [5.30, 'pop', g(0.3)], [5.76, 'whoosh', g(0.3)], [5.95, 'paper', g(0.4)], [6.60, 'click', g(0.4)], [6.78, 'click', g(0.35)],
    [6.92, 'drop', g(0.35)], [7.06, 'swipe', g(0.3)], [7.48, 'tick', g(0.3, { len: 0.6 })], [8.12, 'cash', g(0.5)], [8.24, 'chime', g(0.4)]]),
  // s15 THE BRAND DROP: (ECG in score) the bolt strikes, SHOTLIN, RESTAURANT, the OS stamp, three portals, the wire, the
  // rider, the constellation, the implosion and the lockup's return, rings on "mein"
  ...L(S[14], [[0.88, 'hit', g(1.0)], [0.88, 'braam', g(0.85)], [0.90, 'glitch', g(0.4)], [0.92, 'drop', g(0.5)], [1.60, 'hit', g(0.5)],
    [2.04, 'stamp', g(0.6)], [2.16, 'chime', g(0.4)], [3.08, 'whoosh', g(0.4)], [3.32, 'pop', g(0.3)], [3.48, 'pop', g(0.3)],
    [4.16, 'swipe', g(0.3)], [4.76, 'pop', g(0.3)], [5.00, 'whoosh', g(0.4, { len: 0.5 })], [5.60, 'whoosh', g(0.35)],
    [5.80, 'pop', g(0.25)], [6.00, 'pop', g(0.25)], [6.16, 'chime', g(0.3)], [6.60, 'whoosh', g(0.45, { len: 0.3 })],
    [6.92, 'hit', g(0.9)], [6.92, 'braam', g(0.5)], [7.32, 'chime', g(0.4)]]),
  // s16 the giants lose: the pill swings in, the % coin launches, the ZAP, ✕, ₹0, it falls (slide whistle in score),
  // the POS rolls in, the bill prints line by line, the total, the STOP hand, the belly pops, the tear, ✕
  ...L(S[15], [[0.02, 'whoosh', g(0.4)], [0.30, 'hit', g(0.4)], [0.70, 'whoosh', g(0.3)], [0.90, 'hit', g(1.0)], [0.92, 'glitch', g(0.45)],
    [0.96, 'cash', g(0.5)], [1.10, 'stamp', g(0.5)], [1.24, 'stamp', g(0.45)], [1.62, 'whoosh', g(0.35)], [2.08, 'whoosh', g(0.35)],
    [2.30, 'hit', g(0.5)], [2.82, 'paper', g(0.4)], [3.14, 'cash', g(0.3)], [3.30, 'cash', g(0.3)], [3.46, 'cash', g(0.3)],
    [3.62, 'cash', g(0.3)], [3.78, 'cash', g(0.3)], [3.88, 'tick', g(0.3, { len: 0.2 })], [3.94, 'whoosh', g(0.4)],
    [4.06, 'hit', g(1.0)], [4.06, 'drop', g(0.5)], [4.18, 'paper', g(0.5)], [4.30, 'stamp', g(0.55)]]),
  // s17 the CTA: the phone drops out of depth, two "?" bounce, Souvik slides in, Follow → Following (chime), hearts,
  // the sheet whips up, the box tap, R-E-S-T-A-U-R-A-N-T typed, Post, the letters break out and LAND, the blast, the
  // lights die (switch), psst, the pill swings in laughing, the money drain + meter, the STING, the end card build
  ...L(S[16], [[0.04, 'whoosh', g(0.4, { len: 0.5 })], [0.52, 'drop', g(0.4)], [0.54, 'hit', g(0.6)], [0.64, 'drop', g(0.35)],
    [1.24, 'whoosh', g(0.35)], [1.50, 'click', g(0.6)], [1.62, 'chime', g(0.45)], [1.76, 'pop', g(0.3)], [2.30, 'swipe', g(0.45)],
    [2.70, 'click', g(0.4)], [2.82, 'key', g(0.5, { len: 0.5 })], [3.43, 'click', g(0.55)], [3.56, 'whoosh', g(0.4)],
    [4.06, 'hit', g(0.9)], [4.18, 'pop', g(0.35)], [4.32, 'whoosh', g(0.3)], [4.44, 'click', g(0.5)], [4.76, 'pop', g(0.3)],
    [5.62, 'whoosh', g(0.4)], [5.96, 'hit', g(0.5)], [6.10, 'cash', g(0.45)], [6.40, 'tick', g(0.35, { len: 1.0 })],
    [6.56, 'cash', g(0.4)], [6.96, 'cash', g(0.4)], [7.32, 'cash', g(0.4)], [7.72, 'hit', g(1.0)], [7.72, 'braam', g(0.7)],
    [7.74, 'glitch', g(0.45)], [7.86, 'cash', g(0.5)], [7.90, 'hit', g(0.6)], [8.16, 'pop', g(0.25)], [8.46, 'pop', g(0.3)],
    [8.82, 'whoosh', g(0.3)], [8.96, 'pop', g(0.35)], [9.10, 'chime', g(0.4)]]),
];
export default ALL;
