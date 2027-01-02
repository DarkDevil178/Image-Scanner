// The look: procedural textures (01 noise -> 02 normal maps -> 03 roughness maps), light helpers, the volumetric shaft
// (10), water caustics (08), Fresnel rim (09), translucent (06 subsurface) materials, and the cut-out character card.
import * as THREE from 'three';
// ---------- 01 procedural noise ----------
function hash(x, y, s) { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, s = 0, oct = 5) { let f = 0, a = .5, fr = 1; for (let i = 0; i < oct; i++) { f += a * vnoise(x * fr, y * fr, s + i * 13); fr *= 2; a *= .5; } return f; }
const cache = {};
// builds colour, height -> 02 normal map, and 03 roughness map from one function f(u,v) -> {c:[r,g,b], h, r}
export function procTex(key, size, f, repeat = [1, 1]) {
  if (cache[key]) return cache[key];
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const cc = mk(), hc = new Float32Array(size * size), rc = mk(), nc = mk();
  const cx = cc.getContext('2d'), rx = rc.getContext('2d'), nx = nc.getContext('2d');
  const ci = cx.createImageData(size, size), ri = rx.createImageData(size, size), ni = nx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const o = f(x / size, y / size), i = (y * size + x) * 4;
    ci.data[i] = o.c[0]; ci.data[i + 1] = o.c[1]; ci.data[i + 2] = o.c[2]; ci.data[i + 3] = 255; hc[y * size + x] = o.h;
    const r = Math.max(0, Math.min(255, o.r * 255)); ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = r; ri.data[i + 3] = 255; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {   // Sobel on the height: the normal map
    const g = (xx, yy) => hc[((yy + size) % size) * size + ((xx + size) % size)];
    const dx = (g(x + 1, y - 1) + 2 * g(x + 1, y) + g(x + 1, y + 1)) - (g(x - 1, y - 1) + 2 * g(x - 1, y) + g(x - 1, y + 1));
    const dy = (g(x - 1, y + 1) + 2 * g(x, y + 1) + g(x + 1, y + 1)) - (g(x - 1, y - 1) + 2 * g(x, y - 1) + g(x + 1, y - 1));
    let nx_ = -dx * 2.2, ny_ = -dy * 2.2, nz = 1; const l = Math.hypot(nx_, ny_, nz); const i = (y * size + x) * 4;
    ni.data[i] = (nx_ / l * .5 + .5) * 255; ni.data[i + 1] = (ny_ / l * .5 + .5) * 255; ni.data[i + 2] = (nz / l * .5 + .5) * 255; ni.data[i + 3] = 255; }
  cx.putImageData(ci, 0, 0); rx.putImageData(ri, 0, 0); nx.putImageData(ni, 0, 0);
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return (cache[key] = { map: T(cc, true), normalMap: T(nc), roughnessMap: T(rc) });
}
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const TEX = {
  wood: (rep = [3, 3], tint = [120, 82, 52]) => procTex('wood' + tint, 512, (u, v) => {   // planks: grain along u, seams every 1/5 of v
    const plank = Math.floor(v * 5), pv = v * 5 - plank, off = hash(plank, 1, 3), g = fbm(u * 3 + off * 7, pv * 0.6 + plank, 2, 4), rings = Math.sin((u * 18 + g * 6 + off * 20)) * .5 + .5;
    const seam = pv < .025 || pv > .975 ? 1 : 0, k = .55 + .3 * rings + .2 * (off - .5);
    return { c: seam ? [40, 26, 18] : mixc(tint.map((x) => x * .55), tint.map((x) => Math.min(255, x * 1.25)), k), h: seam ? 0 : .5 + rings * .12 + g * .2, r: seam ? .9 : .38 + .3 * g }; }, rep),
  plaster: (tint = [150, 158, 170], rep = [2, 2]) => procTex('plaster' + tint, 512, (u, v) => { const n = fbm(u * 8, v * 8, 5, 6); return { c: tint.map((x) => x * (.9 + .16 * n)), h: n, r: .85 + .1 * n }; }, rep),
  tiles: (rep = [4, 4], a = [70, 72, 78], b = [52, 54, 60]) => procTex('tiles' + a, 512, (u, v) => { const tu = u * 4 % 1, tv = v * 4 % 1, grout = tu < .03 || tv < .03; const n = fbm(u * 20, v * 20, 9, 4), chk = (Math.floor(u * 4) + Math.floor(v * 4)) % 2;
    return { c: grout ? [30, 30, 32] : (chk ? a : b).map((x) => x * (.94 + .1 * n)), h: grout ? 0 : .6 + .05 * n, r: grout ? .95 : .12 + .15 * n }; }, rep),
  fabric: (tint = [210, 214, 222], rep = [6, 6]) => procTex('fabric' + tint, 256, (u, v) => { const w = (Math.sin(u * 256 * Math.PI) * Math.sin(v * 256 * Math.PI)) * .5 + .5, n = fbm(u * 6, v * 6, 4, 4); return { c: tint.map((x) => x * (.86 + .12 * w + .06 * n)), h: w * .3 + n * .2, r: .95 }; }, rep),
  siding: (rep = [1, 6]) => procTex('siding', 512, (u, v) => { const b = v * 8 % 1, n = fbm(u * 10, v * 30, 7, 4); return { c: [196, 192, 182].map((x) => x * (b < .1 ? .7 : .95 + .08 * n)), h: b < .1 ? 0 : b * .4, r: .7 }; }, rep),
  leather: (tint = [40, 40, 44]) => procTex('leather' + tint, 256, (u, v) => { const n = fbm(u * 30, v * 30, 11, 5); return { c: tint.map((x) => x * (.9 + .2 * n)), h: n * .5, r: .45 + .3 * n }; }, [2, 2]),
};
export function pbr(tex, o = {}) { return new THREE.MeshStandardMaterial({ ...tex, roughness: 1, metalness: 0, ...o }); }
// ---------- 09 Fresnel rim on any standard material ----------
export function addRim(mat, color = '#9fc4ff', power = 3, strength = .6) {
  mat.onBeforeCompile = (sh) => { sh.uniforms.rimC = { value: new THREE.Color(color) }; sh.uniforms.rimP = { value: power }; sh.uniforms.rimS = { value: strength };
    sh.fragmentShader = 'uniform vec3 rimC; uniform float rimP; uniform float rimS;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), rimP); totalEmissiveRadiance += rimC * fres * rimS;'); };
  return mat;
}
// ---------- 06 subsurface: thin translucent materials (lampshade, curtains, the duvet edge) ----------
export function translucent(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: .7, transmission: .55, thickness: .6, attenuationColor: new THREE.Color(color), attenuationDistance: .4, sheen: .6, sheenColor: new THREE.Color(color), side: THREE.DoubleSide, ...o }); }
// ---------- 10 volumetric light shaft: a noise-filled frustum, additive, soft at the edges ----------
export function shaft(color, opacity = .22) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(color) }, op: { value: opacity } },
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 col; uniform float op; varying vec2 vUv; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float edge = smoothstep(0.0,0.35,vUv.x)*smoothstep(1.0,0.65,vUv.x); float fall = mix(1.0, 0.25, vUv.y);
        float dust = n(vP.xz*6.0 + vec2(t*0.08, t*0.05)) * 0.6 + n(vP.xy*14.0 - t*0.1) * 0.4;
        gl_FragColor = vec4(col * op * edge * fall * (0.65 + 0.7*dust), 1.0); }` });
}
// ---------- 08 water caustics: a moving light pattern, added onto a surface ----------
export function caustics(color = '#bfe6ff', strength = .9) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(color) }, s: { value: strength } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform vec3 col; uniform float s; varying vec2 vUv;
      float c(vec2 p){ vec2 i = p; float k = 0.0; for (int n = 0; n < 4; n++) { float tt = t*0.6*(1.0-3.5/float(n+1)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); k += 1.0/length(vec2(p.x/(sin(i.x+tt)/0.005), p.y/(cos(i.y+tt)/0.005))); }
        k /= 4.0; k = 1.17 - pow(k, 1.4); return pow(abs(k), 8.0); }
      void main(){ vec2 p = (vUv - 0.5) * 6.0; float m = smoothstep(0.5, 0.15, length(vUv - 0.5)); gl_FragColor = vec4(col * clamp(c(p),0.0,1.0) * s * m, 1.0); }` });
}
// ---------- the cut-out character card: lit by the room, self-lit enough to stay flat, a Fresnel-style rim on its edge ----------
export function cardMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: 1, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: .42, side: THREE.DoubleSide });
  m.userData.rim = { value: new THREE.Color('#8fb3ff') }; m.userData.rimDir = { value: new THREE.Vector2(1, 0) }; m.userData.rimS = { value: .9 };
  m.onBeforeCompile = (sh) => { sh.uniforms.rimC = m.userData.rim; sh.uniforms.rimDir = m.userData.rimDir; sh.uniforms.rimS = m.userData.rimS;
    sh.fragmentShader = 'uniform vec3 rimC; uniform vec2 rimDir; uniform float rimS;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float aHere = texture2D(map, vMapUv).a; float aOut = texture2D(map, vMapUv + rimDir * 0.012).a;
       totalEmissiveRadiance += rimC * rimS * aHere * (1.0 - aOut);`); };
  return m;
}
export function cardDepth(tex) { return new THREE.MeshDepthMaterial({ map: tex, alphaTest: .5, depthPacking: THREE.RGBADepthPacking }); }
// rounded box helper
export function rbox(w, h, d, r, mat) { const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4); const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r, c = new THREE.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
    const dlt = v.clone().sub(c); if (dlt.length() > 0) { dlt.setLength(r); v.copy(c).add(dlt); } p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
export function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.canvas = c; return t; }
