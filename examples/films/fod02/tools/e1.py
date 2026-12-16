def sub(p, L):
    s = open(p, encoding='utf8').read()
    for a, b in L:
        assert a in s, (p, a[:80])
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s)

sub('scenes/s02.js', [
("  fl[0].scale.set(0.5 + hold * 0.6, 0.3 + hold * 0.95, 1);", "  fl[0].scale.set(0.5 + hold * 0.4, 0.3 + hold * 0.8, 1);"),
("    gas.forEach((g, i)", "    // every flame stands on the rim of the pan, never in front of it\n    fl.forEach((f, i) => { f.position.y = 3.0 + ([7, 5.6, 9][i] * f.scale.y) / 2; });\n    gas.forEach((g, i)"),
("fl[0].set(lt * 1.2, 0.35 + hold * 0.75)", "fl[0].set(lt * 1.2, 0.35 + hold * 0.4)"),
("fl[1].set(lt * 1.4 + 4, 0.3 + hold * 0.7)", "fl[1].set(lt * 1.4 + 4, 0.3 + hold * 0.25)"),
("fl[2].set(lt * 1.1 + 9, hold * 0.8)", "fl[2].set(lt * 1.1 + 9, hold * 0.45)"),
("{ t: 1.3, p: [0.5, 4.6, -2.6], l: [0, 4.4, -8], fov: 62", "{ t: 1.3, p: [0.5, 5.2, -1.4], l: [0, 4.4, -8], fov: 66"),
("{ t: 1.78, p: [-0.3, 4.9, -3.2], l: [0, 5.0, -8], fov: 54", "{ t: 1.78, p: [-0.3, 5.6, -2.4], l: [0, 4.6, -8], fov: 60"),
])
sub('scenes/s04.js', [
("T3.pbr(0xdfe3e8, { m: 0.8, r: 0.25 }), 30)", "T3.pbr(0xeef1f4, { r: 0.22, cc: 0.8 }), 30)"),
("SNAP = 2.08, PIT = 2.6;", "SNAP = 1.94, PIT = 2.4;"),
("size: 0.92, depth: 0.26", "size: 0.66, depth: 0.2"),
("a = -0.9 - (i - 2.5) * 0.46 + slow * 2.5 + 0.8, bl = lt > SNAP ? (lt - SNAP) * 24 : 0, rr = 1.75 + bl;", "a = az + (i - 2.5) * 0.5 + lerp(0.7, -0.5, slow), bl = lt > SNAP ? (lt - SNAP) * 24 : 0, rr = 1.35 + bl;"),
("q.position.set(pp[0] + Math.sin(-a) * -rr, pp[1] - 0.15 + Math.sin(a * 2 + slow * 3) * 0.2, pp[2] + Math.cos(a) * rr);", "q.position.set(pp[0] + Math.sin(a) * rr, pp[1] + 0.35 + Math.sin((a - az) * 2 + slow * 3) * 0.12, pp[2] + Math.cos(a) * rr);"),
("    // ------------------------------------------------ the word walks", "    const az = lerp(0.1, 2.75, E('power1.inOut')(slow)) - 0.35; // camera azimuth around him\n    // ------------------------------------------------ the word walks"),
("const a = lerp(0.35, 2.9, E('power1.inOut')(slow)), f", "const a = az, f"),
("const px = Math.sin(a) * 6.2, pz = -1.6 + Math.cos(a) * 6.2;", "const px = Math.sin(a) * 2.75, pz = -1.5 + Math.cos(a) * 6.4;"),
("lerp(lerp(60, 50, slow), 58, f)", "lerp(lerp(66, 62, slow), 58, f)"),
("lerp(lerp(1.5, 3.6, slow), 3.1, f)", "lerp(lerp(1.7, 3.9, slow), 3.1, f)"),
("st.cam.lookAt(lerp(0.2, pp[0] * 0.6, f), lerp(3.1,", "st.cam.lookAt(lerp(0.3, pp[0] * 0.6, f), lerp(3.5,"),
("pp = [Math.sin(q * 5) * 0.14 - 0.1, lerp(0.3, -3.6, q ** 1.5), DZ + 0.16];", "pp = [Math.sin(q * 5) * 0.14 - 0.3, lerp(0.1, -4.6, q), DZ + 0.3];"),
("clamp((lt - PIT) / 0.5);", "clamp((lt - PIT) / 0.34);"),
("K(lt, PIT + 0.08, PIT + 0.3, 'back.out(1.5)')", "K(lt, PIT + 0.06, PIT + 0.26, 'back.out(1.5)')"),
("  pit.visible = false;\n", "  pit.visible = false;\n  const pl2 = F2.point(S, 0xffe0b0, 0, 12, 0, -1.6, DZ + 0.3);\n"),
("    pit.visible = inPit;\n", "    pit.visible = inPit;\n    pl2.intensity = inPit ? 16 : 0;\n"),
("lerp(4.5, 1.15, q)", "lerp(4.5, 0.85, q)"),
("rgba(0,0,0,.92)", "rgba(0,0,0,.75)"),
])
sub('scenes/s05.js', [
("{ size: 3.6, depth: 1.5, bevel: 0.12", "{ size: 2.9, depth: 1.3, bevel: 0.1"),
("{ size: 1.22, depth: 0.7, bevel: 0.06", "{ size: 0.92, depth: 0.6, bevel: 0.05"),
("Math.max(0, 5.2 * t - 9.8 * t * t)", "Math.max(0, 17 * t - 15.5 * t * t)"),
("T3.knit(i === 1 ? 0xbfb6a8 : 0x3a2c24)", "T3.knit([0x8a5a35, 0xd8d0c4, 0xb9703a, 0xeeeae2][i])"),
("lerp(19, 2.1, f)", "lerp(19, 1.55, f)"), ("lerp(17, 4.62, m), 1.7", "lerp(17, 3.72, m), 1.9"),
("{ t: 0, p: [3.4, 4.4, 15.5], l: [0, 3.6, 0], fov: 40", "{ t: 0, p: [3.4, 5.4, 19.5], l: [0, 4.2, 0], fov: 40"),
("p: [2.2, 5.2, 13.8], l: [0, 3.9, 0], fov: 38", "p: [2.2, 6.2, 17.5], l: [0, 4.4, 0], fov: 38"),
("p: [0.4, 5.4, 13.2], l: [0, 4.5, 0], fov: 38", "p: [0.4, 6.4, 16.8], l: [0, 4.9, 0], fov: 38"),
("p: [-2.6, 5.8, 12.4], l: [0, 5.2, 0], fov: 40", "p: [-2.6, 6.8, 16], l: [0, 5.3, 0], fov: 40"),
("p: [-1.2, 3.4, 16.5], l: [0, 4.6, 0], fov: 42", "p: [-1.2, 3.6, 18.5], l: [0, 4.5, 0], fov: 42"),
("p: [1.8, 3.6, 15.2], l: [0, 4.2, 0], fov: 39", "p: [1.8, 3.8, 17.4], l: [0, 4.1, 0], fov: 39"),
])
print('ok')
