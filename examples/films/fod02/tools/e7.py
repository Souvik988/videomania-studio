from e1lib import sub
sub('scenes/s24.js', [
("T3.at(SM.g, 1.0 + ex * 0.5,", "T3.at(SM.g, 1.55 + ex * 0.4,"),
("* (sc ? 0.5 : 0.18), 1.2);", "* (sc ? 0.5 : 0.18), -0.2);"),
("T3.at(fc, 2.45 + ex * 1.4,", "T3.at(fc, 3.0 + ex * 1.2,"),
("-0.9 + ex * 4.6);", "-1.6 + ex * 5.4);"),
("p: [4.4, RY + 4.2, 15.4], l: [0.4, RY + 2.1, 0]", "p: [-3.4, RY + 4.0, 15.0], l: [0.25, RY + 2.1, 0]"),
("p: [1.6, RY + 3.2, 15.8], l: [0.35, RY + 2.1, 0]", "p: [-1.6, RY + 3.2, 16.0], l: [0.3, RY + 2.1, 0]"),
("p: [-1.4, RY + 2.8, 13.6], l: [0.1, RY + 2.1, 0]", "p: [-2.4, RY + 2.8, 13.4], l: [-0.1, RY + 2.1, 0]"),
])
sub('scenes/s25.js', [
("clamp(1 - (q - 0.12) / 0.5)", "clamp(1 - (q - 0.08) / 0.26)"),
("lerp(0, 2 * PI, K(lt, UP - 0.08, 2.04, 'power2.out'))", "lerp(-2 * PI, -0.22, K(lt, UP - 0.08, 1.9, 'power3.out'))"),
("lerp(1.0 + glow * 1.3 + Math.sin(lt * 30) * 0.06, 0.5, cool)", "lerp(1.0 + glow * 1.3 + Math.sin(lt * 30) * 0.06, 0.8, cool)"),
])
sub('scenes/s29.js', [
("top.intensity = on * 900 * fk", "top.intensity = on * 170 * fk"),
("kl.intensity = on * 1.1 * fk", "kl.intensity = on * 0.62 * fk"),
("emissiveIntensity: 0.1 }", "emissiveIntensity: 0.06 }"),
("S.environmentIntensity = 0.03 + on * 0.32", "S.environmentIntensity = 0.03 + on * 0.36"),
("slotL.intensity = printing ? 44", "slotL.intensity = printing ? 12"),
("* 10) * 60 *", "* 10) * 20 *"),
])
sub('scenes/s31.js', [
("WAR.hut(x, 1020, 1540", "WAR.hut(x, 985, 1540"),
("x.fillRect(820, 1010, 400, 96); F2.txt(x, 'RESTAURANT', 1020, 1060", "x.fillRect(785, 1010, 400, 96); F2.txt(x, 'RESTAURANT', 985, 1060"),
("p: [3.4, -3.4, 7.0], l: [0.9, -2.8, 0]", "p: [3.4, -3.4, 10.0], l: [1.3, -2.4, 0]"),
("p: [0.4, -1.8, 14.0], l: [0, -1.2, 0]", "p: [0.6, -1.8, 17.2], l: [0.2, -0.9, 0]"),
("p: [-0.9, -2.2, 12.2], l: [-0.2, -1.8, 0]", "p: [-0.4, -2.2, 15.8], l: [0.15, -1.4, 0]"),
("p: [-0.4, -1.4, 13.2], l: [0, -1.0, 0]", "p: [-0.2, -1.4, 15.6], l: [0.1, -0.8, 0]"),
("word.scale.setScalar(0.92)", "word.scale.setScalar(0.74)"),
])
sub('scenes/s32.js', [
("emissiveIntensity = lk * 0.9", "emissiveIntensity = lk * 0.22"),
("lt < STOP ? 0.22 : L * 0.5", "lt < STOP ? 0.16 : L * 0.2"),
("PL.intensity = lt < STOP ? 0 : lt < IN ? 26", "PL.intensity = lt < STOP ? 0 : lt < IN ? 7"),
("(lt > IN ? 0.9 : 0)", "(lt > IN ? 0.45 : 0)"),
("i % 5 ? 0x6dffb4 : 0xffd98a, 1.3)", "i % 5 ? 0x6dffb4 : 0xffd98a, 0.8)"),
])
sub('scenes/s33.js', [
("END = 3.08", "END = 3.3"),
("  S.add(spike);\n", ""),
("  spike.visible = su > 0;\n    T3.at(spike, 0, lerp(-12, 0.7, su), -0.6);", "  if (su > 0) { const y = lerp(2100, 96, su), sg = a.createLinearGradient(518, 0, 562, 0); sg.addColorStop(0, '#5c6470'); sg.addColorStop(0.35, '#ffffff'); sg.addColorStop(0.6, '#aab2be'); sg.addColorStop(1, '#3a404a'); a.fillStyle = sg; a.beginPath(); a.moveTo(540, y); a.lineTo(562, y + 190); a.lineTo(564, 2000); a.lineTo(516, 2000); a.lineTo(518, y + 190); a.fill(); }"),
("const cx = (i - 2.5) * 0.86", "const cx = (i - 2.5) * 0.73"),
("o.scale.setScalar(0.92 * (1 + sl * 0.14)", "o.scale.setScalar(0.75 * (1 + sl * 0.14)"),
])
