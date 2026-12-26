// One carved-stone material for every toy. "raw" goes from 1 (rough, chiselled) to 0 (polished).
import * as THREE from "three";

const NOISE = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .55*vnoise(p)+.3*vnoise(p*2.1+7.)+.15*vnoise(p*4.3+3.); }
varying vec3 vStone;`;
const UNI = `uniform float uRaw,uAmp,uScale,uSeed,uTrans,uVein; uniform vec3 uCol,uDark,uCrust,uGlow;`;
const BOULDER = `uniform float uOpen,uCut,uEdge; uniform vec3 uPeek; uniform sampler2D uEng; uniform vec4 uPlanes[36]; varying float vTop;
float moldAt(vec3 p){ float n = vnoise(p*4.5)-.5; return min(smoothstep(uOpen-.07,uOpen+.07,distance(p,uPeek)+n*.42), smoothstep(-.05,.05,uEdge-p.y+n*.16)); }`;

let seed = 0;
export function stone(o) {
  const m = new THREE.MeshPhysicalMaterial({
    roughness: o.gloss ?? .24, clearcoat: o.coat ?? .55, clearcoatRoughness: .18, side: o.side ?? THREE.FrontSide,
    transparent: !!o.alpha, opacity: o.alpha ?? 1 });
  const col = new THREE.Color(o.col);
  m.u = {
    uRaw: { value: o.raw ?? 0 }, uAmp: { value: o.amp ?? 0 }, uScale: { value: (o.scale ?? 2.2) * .6 }, uSeed: { value: ++seed * 3.7 },
    uTrans: { value: o.trans ?? .22 }, uVein: { value: o.vein ?? .3 },
    uCol: { value: col }, uDark: { value: new THREE.Color(o.dark ?? col.clone().multiplyScalar(.55)) },
    uCrust: { value: new THREE.Color(o.crust ?? "#7d8a68") }, uGlow: { value: new THREE.Color(0) }, ...(o.uniforms || {}) };
  const B = !!o.boulder;
  m.customProgramCacheKey = () => (B ? "boulder" : "stone");
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.u);
    const head = NOISE + UNI + (B ? BOULDER : "") + "\n";
    sh.vertexShader = head + sh.vertexShader.replace("#include <begin_vertex>", `
      vec3 transformed = position;
      ${B ? 'vStone = position;' : 'vec3 size = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); vStone = position * size;'}
      ${B ? `float md = moldAt(position);
        transformed += normalize(position) * md * (.03 + .1*vnoise(position*6.));
        float cut = uCut + (vnoise(position*4.)-.5)*.34;
        vTop = step(cut, transformed.y); transformed.y = min(transformed.y, cut);`
      : `transformed += normal * (vnoise(vStone*7.+uSeed)-.42) * uRaw * uAmp / max(size.y, .25);`}`);
    sh.fragmentShader = head + sh.fragmentShader
      .replace("#include <color_fragment>", `
        vec3 q = vStone*uScale + uSeed;
        float marb = fbm(q + 1.6*fbm(q*.7));
        vec3 body = mix(uDark, uCol, mix(.62, smoothstep(.2,.8,marb), .5));
        body += uVein * pow(1.-abs(2.*fbm(q*1.4+9.)-1.), 9.) * vec3(.9,1.,.92) * .2;
        float raw = uRaw;
        ${B ? "raw *= smoothstep(.12,.42,distance(vStone,uPeek)+uOpen*.12);" : ""}
        body = mix(body, uCrust*(.62+.7*fbm(q*2.3)), raw*.62);
        ${B ? `float md = moldAt(vStone);
          vec2 euv = vec2(vStone.x/1.62+.5, (vStone.y+1.1)/2.2);
          float face = step(.55, vStone.z) * step(0.,euv.x)*step(euv.x,1.)*step(0.,euv.y)*step(euv.y,1.) * step(vStone.y, uCut-.02);
          float e0 = texture2D(uEng, euv).r*face, ex = texture2D(uEng, euv+vec2(.006,0.)).r*face, ey = texture2D(uEng, euv+vec2(0.,.006)).r*face;
          body = mix(body, mix(vec3(.30,.17,.03), vec3(.95,.62,.12), smoothstep(.2,.9,ey*ex)), smoothstep(.35,.65,e0));
          float fuzz = fbm(vStone*9.);
          body = mix(body, mix(vec3(.012,.014,.012), vec3(.1,.115,.085), fuzz*fuzz), md); raw = max(raw, md);` : ""}
        diffuseColor.rgb = body;
        #include <color_fragment>`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .93, raw);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec3 facet = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        ${B ? `vec3 pn = vec3(0.,0.,1.); float best = -1.; for (int i=0;i<36;i++) { float d = dot(vStone, uPlanes[i].xyz)/uPlanes[i].w; if (d > best) { best = d; pn = uPlanes[i].xyz; } }
          facet = vTop > .01 ? facet : normalize((viewMatrix*vec4(pn,0.)).xyz);` : ''}
        normal = normalize(mix(normal, facet, ${B ? "1.-md" : "raw*.85"}));
        ${B ? "normal = normalize(normal + vec3(ex-e0, ey-e0, 0.)*2.6*(1.-md) + md*1.5*(vec3(fbm(vStone*8.),fbm(vStone*8.+5.),fbm(vStone*8.+11.))-.5));" : ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float rim = pow(1.-saturate(dot(normal, normalize(vViewPosition))), 2.2);
        totalEmissiveRadiance += uCol * uTrans * (.25+rim) * (1.-raw) + uGlow * (.35+.9*rim);`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat *= 1.-raw;
        #endif
`);
  };
  return m;
}

// One scholar's-desk palette: ink, rice paper, cinnabar, jade, celadon, slate and bronze.
export const S = {
  whiteJade: stone({ col: "#f3eedd", dark: "#d8d0b6", trans: .1, vein: .1 }),
  obsidian: stone({ col: "#26231f", dark: "#0d0b09", trans: .05, vein: .05, gloss: .16 }),
  carnelian: stone({ col: "#bd3420", dark: "#74170d", trans: .16, vein: .1 }),
  blush: stone({ col: "#dfb7a5", dark: "#bd8876", trans: .14, vein: .1 }),
  ochre: stone({ col: "#b58a4e", dark: "#7a5426", trans: .1 }),
  smoky: stone({ col: "#75604b", dark: "#35281d", trans: .06, vein: .1, scale: 3 }),
  bronze: stone({ col: "#c49a4a", dark: "#7f5a1e", trans: .12, vein: .1 }),
  onyx: stone({ col: "#20241f", dark: "#060806", trans: .05, raw: .4, amp: .3, gloss: .45, crust: "#1a2019" }),
  ember: stone({ col: "#f0c04a", dark: "#c97a1c", trans: .6, vein: 0 }),
  granite: stone({ col: "#adafa4", dark: "#7b7e75", trans: .02, gloss: .6, coat: .1, scale: 5 }),
  celadon: stone({ col: "#93b3a4", dark: "#5a8071", trans: .12, vein: .15 }),
  slate: stone({ col: "#4f6663", dark: "#2a3a39", trans: .06, vein: .12 }),
  malachite: stone({ col: "#3d9464", dark: "#145238", trans: .15, scale: 3 }),
  water: stone({ col: "#c4e6db", dark: "#6fb5a6", trans: .3, vein: .2, gloss: .1 }),
  snow: stone({ col: "#fbfaf4", dark: "#dde5e1", trans: .2, vein: 0, gloss: .55 }),
  rosewood: stone({ col: "#4e2118", dark: "#260c08", trans: .02, vein: 0, gloss: .3, scale: 3 }),
  gold: stone({ col: "#d3a54a", dark: "#8f6a24", trans: .1, vein: 0, gloss: .2 }),
};

const jadeLook = { col: "#25a873", dark: "#07593a", trans: .2, vein: .28, crust: "#7f8d6c", raw: 1, amp: .17 };
export const jade = (o = {}) => stone({ ...jadeLook, ...o });

// Shared shapes and small helpers.
export const ball = new THREE.SphereGeometry(1, 32, 22);
export const cube = new THREE.BoxGeometry(1, 1, 1);
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 18);
export const cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n);
export const ring = (r, t, arc = 7) => new THREE.TorusGeometry(r, t, 10, 32, Math.min(arc, 2 * Math.PI));
export const lathe = (pts, n = 36) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
export const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 8);
export function M(geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.rotation.set(...r);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const G = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
export const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const span = (T, a, b, d = .4) => ramp(T, a, a + d) * (1 - ramp(T, b - d, b));

// Two-segment limb that reaches for a point.
const Y = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
export class Limb {
  constructor(mat, r1, r2, l1, l2, muscle = 0) {
    this.l1 = l1; this.l2 = l2;
    this.a = G(M(cap(r1, l1), mat)); this.b = G(M(new THREE.CapsuleGeometry(r2, l2, 8, 18), mat));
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
