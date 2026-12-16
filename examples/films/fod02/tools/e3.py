from e1lib import sub
sub('scenes/s04.js', [
("{ size: 0.66, depth: 0.2", "{ size: 0.54, depth: 0.17"),
("a = az + (i - 2.5) * 0.5 + lerp(0.7, -0.5, slow)", "a = az + (i - 2.5) * 0.4 + lerp(0.35, -0.35, slow)"),
("pl2.intensity = inPit ? 5 : 0;", "pl2.intensity = inPit ? lerp(0.4, 5, K(lt, PIT + 0.16, PIT + 0.34)) : 0;"),
("st.cam.lookAt(lerp(0.3,", "st.cam.lookAt(lerp(0.45,"),
])
sub('scenes/s07.js', [
("t1 = mk(0.8), t2 = mk(1.1)", "t1 = mk(0.78), t2 = mk(0.98)"),
("[t2, b, 0.2, 1.9, 1.9, -0.08]", "[t2, b, 0.1, 1.95, 1.5, -0.08]"),
])
sub('scenes/s09.js', [
("""      shape(x, [[96, -120], [60, -300], [100, -420], [180, -430], [222, -320], [210, -120]], SK, L, 13);
      shape(x, [[112, -350], [118, -416], [165, -420], [184, -356], [148, -330]], '#ffe1cf', L, 8);
""", """      // the index comes straight at the lens: a fingertip as big as a plate
      shape(x, [[60, -210], [190, -210], [240, -60], [210, 60], [60, 70], [20, -60]], '#ffa479', L, 13);
      const tip = 1 + Math.sin(lt * 11) * 0.05;
      x.save();
      x.translate(130, 10);
      x.scale(tip, tip);
      shape(x, [[0, -128], [104, -92], [132, 10], [92, 112], [0, 140], [-92, 112], [-132, 10], [-104, -92]], SK, L, 15);
      shape(x, [[60, 120], [116, 20], [120, -50], [70, -96], [96, 0]], SH, null);
      [34, 62, 90].forEach((d) => { x.beginPath(); x.ellipse(-10, 20, d * 0.62, d * 0.8, 0.2, 0.5, 5.6); x.lineWidth = 6; x.strokeStyle = 'rgba(160,60,40,.55)'; x.stroke(); });
      x.restore();
"""),
("x.translate(560, lerp(2300, 1500, f));", "x.translate(540, lerp(2300, 1490, f));"),
])
sub('scenes/s11.js', [
("{ size: 1.0, depth: 0.22, bevel: 0.03", "{ size: 0.8, depth: 0.22, bevel: 0.026"),
("gl = F2.point(S, 0x2cff9a, 0, 12, 0, 3.0, 3.4)", "gl = F2.point(S, 0x2cff9a, 0, 16, 0, 1.2, 6.5)"),
("{ t: 2.2, p: [-2.4, 2.8, 12.2], l: [0, 3.8, 0], fov: 44", "{ t: 2.2, p: [-2.2, 2.8, 13.6], l: [0, 3.8, 0], fov: 46"),
("{ t: 2.52, p: [-1.4, 2.6, 11.4], l: [0, 3.6, 0], fov: 42", "{ t: 2.52, p: [-1.2, 2.7, 12.8], l: [0, 3.7, 0], fov: 45"),
("{ t: 2.7, p: [-0.4, 2.2, 13.2], l: [0, 4.2, 0], fov: 47", "{ t: 2.7, p: [-0.4, 2.4, 14.4], l: [0, 4.3, 0], fov: 49"),
("{ t: 3.48, p: [1.2, 2.0, 11.4], l: [0, 3.9, 0], fov: 45", "{ t: 3.48, p: [1.0, 2.3, 13.2], l: [0, 4.0, 0], fov: 46"),
])
sub('build.mjs', [("'f2-kit.js'", "'f2-kit.js', 'f2-kit2.js'")])
