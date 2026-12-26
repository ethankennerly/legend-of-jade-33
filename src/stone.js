// One stone for every toy, light enough for an old tablet.
// A swatch says what a piece is carved from. bake() then cuts each rigid part as a single piece, with its colours held in the
// vertices, so the whole cast shares one material. Curves get only the facets their size needs.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
export const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---------- marble, painted once into a small tiling picture: r body, g veins, b grit ----------
const grain = (() => {
  const n = 128, d = new Uint8Array(n * n * 4), R = Array.from({ length: 4096 }, (_, i) => rnd(i + 3)), s = t => t * t * (3 - 2 * t);
  const v = (x, y, p, o) => { x = x / n * p; y = y / n * p; const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), r = (k, l) => R[(((k % p) + p) % p + (((l % p) + p) % p) * p + o * 97) % 4096]; return lerp(lerp(r(i, j), r(i + 1, j), a), lerp(r(i, j + 1), r(i + 1, j + 1), a), b); };
  for (let y = 0, q = 0; y < n; y++) for (let x = 0; x < n; x++, q += 4) {
    const w = 14 * v(x, y, 4, 1), m = .55 * v(x + w, y + w, 5, 2) + .3 * v(x, y + w, 11, 3) + .15 * v(x, y, 23, 4), f = .6 * v(x + 2 * w, y, 6, 5) + .4 * v(x, y + w, 13, 6);
    d[q] = 255 * ramp(m, .2, .8); d[q + 1] = 255 * Math.max(0, 1 - Math.abs(2 * f - 1)) ** 9; d[q + 2] = 255 * (.5 * v(x, y, 16, 7) + .5 * v(x, y, 32, 8)); d[q + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

// ---------- light, shared by everything ----------
export const LIGHT = { uSun: { value: new THREE.Color(1.3, 1.2, 1.0) }, uFill: { value: .2 }, uInner: { value: new THREE.Vector3(0, 2.9, 2.2) }, uInnerC: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uRaws: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uGrain: { value: grain } };
export const SUN = new THREE.Vector3(-3.8, 7.5, 4.2).normalize();

const VERT = `
attribute vec4 aCol, aDark, aFin; uniform float uRaws[8];
varying highp vec3 vW; varying vec3 vN, vP, vC, vD; varying vec4 vF; varying float vPart;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  vec3 size = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz)) + 1e-5;
  int part = int(aDark.a * 8. + .5); vPart = float(part);
  float raw = max(aFin.z, part > 0 ? uRaws[part] : 0.);
  vP = position * size; vC = aCol.rgb * aCol.rgb; vD = aDark.rgb * aDark.rgb; vF = vec4(aCol.a, aFin.x, aFin.y, raw);
  float rough = part > 1 ? raw * .055 : part > 0 ? raw * .025 : 0.;      // the face stays readable while rough
  vec3 p = position + normal * rough * (sin(vP.x * 17. + 1.) * sin(vP.y * 15.) + .7 * sin(vP.z * 19. + 2.)) / max(size.y, .25);
  vec4 w = m * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(m) * (normal / (size * size)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
precision mediump float;
uniform sampler2D uGrain; uniform vec3 uSun, uInnerC, uGlow; uniform float uFill; uniform highp vec3 uInner;
varying highp vec3 vW; varying vec3 vN, vP, vC, vD; varying vec4 vF; varying float vPart;
#ifdef TITLE
  uniform float uOpen, uCut, uEdge; uniform vec3 uPeek; uniform sampler2D uEng;
#endif
void main() {
  vec3 g = texture2D(uGrain, (vP.xy + vP.z * vec2(.73, .41)) * .3).rgb, N = normalize(vN);
  float gloss = vF.x, trans = vF.y, raw = vF.w;
  #ifdef COAT
    if (distance(vP, uPeek) + (g.b - .5) * .5 < uOpen || vP.y - uEdge + (g.b - .5) * .22 > 0.) discard;
  #endif
  #ifdef ROCK
    if (vP.y > uCut + (g.b - .5) * .4) discard;
    raw *= smoothstep(.12, .42, distance(vP, uPeek));
  #endif
  #ifdef ROCK
    if (!gl_FrontFacing) N = -N;
  #endif
  #ifndef TITLE
    if (raw > .01) N = normalize(mix(N, normalize(cross(dFdx(vW), dFdy(vW))), raw * .8));
  #endif
  vec3 body = mix(vD, vC, .31 + .5 * g.r) + vF.z * g.g * vec3(.18, .2, .185);
  body = mix(body, vec3(.21, .27, .15) * (.62 + .7 * g.b), raw * .62);
  #ifdef COAT
    body = mix(vec3(.011, .013, .011), vec3(.085, .1, .072), g.b * g.b); raw = 1.;
  #endif
  #ifdef ROCK
    if (gl_FrontFacing && vP.z > .55) {
      vec2 e = vec2(vP.x / 1.62 + .5, (vP.y + 1.1) / 2.2); float in1 = step(0., e.x) * step(e.x, 1.) * step(0., e.y) * step(e.y, 1.);
      float a = texture2D(uEng, e).r * in1, up = texture2D(uEng, e + vec2(.006, .006)).r * in1;
      body = mix(body, mix(vec3(.28, .15, .03), vec3(.95, .62, .13), smoothstep(.2, .9, up)), smoothstep(.35, .65, a));
    }
  #endif
  vec3 V = normalize(cameraPosition - vW), L = vec3(-.404, .798, .447), H = normalize(V + L), R = reflect(-V, N);
  float nv = clamp(dot(N, V), 0., 1.), rim = 1. - nv, shine = (1. - gloss) * (1. - raw); rim *= rim;
  vec3 c = body * (uSun * clamp(dot(N, L) * .86 + .14, 0., 1.) + mix(vec3(.17, .12, .1), vec3(.42, .43, .46), N.y * .5 + .5) + uFill * max(dot(N, vec3(.37, .37, .85)), 0.));
  c *= .74 + .26 * smoothstep(-.1, .5, vW.y);
  float lit = max(dot(N, H), 0.); lit *= lit; lit *= lit; lit *= lit; float sharp = lit * lit; sharp *= sharp; sharp *= sharp;
  c += shine * (uSun * (.75 * sharp + .07 * lit) + mix(vec3(.09, .055, .04), vec3(.95, .92, .86), smoothstep(-.15, .6, R.y)) * (.035 + .42 * rim * rim) + .3 * smoothstep(.95, .965, dot(R, vec3(.62, .5, .6))));
  c += vC * trans * (.25 + rim) * (1. - raw);
  if (vPart > .5) c += uGlow * (.35 + .9 * rim);
  vec3 q = uInner - vW; c += body * uInnerC * max(dot(N, normalize(q)), 0.) / (1. + dot(q, q) * .5);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(.4545)), 1.);
}`;
export const carve = (defines = {}, uniforms = {}, side = THREE.FrontSide) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines, uniforms: { ...LIGHT, ...uniforms }, side });
export const STONE = carve(), CLOTH = carve({}, {}, THREE.DoubleSide);

// Shadows are each figure's own outline, laid flat on the stand: true to every kick, at the price of a few flat triangles.
export const SHADE = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uFloor: { value: .006 } },
  stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  vertexShader: `uniform float uFloor; varying highp vec3 vS; void main() { mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    vec4 w = m * vec4(position, 1.); vS = vec3(w.x + w.y * .507, w.y, w.z - w.y * .56); gl_Position = projectionMatrix * viewMatrix * vec4(vS.x, uFloor, vS.z, 1.); }`,
  fragmentShader: `varying highp vec3 vS; void main() { if (vS.y < -.02 || dot(vS.xz, vS.xz) > 5.8) discard; gl_FragColor = vec4(.09, .035, .025, .36); }` });

// ---------- swatches ----------
export function stone(o) {
  const col = new THREE.Color(o.col);
  return { swatch: true, col, dark: o.dark ? new THREE.Color(o.dark) : col.clone().multiplyScalar(.55), gloss: o.gloss ?? .24, trans: o.trans ?? .22, vein: o.vein ?? .3, raw: o.raw ?? 0, part: o.part ?? 0 };
}
// One scholar's-desk palette: ink, rice paper, cinnabar, jade, celadon, slate and bronze.
export const S = {
  whiteJade: stone({ col: "#f3eedd", dark: "#d8d0b6", trans: .1, vein: .1 }),
  obsidian: stone({ col: "#26231f", dark: "#0d0b09", trans: .05, vein: .05, gloss: .16 }),
  carnelian: stone({ col: "#bd3420", dark: "#74170d", trans: .16, vein: .1 }),
  blush: stone({ col: "#dfb7a5", dark: "#bd8876", trans: .14, vein: .1 }),
  ochre: stone({ col: "#b58a4e", dark: "#7a5426", trans: .1 }),
  smoky: stone({ col: "#75604b", dark: "#35281d", trans: .06, vein: .1 }),
  bronze: stone({ col: "#c49a4a", dark: "#7f5a1e", trans: .12, vein: .1 }),
  onyx: stone({ col: "#24281f", dark: "#070907", trans: .05, gloss: .34 }),
  ember: stone({ col: "#f0c04a", dark: "#c97a1c", trans: .6, vein: 0 }),
  granite: stone({ col: "#8f948b", dark: "#666b64", trans: .02, gloss: .6 }),
  plaster: stone({ col: "#ece6d6", dark: "#d6cdb8", trans: .04, vein: .05, gloss: .7 }),
  celadon: stone({ col: "#93b3a4", dark: "#5a8071", trans: .12, vein: .15 }),
  slate: stone({ col: "#4f6663", dark: "#2a3a39", trans: .06, vein: .12 }),
  malachite: stone({ col: "#3d9464", dark: "#145238", trans: .15 }),
  water: stone({ col: "#c4e6db", dark: "#6fb5a6", trans: .3, vein: .2, gloss: .1 }),
  snow: stone({ col: "#fbfaf4", dark: "#dde5e1", trans: .2, vein: 0, gloss: .55 }),
  rosewood: stone({ col: "#4e2118", dark: "#260c08", trans: .02, vein: 0, gloss: .3 }),
  gold: stone({ col: "#d3a54a", dark: "#8f6a24", trans: .1, vein: 0, gloss: .2 }),
};
export const jade = (o = {}) => stone({ col: "#25a873", dark: "#07593a", trans: .2, vein: .28, ...o });

// ---------- shapes: facets by size, as a carver spends strokes ----------
const FACETS = [[.3, 24, 16], [.15, 15, 10], [.07, 11, 7], [.03, 8, 5], [0, 6, 4]].map(([r, a, b]) => [r, new THREE.SphereGeometry(1, a, b)]);
export const ball = { bySize: true };                                      // M() picks how finely to cut it
export const cube = new THREE.BoxGeometry(1, 1, 1);
const around = r => (r > .3 ? 18 : r > .12 ? 12 : r > .05 ? 8 : 6);
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, r > .09 ? 4 : 2, around(r));
export const cyl = (a, b, h, n = around(Math.max(a, b))) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = around(r)) => new THREE.ConeGeometry(r, h, Math.min(n, around(r)));
export const ring = (r, t, arc = 7) => new THREE.TorusGeometry(r, t, t > .03 ? 6 : 4, r > .3 ? 28 : r > .12 ? 18 : 12, Math.min(arc, 2 * Math.PI));
export const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n ?? around(Math.max(...pts.map(p => p[0]))) + 4);
export const tube = (pts, r, n = Math.max(5, pts.length + 2)) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, r > .06 ? 7 : r > .025 ? 5 : 4);
export function M(geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  if (geo.bySize) { const big = Array.isArray(s) ? Math.max(...s) : s; geo = FACETS.find(f => big >= f[0])[1]; }
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.rotation.set(...r); return m;
}
export const G = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
export const J = o => { o.userData.joint = true; return o; };             // a part that moves on its own

// ---------- baking ----------
export function tint(g, sw) {                                              // write a swatch into a shape's vertices
  const n = g.attributes.position.count, q = v => Math.round(255 * clamp(Math.sqrt(v))), fill = (name, v) => { const a = new Uint8Array(n * 4); for (let i = 0; i < a.length; i += 4) a.set(v, i); g.setAttribute(name, new THREE.BufferAttribute(a, 4, true)); };
  fill("aCol", [q(sw.col.r), q(sw.col.g), q(sw.col.b), 255 * sw.gloss]); fill("aDark", [q(sw.dark.r), q(sw.dark.g), q(sw.dark.b), Math.round(255 * sw.part / 8)]); fill("aFin", [255 * sw.trans, 255 * sw.vein, 255 * sw.raw, 0]); return g;
}
function dress(geo, sw, m) {
  const g = new THREE.BufferGeometry(), n = geo.attributes.position.count; g.setAttribute("position", geo.attributes.position.clone()); g.setAttribute("normal", geo.attributes.normal.clone());
  const idx = geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i);
  if (m) { g.applyMatrix4(m); if (m.determinant() < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; }
  g.setIndex(idx); return tint(g, sw);
}
export function bake(root, shadow = true) {                                // everything between one joint and the next becomes one piece
  root.updateWorldMatrix(true, true); const joints = []; root.traverse(o => { if (o === root || o.userData.joint) joints.push(o); });
  const jobs = joints.map(j => { const inv = j.matrixWorld.clone().invert(), list = [], walk = o => { if (o.isMesh && o.material.swatch) list.push([o, o === j ? null : inv.clone().multiply(o.matrixWorld)]); for (const c of o.children) if (!c.userData.joint) walk(c); }; walk(j); return [j, list]; });
  for (const [j, list] of jobs) {
    if (!list.length) continue; const g = mergeGeometries(list.map(([o, m]) => dress(o.geometry, o.material, m))); let mesh = j;
    for (const [o] of list) if (o !== j) o.removeFromParent();
    if (j.isMesh) { j.geometry = g; j.material = STONE; } else j.add(mesh = new THREE.Mesh(g, STONE));
    if (shadow) mesh.layers.enable(1);
  }
  return root;
}
// Many copies of one shape, drawn in one stroke. Each copy is moved through its stand-in in the list.
const crowds = [];
export function crowd(geo, sw, n, shadow = true) {
  const m = new THREE.InstancedMesh(dress(geo, sw), STONE, n); m.frustumCulled = false; if (shadow) m.layers.enable(1); m.list = Array.from({ length: n }, () => new THREE.Object3D()); crowds.push(m); return m;
}
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export function gather() { for (const m of crowds) { let o = m; while (o && o.visible) o = o.parent; if (o) continue; m.list.forEach((q, i) => { if (q.visible) { q.updateMatrix(); m.setMatrixAt(i, q.matrix); } else m.setMatrixAt(i, NONE); }); m.instanceMatrix.needsUpdate = true; } }
export const many = (geo, sw, n, shadow = true) => { const m = new THREE.InstancedMesh(dress(geo, sw), STONE, n); m.frustumCulled = false; if (shadow) m.layers.enable(1); return m; };

// Two-segment limb that reaches for a point.
const Y = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
export class Limb {
  constructor(mat, r1, r2, l1, l2, muscle = 0) {
    this.l1 = l1; this.l2 = l2;
    this.a = J(G(M(cap(r1, l1), mat))); this.b = J(G(M(cap(r2, l2), mat)));
    if (muscle) { this.a.add(M(ball, mat, [0, l1 * .08, r1 * .25], [r1 * 1.22 * muscle, l1 * .36, r1 * 1.2 * muscle]));
      this.b.add(M(ball, mat, [0, -l2 * .18, 0], [r2 * 1.25, l2 * .34, r2 * 1.25])); }
    this.o = G(this.a, this.b); this.end = new THREE.Vector3(); this.mid = new THREE.Vector3();
  }
  static seg(g, p, q) { g.position.copy(p).add(q).multiplyScalar(.5); g.quaternion.setFromUnitVectors(Y, v1.copy(q).sub(p).normalize()); }
  reach(from, to, pole) {
    const d = v1.copy(to).sub(from), L = clamp(d.length(), .12, this.l1 + this.l2 - .004); d.normalize();
    const x = (this.l1 ** 2 - this.l2 ** 2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, this.l1 ** 2 - x * x));
    v2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    this.end.copy(from).addScaledVector(d, L);
    this.mid.copy(from).addScaledVector(d, x).addScaledVector(v2, h);
    Limb.seg(this.a, from, this.mid); Limb.seg(this.b, this.mid, this.end);
  }
}
