from e1lib import sub
sub('scenes/s04.js', [
("pw = T3.cyl(0.95, 0.8, 5, T3.pbr(", "pw = T3.mesh(new THREE.CylinderGeometry(0.95, 0.8, 5, 40, 1, true), T3.pbr("),
("bs: 2, ds: 1 }), 40);", "bs: 2, ds: 1 }));"),
("const az = lerp(0.1, 2.75, E('power1.inOut')(slow)) - 0.35;", "const az = lerp(-0.55, 0.6, E('power1.inOut')(slow));"),
("const px = Math.sin(a) * 2.75, pz = -1.5 + Math.cos(a) * 6.4;", "const px = Math.sin(a) * 4.6, pz = -0.6 + Math.cos(a) * 6.6;"),
("lerp(lerp(66, 62, slow), 58, f)", "lerp(lerp(64, 56, slow), 58, f)"),
("lerp(lerp(1.7, 3.9, slow), 3.1, f)", "lerp(lerp(1.5, 3.7, slow), 3.1, f)"),
("lerp(3.5,", "lerp(3.75,"),
("pp[1] + 0.35 + Math.sin", "pp[1] + 0.1 + Math.sin"),
("pl2.intensity = inPit ? 16 : 0;", "pl2.intensity = inPit ? 5 : 0;"),
])
sub('scenes/s06.js', [
("D2.px(x, 'COUNTER', 540, 250, 14,", "D2.px(x, 'COUNTER', 540, 234, 13,"),
("[[4, 14], [9, 14], [4, 19], [9, 19], [2, 24], [7, 24], [12, 24]]", "[[4, 12], [9, 12], [4, 17], [9, 17], [2, 22], [7, 22], [12, 22], [4, 25], [9, 25]]"),
("(j + 4)", "(j + 2)"),
])
sub('scenes/s07.js', [
("T3.at(tab.g, 2.5, 4.05, -1.5);\n  tab.g.rotation.y = -0.5;", "T3.at(tab.g, 2.0, 4.05, -1.5);\n  tab.g.rotation.y = -0.32;"),
("p: [-0.6, 4.6, 8.6], l: [0.4, 4.3, -2.2], fov: 39", "p: [-0.2, 4.6, 9.2], l: [0.55, 4.3, -2.2], fov: 41"),
("p: [0.2, 4.4, 7.4], l: [0.75, 4.3, -2], fov: 38", "p: [0.5, 4.4, 8.2], l: [0.95, 4.3, -2], fov: 39"),
("p: [-0.2, 4.5, 9.4], l: [0.35, 4.3, -2]", "p: [0.1, 4.5, 9.8], l: [0.5, 4.3, -2]"),
("p: [-0.6, 4.7, 9.8], l: [0.25, 4.2, -2]", "p: [-0.2, 4.7, 10.2], l: [0.45, 4.2, -2]"),
])
sub('scenes/s08.js', [("160 + Y * 0.95", "160 + Y * 1.2")])
