from e1lib import sub
sub('assets/js/f2-core.js', [("""    m.renderOrder = 20;
    m.face = (cam, i, x, y, z, s, hex, k = 1) => { m.putQ(i, x, y, z, cam.quaternion, s); m.col(i, hex, k); };""",
"""    m.renderOrder = 20;
    if (add) { m.face = (cam, i, x, y, z, s, hex, k = 1) => { m.putQ(i, x, y, z, cam.quaternion, s); m.col(i, hex, k); }; return m; }
    // smoke that covers: k is real per-puff opacity, never black
    const ia = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1);
    m.geometry.setAttribute('ia', ia);
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nattribute float ia; varying float vIa;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvIa = ia;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying float vIa;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vIa;\\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'f2puff-alpha';
    m.face = (cam, i, x, y, z, s, hex, k = 1) => { if (k <= 0.004) { m.hide(i); return; } m.putQ(i, x, y, z, cam.quaternion, s); m.col(i, hex, 1); ia.array[i] = Math.min(1, k); ia.needsUpdate = true; };""")])
sub('scenes/s31.js', [("lerp(5.6, 2.62, k)", "lerp(5.6, 2.46, k)")])
