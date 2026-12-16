// fod02 — Har Business · Food · "Verma ji ki Shukravaar raat". User-voiced Bunty v4 take, 102.19 s.
// THE IDEA: one paper order slip — the PARCHI — is the hero of the film. It is born under a pen, dropped in a corridor, lost, replaced,
// and in the last line it stops falling. Around it the film never stays in one world for more than five seconds: every line of the
// script is told in the material that line deserves (a bill spike, a hydraulic press, a puppet theatre, a marble run, truck art, Warli,
// a banknote engraving…). Nothing here is reused from grc03's scenes; only its renderer.
export const D = 104.8, VOICE = 102.191;
// id, start, end, caption style, caption centre y, transition INTO the scene
export const scenes = [
  ['s01', 0.00, 2.02, 'photo', 1690, null],            // photoreal · the bill spike
  ['s02', 2.02, 3.80, 'neon', 1690, 'stab'],           // night dhaba · the dive
  ['s03', 3.80, 5.22, 'photo', 1690, 'page'],           // macro · the pen
  ['s04', 5.22, 8.32, 'stick', 1600, 'swing'],         // stickman 3D · the run, bullet time, the drain
  ['s05', 8.32, 12.02, 'toy', 1690, 'cubes'],          // blocky · table 4, forty minutes
  ['s06', 12.02, 13.46, 'pixel', 1650, 'pixels'],      // pixel arcade · the queue is the snake
  ['s07', 13.46, 15.86, 'noir', 1690, 'poweroff'],     // mannequin noir · the tablet in the corner
  ['s08', 15.86, 18.14, 'stage', 1735, 'curtain'],     // kathputli theatre · who holds the strings
  ['s09', 18.14, 20.96, 'ink', 1700, 'inkflood'],      // ink story · the sentence bounces off the moustache
  ['s10', 20.96, 24.98, 'ink', 1735, null],            // ink story · ek aur tablet?
  ['s11', 24.98, 28.46, 'hazard', 1700, 'jaws'],       // hydraulic press · app vs system
  ['s12', 28.46, 31.30, 'clean', 1805, 'qr'],          // product film · the QR comes apart
  ['s13', 31.30, 35.58, 'photo', 1735, 'ember'],       // photoreal kitchen · screen, timer, parchi to dust
  ['s14', 35.58, 39.22, 'pixel', 1690, 'pixels'],      // pixel cutaway · two pipes, one machine
  ['s15', 39.22, 40.62, 'clean', 1800, 'fold'],        // origami · the bill flies to WhatsApp
  ['s16', 40.62, 44.22, 'photo', 1735, 'sizzle'],      // paneer macro → a wall of shutters
  ['s17', 44.22, 48.24, 'holo', 1735, 'lights'],       // night hologram · the dish podium
  ['s18', 48.24, 50.84, 'toy', 1735, 'pop'],           // toy comedy · the freeloader
  ['s19', 50.84, 52.56, 'bass', 1690, 'spiral'],       // cut-paper vertigo · the twist
  ['s20', 52.56, 56.60, 'clean', 1735, 'iris'],        // marble run · four lanes, one screen
  ['s21', 56.60, 61.18, 'clay', 1735, 'clay'],         // claymation · he just cooks
  ['s22', 61.18, 64.90, 'truck', 1735, 'truck'],       // truck art · choose your rider
  ['s23', 64.90, 69.02, 'type', 1735, 'flashbulb'],    // evidence board · who are they
  ['s24', 69.02, 73.12, 'toy', 1735, 'cubes'],         // blocky · rooftop to rooftop
  ['s25', 73.12, 75.16, 'forge', 1735, 'sparks'],      // the forge · hum banate hain
  ['s26', 75.16, 80.58, 'clean', 1790, 'whip'],        // studio · five real devices
  ['s27', 80.58, 82.92, 'clean', 1735, null],          // paint · aapke brand mein
  ['s28', 82.92, 85.52, 'engrave', 1735, 'engrave'],   // banknote engraving · lakhon mein
  ['s29', 85.52, 90.06, 'none', 1735, 'blackout'],     // THE DROP · the bill prints the price
  ['s30', 90.06, 93.44, 'gold', 1735, 'flash'],        // brass tokens · pehle pachaas
  ['s31', 93.44, 96.40, 'warli', 1735, 'mud'],         // Warli wall · judna
  ['s32', 96.40, 99.46, 'stick', 1700, 'swing'],       // the corridor again · ab girti nahi
  ['s33', 99.46, 104.80, 'none', 1790, 'stab'],        // the real profile · PARCHI
];
export const key = /shukravaar|nau|verma|parchi|bhaag|gir|chaar|chaalees|minute|bill|line|tablet|ting|online|kisi|mere|app|beta|aur\?|do|system|Q-R|scan|seedha|timer|gayab|P-O-S|dine|takeaway|whatsapp|paneer|tap|band|raat|kamaati|jagah|gherti|twist|wahi|alag|restaurant|rider|apne|naye|kiske|pehle|khud|sharma|poora|customer|delivery|website|dashboard|brand|customised|lakhon|paanch|hazaar|pachaas|judta|girti|PARCHI/i;
