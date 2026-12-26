// The Legend of Jade: each of three taps wipes mold off more of the title. The third starts the song, and on its fourth beat he breaks free.
// Each later tap polishes one more part of him. Every scene is a pure function of song time T.
import * as THREE from "three";
import { S, LIGHT, SHADE, CLOTH, stone, carve, tint, bake, gather, many, jade as jadeStone, ball, lathe, tube, M, G, clamp, lerp, ramp, rnd } from "./stone.js";
import { Jade, PARTS } from "./jade.js";
import * as toys from "./toys.js";
import { Tablet } from "./tablet.js";

const { LINES, BEAT, ENGRAVING, SEAL, BRUSH } = window.CARD, END = 210, PI = Math.PI;
const $ = id => document.getElementById(id);
const beat = T => Math.exp(-5 * (((T - BEAT.offset) / BEAT.period % 1 + 1) % 1));
const wall0 = () => performance.now() / 1000;

const built = { begin: Math.round(performance.now()) };

// ---------- stage ----------
const renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: true, alpha: false, stencil: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .5, 80);
// The backdrop is one silk painted in the same stroke as the scene, shifting between plain, ink, snow and fire.
const SILK = { plain: ["#f8f2e2", "#e6dbc2", "#b8a888"], ink: ["#e3dccb", "#a39e90", "#3b3a36"], cold: ["#eff3ee", "#b9c8c4", "#6f8784"], warm: ["#fbf0d0", "#e2bd76", "#a8512f"] };
for (const n in SILK) SILK[n] = SILK[n].map(h => new THREE.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, c: { value: new THREE.Vector3() } },
  vertexShader: "varying vec2 q; void main() { q = vec2(position.x * .5 / .9, (position.y * .5 - .1) / .6); gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: "varying vec2 q; uniform vec3 a, b, c; void main() { float t = length(q); gl_FragColor = vec4(t < .54 ? mix(a, b, t / .54) : mix(b, c, min(1., (t - .54) / .46)), 1.); }" }));
sky.frustumCulled = false; sky.renderOrder = -9; scene.add(sky);

const wood = stone({ col: "#54241a", dark: "#2f100a", trans: .02, vein: 0, gloss: .3 }), brass = stone({ col: "#d3a54a", dark: "#8f6a24", trans: .12, vein: 0, gloss: .2 });
const stand = G(M(lathe([[0, -.36], [2.52, -.36], [2.56, -.3], [2.36, -.2], [2.52, -.05], [2.42, 0], [0, 0]], 64), wood));
const cloud = d => tube(Array.from({ length: 11 }, (_, i) => { const u = i / 10, w = u * 7, r = .066 * (1 - .75 * u); return [d * (.045 + (u < .001 ? -.19 : -r * Math.cos(w))), -.01 + r * Math.sin(w), 0]; }), .017, 12), clouds = [cloud(1), cloud(-1)];
for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI; if (Math.cos(a) > -.25) stand.add(M(clouds[i % 2], brass, [Math.sin(a) * 2.4, -.175, Math.cos(a) * 2.4], 1, [0, a, 0])); }      // none behind, where no one can see
for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + PI / 5; stand.add(M(ball, wood, [Math.sin(a) * 2.2, -.45, Math.cos(a) * 2.2], [.24, .16, .24])); }
scene.add(bake(stand, false));

// ---------- the uncut stone: thirty-odd flat faces, split from the block, under a coat of mold ----------
const eng = new THREE.TextureLoader().load(ENGRAVING, () => { eng.ready = true; }); eng.anisotropy = 4;
const PEEK = new THREE.Vector3(.3, .5, .74);
const boulder = (() => {
  const n = new THREE.Vector3(), R = [1.18, 1.62, .98], planes = [[0, 0, 1, .74], [0, 0, -1, .8]], pos = [], nor = [];
  for (let i = 0; i < 34; i++) { const z = 1 - 2 * (i + .5) / 34, a = i * 2.39996; n.set(Math.cos(a) * Math.sqrt(1 - z * z), z, Math.sin(a) * Math.sqrt(1 - z * z)); if (n.z > .82) continue; planes.push([n.x, n.y, n.z, Math.hypot(n.x * R[0], n.y * R[1], n.z * R[2]) * (.84 + .1 * rnd(i + 60))]); }
  for (const [i, [x, y, z, h]] of planes.entries()) {           // start each face as a big square and let every other plane trim it
    n.set(x, y, z); const u = new THREE.Vector3(Math.abs(y) > .9 ? 1 : 0, Math.abs(y) > .9 ? 0 : 1, 0).cross(n).normalize(), v = n.clone().cross(u), o = n.clone().multiplyScalar(h);
    let f = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([a, b]) => o.clone().addScaledVector(u, a).addScaledVector(v, b));
    planes.forEach(([a, b, c, d], j) => { if (j === i || !f.length) return; const out = [], far = q => q.x * a + q.y * b + q.z * c - d;
      f.forEach((q, m) => { const r = f[(m + 1) % f.length], s = far(q), t = far(r); if (s <= 0) out.push(q); if (s * t < 0) out.push(q.clone().lerp(r, s / (s - t))); }); f = out; });
    for (let m = 1; m < f.length - 1; m++) for (const q of [f[0], f[m], f[m + 1]]) { pos.push(q.x, q.y, q.z); nor.push(x, y, z); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); tint(g, stone({ col: "#2fae7c", dark: "#0a5e40", raw: 1 }));
  const c = new THREE.SphereGeometry(1, 44, 28, 1.5 * PI), q = c.attributes.position, e = new THREE.Vector3();          // its seam is at the back
  for (let i = 0; i < q.count; i++) { n.fromBufferAttribute(q, i); e.set(n.x * R[0], n.y * R[1], n.z * R[2]); let k = 1; for (const [x, y, z, h] of planes) { const d = e.x * x + e.y * y + e.z * z; if (d > 0) k = Math.min(k, h / d); }
    e.multiplyScalar(k * (1.1 + .03 * Math.sin(n.x * 11 + 2) * Math.sin(n.y * 13) + .025 * Math.sin(n.z * 17 + n.y * 9))); q.setXYZ(i, e.x, e.y, e.z); }
  c.computeVertexNormals();
  tint(c, stone({ col: "#20241d", raw: 1 })); const u = { uOpen: { value: .3 }, uCut: { value: 3 }, uEdge: { value: 2.2 }, uPeek: { value: PEEK }, uEng: { value: eng } };
  const rock = new THREE.Mesh(g, carve({ TITLE: 1, ROCK: 1 }, u, THREE.DoubleSide)), coat = new THREE.Mesh(c, carve({ TITLE: 1, COAT: 1 }, u)), o = G(rock, coat); rock.layers.enable(1); o.position.y = 1.44; o.u = u; o.coat = coat; return o;
})();
scene.add(boulder);

// ---------- cast ----------
const jade = new Jade(); scene.add(jade.o);
const rats = [toys.rat(), toys.rat(), toys.rat()], mold = toys.mold(), man = toys.manager(), claire = toys.claire(), halo = toys.halo(), puffs = [0, 1, 2, 3, 4, 5].map(toys.puff);
const wallToy = toys.wall(), wall = wallToy.o, door = toys.door(), books = toys.books(), veg = toys.cabbage(), mop = toys.mop(), ringFire = toys.flames(14, 1.15), guitar = toys.guitar(), scroll = toys.scroll();
const fire = toys.flames(), logs = toys.logs(), steam = toys.steamers(), shanghai = toys.shanghai(), toronto = toys.toronto(), peach = toys.peach();
const notes = Array.from({ length: 5 }, toys.note);
const sealTex = new THREE.TextureLoader().load(SEAL); sealTex.colorSpace = THREE.SRGBColorSpace;
const face33 = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36), new THREE.MeshBasicMaterial({ map: sealTex, transparent: true, toneMapped: false })); face33.position.z = .042; jade.medal.add(face33);
const rocks = [0, 1, 2].map(i => M(new THREE.DodecahedronGeometry(1, 0), jadeStone()));
const flakes = many(new THREE.OctahedronGeometry(1, 0), S.snow, 60, false), water = many(new THREE.CylinderGeometry(.034, .034, .5, 5, 1), S.water, 70, false), drift = M(new THREE.SphereGeometry(1, 36, 8, 0, 2 * PI, 0, PI / 2), S.snow);
const chips = many(new THREE.DodecahedronGeometry(1, 0), stone({ col: "#58c795", dark: "#1c8a61", raw: .5 }), 70), crumbs = many(new THREE.TetrahedronGeometry(1, 0), stone({ col: "#20241d", dark: "#080a07", trans: 0, gloss: .9 }), 50);
const rays = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, "rgba(255,226,140,1)"); g.addColorStop(.35, "rgba(255,205,96,.42)"); g.addColorStop(1, "rgba(255,196,80,0)"); x.fillStyle = g;
  x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = "destination-out"; x.translate(128, 128);
  for (let i = 0; i < 16; i++) { x.rotate(PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(128, -9); x.lineTo(128, 9); x.fillStyle = "rgba(0,0,0,.4)"; x.fill(); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.position.set(0, 1.6, -3.2); return m;
})();
const props = [...rats.map(r => r.o), mold.o, man.o, claire.o, halo, ...puffs, wall, door.o, books.o, veg, mop, guitar, scroll, fire.o, ringFire.o, logs, steam.o, shanghai, toronto, peach, ...rocks, ...notes, flakes, water, drift, rays];
for (const [how, list] of Object.entries({ leap: [...rats.map(r => r.o), man.o], glide: [claire.o], drop: [steam.o], spread: [mold.o] })) for (const o of list) o.userData.enter = how;
const bits = [["#4cc391", "#14805a"], ["#e2b95a", "#9c6f22"], ["#26231f", "#0b0a08"], ["#d3eee5", "#7fbfb0"], ["#bd3420", "#6e170c"]].map(([col, dark]) => many(new THREE.OctahedronGeometry(1, 0), stone({ col, dark, trans: .35, vein: 0 }), 48, false));
const rings = Array.from({ length: 5 }, () => new THREE.Mesh(new THREE.TorusGeometry(1, .03, 3, 30, 5.5), new THREE.MeshBasicMaterial({ color: "#1f1b17", transparent: true, depthWrite: false })));
for (const o of [jade.o, ...props]) bake(o, o !== drift);
scene.add(...props, chips, crumbs, ...bits, ...rings);

// Every strike leaves a tapering brush stroke in the air: ink for blows, carved water for the water form.
class Stroke {
  constructor(sw, r, flat, n = 24) {
    this.r = r; this.flat = flat; this.n = n; this.m = 6; const g = new THREE.BufferGeometry(), idx = [];
    this.pos = new Float32Array(this.n * this.m * 3); this.nor = new Float32Array(this.n * this.m * 3); g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); tint(g, sw);
    for (let i = 0; i < this.n - 1; i++) for (let j = 0; j < this.m - 1; j++) { const a = i * this.m + j, b = a + this.m; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setIndex(idx); this.o = new THREE.Mesh(g, CLOTH); this.o.frustumCulled = false; this.o.layers.enable(1); this.p = Array.from({ length: this.n }, () => new THREE.Vector3());
    this.turn = Array.from({ length: this.m }, (_, j) => { const a = j / (this.m - 1) * 2 * PI; return [Math.cos(a), Math.sin(a)]; });
  }
  draw(fade) {                                                  // p[0] is the hand, later points are where it has been
    const { p, n, m, pos, nor, flat, turn } = this; let travelled = 0;
    for (let i = 1; i < n; i++) travelled += p[i].distanceTo(p[i - 1]);
    this.o.visible = travelled > .25 && fade > .02; if (!this.o.visible) return;
    for (let i = 0, k = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, q = Math.hypot(x, y, z); if (q < 1e-4) { x = z = 0; y = q = 1; } x /= q; y /= q; z /= q;
      let sx = y, sy = -x; q = Math.hypot(sx, sy); if (q < .01) { sx = 1; sy = 0; } else { sx /= q; sy /= q; } const ux = -sy * -z, uy = -sx * z, uz = sx * y - sy * x;
      const u = i / (n - 1), r = this.r * fade * Math.min(1, .25 + i / 4) * Math.pow(1 - u, .8) * (1 + .07 * Math.sin(i * 1.3)) + .0005;
      for (let j = 0; j < m; j++, k += 3) { const [c, e] = turn[j]; pos[k] = p[i].x + r * (c * sx + e * flat * ux); pos[k + 1] = p[i].y + r * (c * sy + e * flat * uy); pos[k + 2] = p[i].z + r * e * flat * uz; nor[k] = c * flat * sx + e * ux; nor[k + 1] = c * flat * sy + e * uy; nor[k + 2] = e * uz; }
    }
    this.o.geometry.attributes.position.needsUpdate = this.o.geometry.attributes.normal.needsUpdate = true;
  }
}
const inkStone = stone({ col: "#26231f", dark: "#0d0b09", trans: .04, vein: 0, gloss: .2 }), waterStone = stone({ col: "#cdebe1", dark: "#74baab", trans: .3, vein: .2, gloss: .08 }), silkStone = stone({ col: "#d98a76", dark: "#a9503f", trans: .16, vein: .15, gloss: .16 });
const strokes = { ink: [0, 1].map(() => new Stroke(inkStone, .095, .16)), water: [0, 1].map(() => new Stroke(waterStone, .16, .6)), silk: [0, 1].map(() => new Stroke(silkStone, .125, .14, 40)) };
scene.add(...Object.values(strokes).flat().map(q => q.o));
const SWING = { punch: ["r"], palms: ["r"], palms2: ["l", "r"], kick: ["fr"], fly: ["fr"], sweep: ["fr"], swipe: ["r"], rise: ["l", "r"], fall: ["l", "r"], water: ["l", "r"] }, WET = ["water", "rise", "fall"];
const MIRROR = { l: "r", r: "l", fl: "fr", fr: "fl" }, bare = n => n.replace("-", "");
function drawStrokes(B) {
  for (const l of Object.values(strokes)) for (const q of l) q.o.visible = false;
  if (phase < 3) return; if (silk) drawSilk(B);
  const key = keyAt(B), name = bare(key.to), limbs = SWING[name]; if (!limbs) return;
  const wet = WET.includes(name), flow = name === "water", fade = flow ? ramp(B, key.start, key.start + 1) : 1 - ramp(key.after, .15, wet ? 1.3 : .75), window = flow ? 1.45 : wet ? 1.1 : .62; if (fade < .02) return;
  limbs.forEach((l, i) => { const limb = key.to[0] === "-" ? MIRROR[l] : l, q = strokes[wet ? "water" : "ink"][i];
    for (let j = 0; j < q.n; j++) { const b = Math.max(key.start, B - window * j / (q.n - 1)), w = keyAt(b); jade.trace(limb, w, w.at, b, q.p[j]); }
    q.draw(fade); });
}

// ---------- choreography, counted in beats ----------
// Beat numbers match the sung words (see tmp/words.py). A key's pose LANDS on its beat; so does every hit and entrance.
const beatOf = T => (T - BEAT.offset) / BEAT.period, timeOf = b => BEAT.offset + b * BEAT.period;
const KEYS = [[-9, "stuck", 0, 0, 0, .5, 0, 0]], CKEYS = [[-9, "rest", 1, 0, .3, .5, 0, 0]], HITS = [], CAMS = [[-9, 3.2, 0, 1.45, 0, 1]], SCENES = [];
const k = (b, pose, x, turn, z, d = .55, o = {}) => KEYS.push([b, pose, x, turn, z, d, o.spin || 0, o.leap || 0]);                 // omitted values carry over
const ck = (b, pose, x, turn, z, d = .55, o = {}) => CKEYS.push([b, pose, x, turn, z, d, o.spin || 0, o.leap || 0]);               // the same score, for Claire
const hit = (b, x, y, z, kind = "jade", power = 1) => HITS.push({ b, x, y, z, kind, power });
const cam = (b, w, x = 0, y = 1.45, yaw = 0, d = .7) => CAMS.push([b, w, x, y, yaw, d]);
const play = (a, b, draw) => SCENES.push({ a: a - 1.1, b: b + .4, draw });
const side = (name, s) => (s > 0 ? name : name[0] === "-" ? name.slice(1) : "-" + name);
let focus = { kind: "jade", at: new THREE.Vector3(0, 1.5, .5), obj: null }, poke = 0;
const spot = (kind, x, y, z, obj = null) => { focus = { kind, at: new THREE.Vector3(x, y, z), obj }; };

// Nobody appears from nowhere. Figures come from offstage and land on beat a: rats and the manager leap in, Claire glides down on her
// silk, baskets drop from above. Scenery rises from the stand like a page of a pop-up book, and mold spreads. After beat b each goes back the same way.
let wing = 4;                                                   // how far away offstage is, on this screen
function lift(o, B, a, b, x, z, turn = 0, s = 1, how = o.userData.enter || "rise") {
  const IN = how === "glide" ? 2 : 1.5, OUT = 1.2; if (B < a - IN || B > b + OUT) return false;
  const u = clamp((B - a + IN) / IN), v = clamp((B - b) / OUT), d = Math.sign(x) || 1, off = d * wing; let px = x, y = 0, turned = turn, sq = u < 1 ? 0 : .14 * Math.exp(-6 * (B - a)) * Math.cos((B - a) * 9);
  if (how === "leap") { px = v ? lerp(x, off, v) : lerp(off, x, u); y = v ? 1.5 * Math.sin(v * PI * .85) : 1.7 * Math.sin(u * PI) + .5 * (1 - u); turned += d * 1.1 * (v ? Math.min(1, v * 3) : -(1 - u * u)); }
  else if (how === "glide") { const e = v ? v * v : (1 - u) ** 2; px = lerp(x, off, e); y = 1.8 * e; sq = 0; }
  else if (how === "drop") y = 6 * (v ? v * v : 1 - u * u);
  else { o.userData.grown = (1 - (1 - u) ** 3) * (1 - v * v); sq = 0; }
  o.visible = true; o.rotation.set(0, turned, 0); o.scale.set(s * (1 + sq * .5), s * (1 - sq), s * (1 + sq * .5)); o.position.set(px, y, z); return true;
}
function grow() {                                               // finish the rising and spreading, after each scene has posed its toys
  for (const o of props) { const g = o.userData.grown ?? 1; if (!o.visible || g >= 1) continue; if (g < .015) o.visible = false; else if (o.userData.enter === "spread") o.scale.multiplyScalar(g); else o.scale.y *= g; }
}
const step = (B, b, d = .35) => { const u = clamp((B - b + d) / d); return u * u * (3 - 2 * u); };   // finishes on beat b
const hop = B => Math.abs(Math.sin(B * PI)), pulse = (B, list) => list.reduce((m, b) => Math.max(m, B >= b ? Math.exp(-3.2 * (B - b)) : 0), 0);
const singB = (B, a, b) => (B > a && B < b ? .3 + .7 * Math.abs(Math.sin(B * PI * 2)) : 0);
const D = new THREE.Object3D(), W = new THREE.Vector3(), hand = h => h.getWorldPosition(W);
const inst = (m, i, x, y, z, s, r = 0, sy = s) => { D.position.set(x, y, z); D.scale.set(s, sy, s); D.rotation.set(r, r * 1.7, r * .6); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };

let fx = {}, medal = 0, rain = 0, flurry = 0, blaze = 0, air = 0, silk = 0, solids = [], mood = { cold: 0, warm: 0, ink: 0 };
const solid = (o, x0, x1, y0, y1, z) => solids.push({ o, x0, x1, y0, y1, z });          // something Jade's hands and feet may touch but never pass through
const solidDoor = () => solid(door.o, -.67, .67, 0, 2.45, .11), solidMold = () => solid(mold.o, -.55, .55, -.55, .6, .34), solidMan = () => solid(man.o, -.36, .36, 0, 1.7, .42);
// A small score for the foes: rows of [beat it lands, x, y, z, turn, lunge, left claw, right claw, arc, length], each move whipping onto its beat.
function track(rows, B) {
  let i = rows.length - 1; const len = j => Math.min(rows[j][9] ?? .5, j ? rows[j][0] - rows[j - 1][0] : 9); while (i && rows[i][0] - len(i) > B) i--;
  const q = rows[i], p = rows[Math.max(0, i - 1)], u = clamp((B - q[0] + len(i)) / len(i)), t = Math.abs(q[1] - p[1]) > 2 ? u * u * (3 - 2 * u) : u * u * (2.4 * u - 1.4), r = q.map((v, j) => lerp(p[j] ?? 0, v ?? 0, t)); r[2] += (q[8] || 0) * Math.sin(PI * u); return r;
}

// ----- Claire: water-sleeve style, the silk-sleeve art of Chinese opera. She never blocks; she circles, and the silk does the striking. -----
const CP = {
  rest: {}, ready: { l: [-.12, .98, .56], r: [.5, 1.3, .3] }, open: { l: [-.84, 1.18, .12], r: [.84, 1.18, .12], pitch: -.08 }, lash: { l: [-.55, 1.35, -.05], r: [.88, 1.0, .3], lean: -.24 },
  rise: { l: [-.56, 1.46, .15], r: [.56, 1.46, .15], pitch: -.12, nod: -.2 }, coil: { l: [.2, .82, .5], r: [-.2, 1.0, .54], low: .5, pitch: .12 }, sky: { l: [-.7, .72, .2], r: [.5, 1.5, .1], lean: .14, nod: -.2 },
  bow: { l: [-.06, 1.0, .5], r: [.06, 1.0, .5], pitch: .3 }, cough: { l: [-.06, 1.0, .5], r: [.3, .6, .36], pitch: .14, nod: .15 }, kneel: { l: [-.1, .6, .5], r: [.34, .4, .42], pitch: .42, nod: .35, low: 1, lean: .12 } };
const cpose = n => { const p = { l: [-.42, .5, .2], r: [.42, .5, .2], lean: 0, pitch: 0, nod: 0, low: 0, ...CP[bare(n)] }, m = a => [-a[0], a[1], a[2]]; return n[0] === "-" ? { ...p, l: m(p.r), r: m(p.l), lean: -p.lean } : p; };
const cmix = q => { const a = cpose(q.from), b = cpose(q.to), t = q.t(0), e = q.t(.35), o = {}; for (const n in b) o[n] = Array.isArray(b[n]) ? b[n].map((v, i) => lerp(a[n][i], v, t)) : lerp(a[n], b[n], e); return o; };
const euler = new THREE.Euler();
function sleeve(B, i, out) {                                     // where her hand is at any beat
  const q = keyAt(B, CKEYS), p = cmix(q), sh = W.set(i ? .27 : -.27, .9, 0).clone(); out.set(...(i ? p.r : p.l)).sub(sh).clampLength(0, .63).add(sh); out.y *= 1 - .3 * p.low;
  return out.applyEuler(euler.set(p.pitch, 0, p.lean)).multiplyScalar(1.12).applyAxisAngle(camera.up, q.at.ry).add(W.set(q.at.x, q.at.y, q.at.z));
}
function drawSilk(B) {
  strokes.silk.forEach((q, i) => {
    if (silk === 2) { const a = claire.o.localToWorld(new THREE.Vector3(i ? .1 : -.1, .5 - .2 * i, -.2)), way = B < 226 || B > 270 ? -Math.sign(claire.o.position.x) || 1 : 1; for (let j = 0; j < q.n; j++) { const u = j / (q.n - 1); q.p[j].set(a.x - 1.5 * way * u, a.y - .15 * u + (.05 + .16 * u) * Math.sin(u * 8 - B * PI + i * 1.6), a.z - .1); } }   // streaming behind her in flight
    else for (let j = 0; j < q.n; j++) { const u = j / (q.n - 1); const p = q.p[j], at = claire.o.position; sleeve(B - 1.15 * u, i, p); p.y += .07 * u * Math.sin(u * 9 - B * PI * 2); p.y = lerp(p.y, Math.min(p.y, at.y + 1.0), (1 - ramp(Math.abs(p.x - at.x), .35, 1.0)) * ramp(p.z - at.z, -.35, .2)); }   // silk passes below her face, never across it
    q.draw(1); });
}
function master(B, a, b) {                                    // she arrives on beat a, performs her keys, and leaves after beat b
  const q = keyAt(B, CKEYS); if (!lift(claire.o, B, a, b, q.at.x, q.at.z, q.at.ry, 1.12)) return false;
  claire.o.position.y += q.at.y; const name = bare(q.to); claire.form(cmix(q), ["cough", "kneel"].includes(name) ? 2 : ["rest", "bow", "rise", "sky"].includes(name) ? 0 : 1); if (B < a - .1 && a !== 72 || B > b + .1) silk = 2; else if (B > a + .5 && B < b && !["rest", "cough", "kneel", "bow"].includes(name)) silk = 1; return true;
}
const onStage = (a, b, d = 1) => B => ramp(B, a - d, a) * (1 - ramp(B, b, b + d));

// ----- scenes that return -----
// Temple cat style against three rats. They land together, two swap sides over and under his crouch, then come one per beat:
// swipe, pounce, pounce. The third is caught by the tail as the halo opens. With Claire beside him, she takes the one on her side.
function ratFight(r, s, end, { X = 0, ally = false } = {}) {
  const H = ally ? -s : s, hits = [[X * s + 1.72, 1.2, .5, r + 2], [ally ? -2.5 : -1.74, 1.45, .45, r + 3], [X * s + 1.74, 1.6, .4, r + 4]].map(([x, y, z, b]) => ({ x: x * s, y, z, b }));
  k(r - 1, side("arch", s), X, 0, 0, .5); k(r, side("temple", s)); k(r + 1, side("arch", s), X, 0, 0, .5); k(r + 2, side("swipe", s), X, 0, 0, .55);
  if (ally) k(r + 3, side("temple", s), X, 0, 0, .5); else k(r + 3, side("-pounce", s), X, 0, 0, .7, { spin: -s, leap: .25 });
  k(r + 4, side("pounce", s), X, 0, 0, .7, { spin: ally ? s : 0, leap: .35 }); k(r + 5, side("arch", s), X, 0, 0, .5); k(r + 6, side("catch", H), X, 0, 0, .6);
  hits.forEach(h => hit(h.b, h.x - .55 * Math.sign(h.x), h.y + .15, h.z, "spark", 1.3));
  const w = ally ? 1.0 : 0; cam(r - 1, 4.4 + w); cam(r + 1, 4.6 + w, 0, 1.6, 0, .5); cam(r + 2, 4.8 + w, .15 * s, 1.45, -.1 * s, .4); cam(r + 3, 4.8 + w, -.15 * s, 1.5, .1 * s, .4); cam(r + 4, 4.8 + w, .1 * s, 1.6, -.08 * s, .4); cam(r + 6, 3.7 + w, -.15 * s, 1.6, 0, .5);
  const A = 1.2, rows = [
    ally ? [[r, 1.75, 0, .5, -A, .2, .3, .3], [r + .5, 1.75, 0, .5, -A, -.2, 1.6, .3], [r + 1, 1.55, 0, 1.0, -A, .8, .4, 1.5, .3], [r + 1.5, 2.3, 0, .5, -A, -.4, 1.6, 1.6]]
         : [[r, -1.5, 0, .45, A, .2, .3, .3], [r + .5, -1.6, 0, .45, A, -.3, 1.6, 1.6], [r + 1, 1.5, 0, .3, -A + 2 * PI, .9, 1.2, 1.2, 2.5, .5], [r + 1.5, 2.0, 0, .4, -A + 2 * PI, -.4, 1.6, .3]],
    ally ? [[r, -1.95, 0, .5, A, .2, .3, .3], [r + .5, -1.95, 0, .5, A, -.2, .3, 1.6], [r + 1, -1.75, 0, 1.0, A, .8, 1.5, .4, .3], [r + 2, -2.2, 0, .5, A, -.3, 1.6, .3, .3], [r + 2.5, -2.8, 0, .5, A, -.5, 1.6, 1.6]]
         : [[r, 1.5, 0, .45, -A, .2, .3, .3], [r + .5, 1.5, 0, 1.75, -A, .5, .3, 1.6], [r + 1, -1.5, 0, 1.75, -A, 1, 1.4, 1.4, .1, .5], [r + 2, -1.6, 0, .6, A, 0, 1.6, .3, .3], [r + 2.5, -2.05, 0, .5, A, -.5, 1.6, 1.6]],
    [[r, .95, 0, -1.0, -.3, .1, .3, .3], [r + 1, 1.05, 0, -1.0, -.3, -.1, 1.6, .3, .2], [r + 2, .95, 0, -1.0, -.3, -.1, .3, 1.6, .2], [r + 3, 1.75, 0, .3, -A, 0, 1.6, .3, .7], [r + 3.5, 2.1 + X * s, 0, .35, -A, -.5, 1.6, 1.6]]];
  hits.forEach((h, i) => rows[i].push([h.b, h.x * s, h.y - .6, h.z, i ? (i === 1 ? A : -A) : rows[0][3][4], 1, 1.1, 1.1, .35, .45]));
  play(r - 2, end + 1.6, B => {
    mood.ink = Math.max(mood.ink, .75 * onStage(r, end)(B)); fx.holy = Math.max(fx.holy || 0, step(B, r + 6, .5) * (1 - ramp(B, end + .2, end + .8)));
    rats.forEach((q, i) => {
      const h = hits[i], n = h.b; if (B < r - 1.5) return;
      if (B < n) { const [, x, y, z, turn, lunge, cl, cr] = track(rows[i], B); lift(q.o, B, r, 999, x * s, z, turn * s, 1.35); q.o.position.y += y; q.pose({ cheese: false, lunge, claw: s > 0 ? [cl, cr] : [cr, cl], hop: .04 * beat(timeOf(B)), sing: .35 + .65 * Math.max(0, lunge) }); }
      else if (i < 2 || B > end) { const v = clamp((B - (i < 2 ? n : end)) / 1.5), d = Math.sign(i < 2 ? h.x : -H), f = i < 2 ? [h.x, h.y, h.z] : [X * s - 1.05 * H, 2.3, .5]; q.o.visible = v < 1; q.o.scale.setScalar(1.35); q.o.position.set(f[0] + d * (wing + 1) * v, f[1] - .6 + 2.4 * v - 4.6 * v * v, f[2] - .8 * v); q.o.rotation.set(0, -d * 1.2, -d * 11 * v); q.pose({ cheese: false, sing: 1, lunge: -.6, claw: [1.5, 1.5] }); }
      else { const u = clamp((B - n) / 2), p = hand(H > 0 ? jade.handL : jade.handR); q.o.visible = true; q.o.position.set(lerp(h.x, p.x, u * u), lerp(h.y - .6, p.y - .02, u) + 1.1 * Math.sin(u * PI), lerp(h.z, p.z + .12, u)); q.o.rotation.set(0, -A * s * (1 - u), u < 1 ? s * u * 3 * PI : PI + .3 * Math.sin((B - n) * PI) * Math.exp(-.3 * (B - n - 2))); q.o.scale.setScalar(1.35 - .3 * u); q.pose({ cheese: false, sing: .6 + .4 * hop(B * 2), lunge: .4 * Math.sin(B * PI * 2) }); }
      if (Math.abs(B - n) < 1 || i === 2 && B > n) spot("squeak", q.o.position.x, q.o.position.y + .3, q.o.position.z + .3, q.o);
    });
  });
}
// Falling water against the mold. Circling palms scour it beat by beat; he goes still as it rears over him; then the waterfall comes down.
function moldFight(a, s, wipes, still, wash, end) {
  const x = 1.4 * s;
  k(a, side("horse", s), -.45 * s, .3 * s, .2); k(wipes[0], side("water", s), -.1 * s, .15 * s, .45, .7); wipes.forEach(b => hit(b, 1.05 * s, 1.55, .5, "water", .6));
  if (still) k(still, "still", -.4 * s, 0, .35, .7);
  k(wash - 1.5, "rise", -.4 * s, .1 * s, .4, .9); k(wash, side("fall", s), -.15 * s, .2 * s, .45, .8); hit(wash, .9 * s, .8, .6, "water", 2.4); k(end, side("horse", s), 0, .2 * s, 0, .7);
  cam(a, 4.6, .15 * s, 1.45); cam(wipes[0], 3.9, .4 * s, 1.5, -.12 * s); if (still) cam(still, 4.4, .3 * s, 1.75, .06 * s, 1); cam(wash - 1.2, 4.6, .15 * s, 1.85, 0, 1); cam(wash, 4.0, .3 * s, 1.35, -.08 * s, .4);
  play(a - 1, end + 1, B => {
    mood.ink = Math.max(mood.ink, .8 * onStage(a, wash, 1.2)(B)); lift(wall, B, a, end, x, -.55, -.25 * s); wallToy.stain(B < a ? 1 : 1 - Math.max(.8 * step(B, wipes[wipes.length - 1] + .4, wipes.length), step(B, wash + .4, .4)));
    const worn = wipes.reduce((n, b) => n + step(B, b + .4, .5), 0) / wipes.length, rear = still ? step(B, still + .6, 1) : 0, gone = clamp((B - wash) / .7), recoil = pulse(B, wipes);
    if (gone < 1 && lift(mold.o, B, a, 999, lerp(x - .02 * s, 1.3 * s, rear), lerp(-.2, -.1, rear), -.25 * s)) {
      mold.o.position.y += 1.45 + .75 * rear - 1.4 * gone * gone; mold.o.position.x += .1 * s * recoil; mold.o.rotation.z = .12 * Math.sin(B * PI / 2) + .25 * s * rear;
      const size = lerp(1.15 * (1 - .4 * worn), 1.25, rear) * (1 - .1 * recoil); mold.pose({ T: timeOf(B), fear: Math.max(gone > 0 ? 1 : 0, .7 * recoil), sing: Math.max(.35, rear), size }); mold.o.scale.y *= 1 - gone; mold.o.scale.x *= 1 + .3 * gone; if (B < wash) solidMold();
    }
    rain = Math.max(rain, ramp(B, still ? still + .6 : wipes[0], still ? still + 2 : wipes[0] + 1) * (1 - ramp(B, wash + .4, wash + 1.4)) * (still ? 1 : .6)); spot("water", .7 * s, 1.5, .8, B < wash ? mold.o : null);
  });
}
// 33 ignites at his heart; winter falls around him, and the fire answers.
function heartFire(b33, heartB, fireB, end) {
  k(b33 - .5, "gather", 0, 0, .1, .5); k(b33, "open", 0, 0, .1, .4); k(heartB - 1, "horse", 0, 0, .1); k(heartB, "heart", 0, 0, .1); k(fireB, "sun", 0, 0, .1, .8, { spin: 1 });
  hit(b33, 0, 1.55, .6, "fire", 1.6); hit(fireB, 0, 1.55, .6, "fire", 2);
  cam(b33, 2.5, 0, 1.75, 0, .4); cam(heartB, 2.9, 0, 1.7); cam(fireB, 4.4, 0, 1.6, 0, .4);
  play(b33 - 1, end + 1, B => {
    medal = Math.max(medal, step(B, b33, .3) * (1 - ramp(B, end, end + .7)) * (1 + .5 * pulse(B, [b33, heartB, fireB])));
    flurry = Math.max(flurry, .8 * ramp(B, b33 + 1, b33 + 3) * (1 - ramp(B, fireB, fireB + 1)));
    blaze = Math.max(blaze, step(B, fireB, .3) * (1 - ramp(B, end, end + .8))); mood.warm = Math.max(mood.warm, blaze, .45 * step(B, b33));
    mood.cold = Math.max(mood.cold, .55 * ramp(B, b33 + 1, b33 + 3) * (1 - step(B, fireB, .4))); spot("fire", 0, 1.6, .7);
  });
}
// Knock, knock, knock; the door bursts inward; the manager lands with his key-bladed staff, and the blow drops him to his knees.
// The door is always on the right, and everything Jade throws at it stops at its face.
function doorKnock(a, knocks, kickB, end) {
  k(a, "horse", 0, .3, .1); knocks.forEach(b => { k(b - .5, "cock", .05, .35, .1, .4); k(b, "knock", .05, .35, .1, .3); hit(b, .98, 1.75, .3, "wood", .7); });
  k(kickB - 1, "dodge", -.3, .3, .1, .6); k(kickB, "kick", 0, .3, .1, .8, { spin: 1 }); hit(kickB, 1.2, 1.4, .25, "wood", 2); k(kickB + 1, "palms", -.1, .3, .1, .5); k(kickB + 2, "horse", -.2, .3, .1);
  cam(a, 4.5, .1); cam(knocks[0], 3.3, .65, 1.6, -.14); cam(kickB, 4.5, .15, 1.5, .08, .35);
  play(a - 1, end + 1, B => {
    mood.ink = Math.max(mood.ink, .55 * onStage(a, end)(B)); if (lift(door.o, B, a, end, 1.36, -.1, -.25)) solidDoor(); door.leaf.rotation.y = -1.9 * step(B, kickB + .3, .3); door.o.position.x += .03 * pulse(B, knocks) * Math.sin(B * 60);
    if (lift(man.o, B, a, end, 1.36, lerp(-1.8, -.62, step(B, kickB + 1, .7)), -.25 - 1.2 * (1 - step(B, kickB + 1, .7)), 1, "rise")) { const fall = step(B, kickB + 2, .7); man.up.rotation.x = .45 * fall; man.up.scale.y = 1 - .32 * fall; man.sing(1 - .8 * fall); man.wield(lerp(.12, .45, fall), lerp(1.2, .3, fall), lerp(.5, .95, clamp(fall * 2)), lerp(.1, 1.5, fall * fall), fall < .3); if (fall >= .3) man.reach([-.08, .95, .5], [.08, .95, .5]); }
    spot("wood", 1.0, 1.6, .3, door.o);
  });
}
const duet = (a, b, rise) => { k(a, "strum", -.85, .2, 0); cam(a, 4.3, .1, 1.5); play(a - 1, b + 1, B => { fx.strum = onStage(a, b, .5)(B); carry(guitar, B, a, b); if (lift(claire.o, B, rise, b, 1.0, .3, -.2, 1.12)) { claire.play(timeOf(B), 6.02); claire.up.rotation.z = .05 * Math.sin(B * PI / 2); } sing5(B, a, b); spot("note", 0, 2.4, .6, claire.o); }); };
function carry(o, B, a, b) {                                    // he swings the guitar round from his back, and slings it there again
  if (B < a - 1 || B > b + 1) return; const e = ramp(B, a - 1, a) * (1 - ramp(B, b, b + 1)); if (e < .02) return; jade.torso.updateWorldMatrix(true, false);
  o.visible = true; o.position.set(lerp(0, .12, e) + .5 * Math.sin(e * PI), .2 + .2 * (1 - e), lerp(-.3, .41, e)).applyMatrix4(jade.torso.matrixWorld); o.rotation.set(-.05, jade.root.rotation.y - .12, PI - .3 - 1.3 * (1 - e), "YXZ"); o.scale.setScalar(lerp(.3, .98, Math.min(1, e * 1.6)));
}
const sing5 = (B, a, b) => notes.forEach((n, i) => { const on = ramp(B, a, a + 1) * (1 - ramp(B, b - 1, b)), c = (B + i * .8) / 4, f = c - Math.floor(c); n.visible = on > .01; n.position.set([-.35, .3, -.05, .55, .1][i] + .1 * Math.sin(B + i), 2.0 + f * 1.6, .4); n.rotation.set(0, .3 * Math.sin(B + i), .15 * Math.sin(B * PI / 2)); n.scale.setScalar(on * Math.sin(f * PI) * (1 + .15 * beat(timeOf(B)))); });

// ----- the legend -----
// Opening: the title holds for three beats, the rock cracks on beat 3 and bursts on beat 4. The last raw rocks rise, and he breaks each one.
k(4, "sun", 0, 0, 0, .5); k(5, "horse"); k(6, "-punch", 0, 0, 0, .6); k(7, "gather"); k(8, "kick", 0, 0, 0, .9, { spin: 1 }); k(9, "-horse"); k(10, "palms", 0, .1, 0, .6, { leap: .25 }); k(12, "horse", 0, 0, 0, 1);
cam(4, 4.4, 0, 1.45, 0, .5); cam(6, 4.2, -.2, 1.5, .1); cam(8, 4.2, .2, 1.5, -.1); cam(10, 4, .2); cam(12, 3.5);
[[6, -1.35, 1.6], [8, 1.35, 1.45], [10, 1.25, 1.55]].forEach(([b, x, y]) => hit(b, x * .95, y, .35, "jade", 1.6));
play(3.5, 11, B => rocks.forEach((r, i) => { const [b, x, y] = [[6, -1.35, 1.6], [8, 1.35, 1.45], [10, 1.25, 1.55]][i], u = (B - b + 1.5) / 1.5; if (B < b && u > 0) { r.visible = true; r.position.set(lerp(Math.sign(x) * wing, x * 1.1, u), lerp(1, y, u) + 1.1 * Math.sin(u * PI), .3); r.rotation.set(B * .5, B * .7, 0); r.scale.setScalar(.36); spot("jade", x, y, .4, r); } }));

// Rats had signed no lease, but they were moving in
k(14, "-horse", 0, 0, -.45, .8); k(16, "horse", 0, 0, -.45, .8); k(18, "gather", 0, 0, -.45, .8); k(21, "horse", 0, 0, -.35, 1);
cam(14, 4.6); cam(19, 4.1, 0, 1.3);
play(13, 23, B => rats.forEach((q, i) => {
  const a = [14, 16, 17][i], [x0, x1, z] = [[-1.75, -1.2, .5], [1.75, 1.25, .5], [.1, 0, 1.35]][i], u = clamp((Math.floor(B) - 18 + step(B, Math.ceil(B), .5)) / 3);
  if (lift(q.o, B, a, 22, lerp(x0, x1, u), z, [.6, -.6, 0][i], 1.4)) q.pose({ hop: B > 18 ? hop(B) * .12 : .04 * beat(timeOf(B)), bag: true, cheese: false, lunge: .2, tilt: .06 * Math.sin(B * PI), sing: singB(B, 14, 21) }); mood.ink = .7 * onStage(14, 22)(B); spot("squeak", 0, .9, 1.4, rats[2].o);
}));
// Black mold climbed the wall and wore a nasty grin
k(23, "-horse", .8, -.4, 0, .9); k(26, "-dodge", .85, -.4, 0, 1); k(29, "-block", .75, -.4, 0, .7); cam(23, 4.5, -.1); cam(27, 4.0, -.35, 1.6, .1, 1.2);
play(22, 31, B => { mood.ink = Math.max(mood.ink, .8 * onStage(23, 30)(B)); lift(wall, B, 23, 30, -1.38, -.55, .25); wallToy.stain(ramp(B, 23.5, 27)); const c = [24, 25, 26, 27].reduce((n, b) => n + step(B, b, .45), 0) / 4; if (lift(mold.o, B, 23, 30, -1.32, -.2, .25)) { mold.o.position.y += lerp(.45, 1.5, c); mold.o.rotation.z = .18 * Math.sin(c * 4 * PI); mold.pose({ T: timeOf(B), sing: step(B, 29, .5), size: lerp(.55, 1.15, c) * (1 + .15 * pulse(B, [29])) }); solidMold(); } spot("mold", -1.3, 1.5, .3, mold.o); });
// And the manager would duck and stall, and dodge the call, till Jade came through. Mister, he's coming to talk to you
k(31, "horse", -.85, .35, 0, .8); k(33, "point"); k(35, "horse"); k(36, "point"); k(37, "block"); k(39, "palms", -.7, .35, 0, .6); k(40, "punch", -.6, .35, 0, .6); k(41, "palms", -.7, .35, 0, .6); k(43, "gather", -.95, .35, 0); k(45, "fly", 0, .3, 0, .9); hit(45, 1.05, 1.1, .3, "wood", 1.8);
k(46, "horse", 0, .35, .1); [48, 49, 50].forEach(b => { k(b - .5, "cock", .05, .35, .1, .4); k(b, "knock", .05, .35, .1, .3); hit(b, .98, 1.75, .3, "wood", .8); }); k(52, "horse"); k(53, "point", -.1, .4);
cam(31, 4.5, .1, 1.5); cam(33, 4.2, .3, 1.7, -.08); cam(39, 4.5, .2, 1.6); cam(45, 4.0, .4, 1.5, 0, .4); cam(48, 3.2, .7, 1.7, -.12);
// Break: the door gives way, and he goes for the mold
k(55, "horse", -.1, .3); k(56, "kick", 0, .3, 0, .8, { spin: 1 }); hit(56, 1.2, 1.4, .25, "wood", 1.8); cam(56, 4.5, .2, 1.5, 0, .35);
play(30, 59, B => {
  mood.ink = Math.max(mood.ink, .45 * onStage(32, 57)(B));
  if (lift(door.o, B, 31, 58, 1.38, -.1, -.25)) solidDoor(); door.leaf.rotation.y = -1.9 * step(B, 56.3, .3); door.o.position.x += .03 * pulse(B, [45, 48, 49, 50]) * Math.sin(B * 60);
  const up = step(B, 33) - step(B, 35, .25) + step(B, 36) - step(B, 42, .3) + step(B, 46) - .85 * step(B, 53, .4), sway = B > 38 && B < 42 ? .42 * (step(B, 39) - 2 * step(B, 40) + 2 * step(B, 41)) : 0, blown = step(B, 56.2, .25) * (1 - step(B, 57.5, .7));
  if (B > 31.5 && B < 59.2) { const off = clamp((B - 58) / 1.2); man.o.userData.grown = clamp(B - 31.5); man.o.visible = true; man.o.scale.setScalar(1); man.o.rotation.set(0, -.3, 0); man.o.position.set(lerp(1.34 + sway, wing, off), (B > 56 ? 0 : lerp(0, 1.4, clamp(up))) + 1.5 * Math.sin(off * PI * .85), -.62 - 1.0 * blown); man.up.rotation.x = -.4 * blown; man.sing(pulse(B, [45, 48, 49, 50, 56])); if (B > 56) man.wield(.12, 1.2, .5, .1); else man.reach([-.35, .98, .36], [.35, .98, .36]); }
  spot("wood", 1.1, 1.6, .3, door.o);
});
moldFight(59, 1, [60, 61, 62], 0, 65, 66);
// Snow comes to Toronto; everyone was coughing, dropping one by one: first the manager, then Claire
k(67, "stand", 0, 0, 0); k(70, "block", 0, 0, 0); k(74, "shiver", 0, 0, 0, 1); k(83.5, "-horse", 0, -.3, -.1); k(85, "give", .1, .8, -.1, .6); cam(67, 4.6, 0, 1.6); cam(80, 4.5, 0, 1.4);
ck(72, "rest", 1.3, -.35, .5); ck(80, "cough", 1.3, -.35, .5, .5); ck(85, "kneel", 1.25, -.4, .5, .6);
// Jade ate up his veggies, healthy as the sun. His warmth brings Claire back to her feet
k(87, "stand", 0, 0, 0, .8); k(88, "eat", 0, 0, 0, .7); k(91, "gather", 0, 0, 0, .6); k(93, "sun", 0, 0, 0, .5); hit(93, 0, 1.6, .5, "fire", 2); cam(87, 2.9, 0, 1.75); cam(91, 3.6, .1, 1.6); cam(93, 4.6, 0, 1.6, 0, .35);
ck(93, "rise", 1.3, -.2, .5, .6);
play(66, 96, B => {
  lift(toronto, B, 68, 94, 0, -1.55, 0, 1, 3.6); const coughs = [81, 81.5, 82, 83, 84];
  if (lift(man.o, B, 74, 86, -1.45, .95, .3)) { const d = step(B, 83.5, .5), c = B < 83.5 ? pulse(B, coughs) : 0; man.o.rotation.z = -1.45 * d; man.o.position.y += .46 * d + .06 * pulse(B, [83.5]); man.up.rotation.x = .35 * c; man.sing(c); man.reach([-.08, .92, .52], [.34, .62, .42]); }
  if (B < 94.5 && master(B, 72, 124)) { if (B > 80 && B < 85) claire.up.rotation.x += .3 * pulse(B, coughs); }
  if (B > 86 && B < 91) { const u = clamp(B - 86.6), p = hand(jade.handR); veg.visible = true; veg.position.set(lerp(1.15, p.x, u), lerp(.7, p.y - .16, u) + .5 * Math.sin(u * PI), lerp(.95, p.z + .1, u)); veg.rotation.set(-.35, 0, 0); veg.scale.setScalar(1.35 * ramp(B, 86, 86.8) * (1 - .24 * [88.5, 89, 89.5, 90].filter(b => B > b).length)); }
  if (B > 92.6) fx.face = "smile"; fx.chew = B > 88 && B < 91; fx.shake = B > 74 && B < 83 ? 1 : 0; fx.snow = ramp(B, 70, 84) * (1 - step(B, 94, 1.2)); flurry = Math.max(flurry, onStage(70, 92, 2)(B)); mood.cold = Math.max(mood.cold, onStage(69, 92, 1.4)(B));
  const sun = step(B, 93, .4) * (1 - ramp(B, 94.4, 95.6)); fx.glow = .16 * sun; fx.squint = sun > .5; mood.warm = Math.max(mood.warm, sun); mood.ray = sun;
  if (B < 86.5) spot("snow", 0, 2.6, .5); else spot(B < 91 ? "leaf" : "fire", 0, 1.9, .7, B < 91 ? veg : null);
});
// Claire fought books in stacks up to the sky; Jade stood by and strummed her through; somehow he still had a song or two
k(95, "stand", -1.55, .45, -.6, 1); k(102, "stand", -1.2, .3, 0, .8); k(104, "bow", -1.05, .3); k(106, "strum", -.95, .22, 0, .6);
// Books dive at her in pairs, one pair a beat. Her silk sleeves strike both and send them onto the stack.
ck(95.5, "ready", .12, 0, .4, .9); ck(96, "open", .12, 0, .4, .45); ck(97, "lash", .12, 0, .4, .6, { spin: 1 }); ck(98, "open", .12, 0, .4, .6); ck(99, "-lash", .12, 0, .4, .6, { spin: -1 }); ck(100, "open", .12, 0, .4, .7, { spin: 1, leap: .4 }); ck(101, "sky", .12, 0, .4, .5);
ck(103, "coil", .3, -.2, .4, .8); ck(104, "bow", .3, -.3, .4, .6); ck(106, "ready", .3, -.2, .4); ck(107, "rise", .3, -.2, .4, .8); ck(108, "coil", .3, -.2, .4, .8); ck(110, "rest", .97, -.2, .4, 1);
[96, 97, 98, 99, 100].forEach(b => [-1, 1].forEach(q => hit(b, .12 + .8 * q, 1.4, .55, "spark", .6))); cam(95, 4.5, .15, 1.6); cam(99, 4.8, .2, 2.0, 0, 2); cam(102, 4.5, 0, 1.55); cam(110, 4.2, .05, 1.55);
play(94, 125, B => {
  if (B > 95 && B < 124.4) fx.face = "smile";
  if (B < 110.2) { books.o.visible = true; books.o.position.set(0, 0, 0); books.o.rotation.y = 0;
    books.list.forEach((q, i) => {
      const b = 96 + Math.floor(i / 2), d = i === 10 ? 1 : i % 2 ? 1 : -1, slot = [1.45 + (rnd(i) - .5) * .12, .13 + i * .262, -.1], P = [.12 + .84 * d, 1.45, .6], u = clamp((B - b + 1.5) / 1.5), v = clamp((B - b) / (i === 10 ? .9 : 1)), gone = clamp((B - 106.5 - (10 - i) * .25) / 1.1);
      q.visible = B > b - 1.5 && gone < 1; if (!q.visible) return;
      if (B < b) { q.position.set(lerp(d * wing, P[0], u), P[1] + 1.9 * (1 - u * u), P[2] + .4 * (1 - u)); q.rotation.set(5 * (1 - u), 4 * (1 - u) * d, 1.1 * d); }
      else { const land = B > b + 1 ? Math.exp(-6 * (B - b - 1)) : 0; q.position.set(lerp(P[0], slot[0], v), lerp(P[1], slot[1], v * v) + (d < 0 ? 1.7 : .9) * Math.sin(v * PI) - .03 * land + 1.2 * gone, lerp(P[2], slot[2], v)); q.position.x += (wing - 1) * gone * gone; q.rotation.set(0, lerp(6 * d, -.2 + (rnd(i + 9) - .5) * .4, v), lerp(1.1 * d, 0, Math.min(1, v * 1.4))); }
    }); }
  if (B >= 94.5 && master(B, 72, 124) && B >= 110) { silk = 0; claire.play(timeOf(B), 6.02); }
  fx.strum = onStage(106, 124, .5)(B); carry(guitar, B, 106, 124); if (B > 106) sing5(B, 107, 124); spot(B < 101 ? "leaf" : "note", B < 101 ? .95 : 0, B < 101 ? 1.3 : 2.4, .6, B < 106 ? null : claire.o);
});
// I'm never gonna dodge this guy!  The staff swings; he bends under it, spins, sweeps, and strikes.
k(125, "horse", -.55, .3, 0); k(127, "dodge", -.6, .3, 0, .6); k(128, "kick", -.35, .2, .1, .9, { spin: 1 }); k(129, "sweep", -.35, .2, .1, .6); k(130, "palms", -.3, .15, .3, .6); cam(125, 4.4, .2, 1.45); cam(128, 4.2, .2, 1.45, -.12);
hit(128, .85, 1.45, .5, "wood", 1.2); hit(129, .9, .3, .5, "spark", 1); hit(130, .95, 1.55, .5, "wood", 1.6);
play(124, 132, B => { mood.ink = Math.max(mood.ink, .7 * onStage(125, 130.6)(B)); const swing = step(B, 127, .5) - step(B, 128, .7), v = clamp(B - 130); if (lift(man.o, B, 125, 130.6, 1.25, .1, -.4)) { man.o.position.x += .9 * v; man.up.rotation.set(-.3 * v, 0, .22 * pulse(B, [128]) - .3 * pulse(B, [129]) - .5 * v); man.sing(singB(B, 125.7, 130.4)); man.wield(-.1 - .3 * swing, 1.15 + .25 * swing, .5, lerp(-.25, 1.45, swing)); solidMan(); } spot("wood", .9, 1.5, .5, man.o); });
// Pack the cheese up! Call my mother!
k(131.5, "horse", -.7, .35, 0, .7); k(134, "block", -.5, .4, .1, .8); cam(131, 4.0, .2, 1.35, -.06);
play(130, 135.4, B => { mood.ink = Math.max(mood.ink, .6 * onStage(131.6, 134.6)(B)); if (lift(rats[0].o, B, 131, 134.6, 1.0, .5, -.45, 1.9)) { rats[0].pose({ hop: .12 * hop(B), bag: true, sing: singB(B, 130.7, 134.4), nod: .2 * Math.sin(B * PI), cheese: B < 132.4 }); } spot("squeak", 1.0, 1.0, .9, rats[0].o); });
// I was here for years, until he learned my name!
k(135.5, "horse", -.7, .35, 0); k(138, "gather"); k(141, "point", -.5, .35, 0, .4); hit(141, .95, 1.6, .3, "mold", 1.2); cam(135, 4.3, .2, 1.5); cam(137, 3.4, .7, 1.55, -.1, 1); cam(141, 4.1, .2, 1.55, 0, .4);
play(134, 143, B => { mood.ink = Math.max(mood.ink, .7 * onStage(135.4, 142)(B)); lift(wall, B, 135, 141.3, 1.36, -.55, -.25); wallToy.stain(1); const f = step(B, 141.1, .2); if (lift(mold.o, B, 135, 141.4, 1.3, -.2, -.25)) { mold.o.position.y += 1.35; mold.pose({ T: timeOf(B), sing: singB(B, 134.7, 141), fear: f, size: lerp(1.15, .7, f) }); } spot("mold", 1.2, 1.4, .3, mold.o); });
// Every time I tell him "Bye," back he comes with yet another!
k(143, "stand", -.6, .4, 0); k(144.5, "bow"); k(146, "stand", -.6, -2.6, 0, .9); k(148, "hold", -.35, .5, .1, .8); hit(148, .5, 2.1, .6, "spark", 1.2); k(149.5, "point", -.3, .5, .1, .4); hit(149.5, .9, 1.9, .5, "spark", 1); cam(143, 4.3, .25, 1.6); cam(148, 3.5, .3, 1.65, 0, .4);
play(141, 151, B => {
  lift(door.o, B, 143.5, 146.4, 1.36, -.1, -.25); door.leaf.rotation.y = 0;
  if (B > 142 && B < 147.4) { const up = step(B, 144), off = clamp((B - 146.2) / 1.2); man.o.userData.grown = clamp(B - 142.8); man.o.visible = true; man.o.scale.setScalar(1); man.o.rotation.set(0, -.3 - 1.2 * (1 - up), 0); man.up.rotation.set(0, 0, 0); man.o.position.set(lerp(1.3, wing, off), 1.25 * up + .9 * Math.sin(off * PI * .85), -.6); man.sing(singB(B, 142, 146)); man.reach([-.35, .98, .36], [.62, 1.42 + .14 * Math.sin(B * 2 * PI), .3]); }
  if (lift(rats[0].o, B, 147.5, 149.6, 1.25, .5, -.6, 1.9)) rats[0].pose({ hop: .3 * pulse(B, [148, 149.5]), sing: singB(B, 147, 149.8), cheese: true });
  if (B > 147 && B < 150.4) { const p = hand(jade.handR); scroll.visible = true; scroll.position.set(p.x, p.y, p.z + .16); scroll.rotation.set(0, 0, 0); { const w = ramp(B, 147, 147.6) * (1 - ramp(B, 150, 150.4)); scroll.scale.set(1.15 * w, 1.15 * w * (step(B, 148.2, .5) + .05), 1.15 * w); } }
  spot(B < 146.5 ? "wood" : "spark", B < 146.5 ? 1.2 : .5, 1.7, .5, B < 146.5 ? door.o : scroll);
});
// Now I really wish I'd cleaned before he came!  Then all three attack, and each is answered
k(151, "horse", 0, 0, -.7, .6); k(153, "gather"); k(155, "crane", 0, 0, -.7, 1); k(157, "horse", 0, 0, -.5, 1); cam(151, 4.7, 0, 1.4); cam(155, 4.4, 0, 1.35);
k(159, "-dodge", 0, 0, 0, .7); k(160, "-punch", 0, 0, 0, .6); hit(160, -1.2, 1.6, .4, "spark", 1.4); k(162, "horse"); k(164, "kick", 0, 0, 0, 1, { spin: 1, leap: .3 }); hit(164, 1.15, 1.45, .35, "mold", 1.7); k(167, "horse", -.1, .2, .1); k(168, "block", -.15, .2, .1, .5); k(169, "sweep", -.15, .2, .1, .6); k(170, "palms", -.1, .1, .6, .6); hit(170, 1.0, 1.55, .5, "wood", 2); hit(168, .1, 2.5, .6, "wood", 1.3); k(172, "horse", -.2, .3, 0, .9); k(174, "still", -.3, .1, 0, 1);
cam(160, 4.8, -.2, 1.55, .1, .4); cam(164, 4.2, .2, 1.55, -.1, .4); cam(168, 3.8, .25, 1.7, -.12, .4); cam(170, 4.4, .3, 1.45, 0, .4);
play(150, 177, B => {
  mood.ink = Math.max(mood.ink, .85 * onStage(151, 171, 1.5)(B)); const plea = B < 158, shiver = plea ? .012 * Math.sin(B * 50) : 0;
  if (B < 161.3) { const u = clamp(B - 159), v = clamp(B - 160); if (lift(rats[0].o, B, 152.3, 999, .1, 1.3, 0, 1.5)) { if (!plea) { rats[0].o.position.set(lerp(lerp(.1, -1.8, u), -wing - 1, v), lerp(0, 1.1, u) + .5 * Math.sin(u * PI) - 3.4 * v * v + v, lerp(1.3, .4, u)); rats[0].o.rotation.z = 9 * v; rats[0].o.visible = v < 1; } rats[0].pose({ cheese: false, lunge: plea ? .15 : 1, sing: plea ? singB(B, 150.6, 157) : 1 }); } }
  if (B < 165) { const u = clamp(B - 163), v = clamp(B - 164); if (lift(mold.o, B, 151, 999, 1.42, .4, -.3)) { mold.o.position.y += .95; if (!plea) { mold.o.position.set(lerp(1.42, 1.4, u), .95 + .6 * u, lerp(.4, .3, u)); } mold.pose({ T: timeOf(B), sing: plea ? singB(B, 150.6, 157) : .8, fear: plea || B > 164 ? 1 : 0, size: .85 * (1 + .35 * u) * (1 - v) + .001 }); } }
  if (B < 160 ? lift(man.o, B, 151, 157.8, -1.42 + shiver, .5, .35) : lift(man.o, B, 166, 175, 1.25, .2, -.4)) {
    const raise = step(B, 167.2, .8), chop = step(B, 168, .3) * (1 - step(B, 169, .7)), fall = step(B, 171.6, 1.2), v = step(B, 170.3, .3); man.up.rotation.set(.5 * fall - .25 * v * (1 - fall), 0, -.3 * pulse(B, [169])); man.up.scale.y = 1 - .32 * fall; man.o.position.x += .22 * v; man.sing(plea ? singB(B, 150.6, 157) : Math.max(pulse(B, [168, 170]), .4 * raise * (1 - fall)));
    if (plea) man.wield(.1, 1.0, .52, -.15); else man.wield(lerp(lerp(0, -.35, chop), .5, fall), lerp(lerp(1.2, 2.05, raise), .45, fall), .55, lerp(lerp(lerp(-.2, -.7, raise), 1.25, chop), 1.5, fall), fall < .4);
    if (fall >= .4) man.reach([-.08, .95, .5], [.08, .95, .5]); if (!plea) solidMan();
  }
  if (plea) spot("mold", 0, .9, 1.4, man.o); else if (B < 161) spot("spark", -1.1, 1.5, .5, rats[0].o); else if (B < 165) spot("mold", 1.2, 1.5, .5, mold.o); else spot("wood", .9, 1.2, .7, man.o);
});

// Three choruses share one grid
[[176, 1, 195], [296, -1, 316], [360, 1, 380]].forEach(([c, s, n], i) => {
  moldFight(c, s, [c + 1, c + 2, c + 3, c + 4], c + 5, c + 8, c + 9);
  ratFight(c + 11, s, c + 18);
  heartFire(n, c + 23, c + 26, c + 27);
  doorKnock(c + 28, [c + 29, c + 30, c + 31], c + 34, i === 2 ? 396.4 : c + 38);
});

// The mop's head stays on the floor and reaches the end of each stroke on the beat. The handle leans from there to his hands, which hold fixed places on it.
const UP = new THREE.Vector3(0, 1, 0);
function sweep(B) {
  const w = Math.cos(B * PI), foot = new THREE.Vector3(.04 + .4 * w, 0, .84), along = new THREE.Vector3(.06 + .1 * w, 1.0, .5).sub(foot).normalize(), lean = Math.hypot(along.x, along.z); foot.y = .03 + .13 * Math.abs(along.x) + .03 * lean;
  man.up.rotation.set(.06, .16 * w, 0); man.sing(0); man.up.updateMatrix(); const inv = man.up.matrix.clone().invert(), grip = s => foot.clone().addScaledVector(along, s).applyMatrix4(inv).toArray(); man.reach(grip(.76), grip(1.06));
  man.o.updateWorldMatrix(true, false); mop.visible = true; mop.scale.copy(man.o.scale); mop.position.copy(foot).applyMatrix4(man.o.matrixWorld); mop.quaternion.setFromUnitVectors(UP, along).premultiply(man.o.quaternion);
}
// Break: the manager mops while the two masters train, one move a beat, mirroring each other
k(215, "bow", -1.0, .25, .2, .8); k(217, "horse", -1.0, .25, .2); k(218, "palms", -1.05, .2, .2, .6); k(219, "-block", -1.0, .1, .2, .5); k(220, "sweep", -1.05, .1, .2, .6); k(221, "gather", -1.0, .1, .2, .5); k(222, "sun", -1.0, .1, .2, .6, { leap: .45 }); k(223, "horse"); k(224, "bow", -1.0, .3, .2, .6); cam(215, 4.9, 0, 1.45);
ck(215, "bow", 1.05, -.25, .3); ck(217, "ready", 1.05, -.2, .3); ck(218, "-lash", 1.05, -.1, .3, .6); ck(219, "rise", 1.05, 0, .3, .5); ck(220, "open", 1.05, 0, .3, .7, { spin: 1 }); ck(221, "coil", 1.05, 0, .3, .5); ck(222, "sky", 1.05, 0, .3, .6, { spin: -1, leap: .45 }); ck(223, "ready"); ck(224, "bow", 1.05, -.3, .3, .6);
play(213, 227, B => { if (B > 223) fx.face = "smile"; if (lift(man.o, B, 217, 224.6, 0, -1.4, 0, .95)) { sweep(B); } if (B < 226) master(B, 215, 257); spot("spark", 0, 2.2, .6); });
// Break: they leap from Toronto and fly to Shanghai over the clouds, he in a flying kick, she on her violin
k(227, "horse", -.85, .15, .2, .8); k(228.5, "gather", -.85, .1, .2); [230, 232, 234, 236, 238, 240].forEach((b, i) => k(b, i % 2 ? "soar2" : "soar", -.7, .1, .2, i ? .7 : 1, { spin: i === 3 ? 1 : 0 })); k(242, "fly", -.8, .15, .2, .7); k(244, "gather", -.9, .2, .2, .6); hit(244, -.9, .1, .5, "spark", 1.6);
ck(227, "ready", .95, 0, .25, .8); ck(228.5, "coil", .95, 0, .25); ck(230, "rest", 1.0, .2, .25, 1); ck(244, "coil", .3, .1, -.6, 1.6); cam(227, 4.7, 0, 1.6); cam(231, 4.9, 0, 2.0, 0, 1.5); cam(244, 4.7, 0, 1.7, 0, 1);
play(225, 246, B => {
  air = 1.05 * ramp(B, 228.7, 230.2) * (1 - ramp(B, 242.6, 244)); const up = air / 1.05; air += .1 * up * Math.sin(B * PI);
  if (lift(toronto, B, 227, 234, 0, -1.55, 0, 1, 3.6)) toronto.position.x -= (wing + 2.4) * ramp(B, 230, 234); fx.squint = false;
  puffs.forEach((q, i) => { if (up < .02) return; const f = (B * (.09 + .02 * (i % 3)) + i / 6) % 1; q.visible = true; q.position.set((wing + .5) * (1 - 2 * f), [.35, 2.9, .75, 3.3, .3, 1.7][i] - 1.5 * (1 - up), [.9, -1, -.9, -1.2, 1.2, -1.3][i]); q.rotation.set(0, 0, 0); q.scale.setScalar(up * [1.25, .9, 1, .8, 1.1, .8][i]); });
  spot("spark", 0, 2.4, -.6, B < 234 ? toronto : shanghai);
});
play(234, 259, B => { if (lift(shanghai, B, 236, 256.8, 0, -1.5, 0, 1, 3.8)) shanghai.position.x += (wing + 2.4) * (1 - ramp(B, 235.5, 241.5)); });
play(226, 258, B => {
  if (!master(B, 215, 256.9)) return; const fly = ramp(B, 229, 230.2) * (1 - ramp(B, 242.4, 243.6)), song = B >= 252;
  if (fly > .3 || song) { claire.play(timeOf(B), 12.04); silk = fly > .3 || B > 255 ? 2 : 0; } claire.up.rotation.z += -.38 * fly;
  if (song) { claire.o.position.y += 1.15 * ramp(B, 254.5, 256) + .06 * Math.sin(B * PI); claire.up.rotation.z = -.22 * ramp(B, 254.5, 256) + .06 * Math.sin(B * PI / 2); }
});
// Now he's in Shanghai with dumplings piled up high: every kick and palm serves another round
k(246, "horse", -.9, .25, .1, .6); k(247, "fly", -.8, .2, .1, .6, { leap: .3 }); k(248, "palms", -.9, .25, .1, .6); k(249, "-kick", -.9, .2, .1, .7); k(250, "fly", -.8, .2, .1, .6, { leap: .4 }); cam(247, 4.6, .1, 1.6);
ck(246, "ready", .3, .1, -.6); ck(247, "open"); ck(248, "coil"); ck(249, "open", .3, .1, -.6, .6, { spin: 1 }); ck(250, "sky"); ck(252, "rest", 1.05, -.2, .3, 1);
play(244, 252, B => { fx.face = B > 246 ? null : "smile"; if (lift(steam.o, B, 246, 250.6, 1.4, .2, 0, 1.05)) steam.dump.forEach((q, i) => { const land = 247.5 + i * .25, u = clamp((B - land + .5) / .5), e = q.userData; q.visible = u > .02; q.position.set(lerp(-1.7, e.x, u), lerp(1.4, e.y, u) + .9 * Math.sin(u * PI), lerp(.35, e.z, u)); const sq = B > land ? Math.exp(-6 * (B - land)) : 0; q.scale.set(1 + .2 * sq, 1 - .3 * sq, 1 + .2 * sq).multiplyScalar(Math.min(1, u * 3)); }); spot("steam", 1.2, 1.9, .8, steam.o); });
// Claire picks up her violin and makes it fly; his flying kick rises beside her
k(252, "stand", -.85, .4, .1); k(254, "gather", -.85, .3, .1); k(256, "soar", -.75, .2, .1, .9); cam(251, 4.0, .2, 1.5); cam(255, 4.7, .1, 1.95, 0, 1.4);
play(250, 258, B => { if (B < 254) fx.face = "smile"; air = .95 * ramp(B, 255.1, 256) * (1 - ramp(B, 256.6, 257.5)); sing5(B, 253, 257.4); spot("note", .6, 2.7, .6, claire.o); });
// And the rats back home still tell the tale: one rat acts it out while the legend moves behind it
k(258, "still", 0, 0, -1.15, .8); k(262, "-punch", 0, 0, -1.15, .6); k(263, "punch", 0, 0, -1.15, .6); k(264, "-kick", 0, 0, -1.15, .8, { spin: -1 }); cam(258, 4.4, 0, 1.35); cam(262, 3.9, 0, 1.45);
play(257, 266, B => {
  lift(logs, B, 258, 264.8, 0, .75, 0, 1, .7); if (lift(fire.o, B, 258, 264.8, 0, .75, 0, 1.1, 1)) fire.list.forEach((f, i) => f.scale.set(1, .8 + .45 * Math.abs(Math.sin(B * PI * 1.5 + i * 1.7)), 1));
  rats.forEach((q, i) => { if (lift(q.o, B, 258 + i / 2, 264.8, [-1.3, 1.35, .8][i], [.6, .55, 1.45][i], i ? [0, -1, -2.3][i] : .35, 1.35)) { const p = pulse(B, [262, 263, 264]); q.pose({ hop: i ? .05 * hop(B) : .25 * p, sing: i ? 0 : singB(B, 257.6, 264.7), cheese: false, tilt: i ? 0 : .4 * (B > 263 && B < 264 ? -p : p), nod: i ? .12 * Math.sin(B * PI) : 0 }); } });
  const on = onStage(258, 264.8)(B); mood.warm = Math.max(mood.warm, .5 * on); mood.lamp = 8 * on * (1 + .2 * Math.sin(B * 7)); spot("fire", 0, .7, 1.1, fire.o);
});
// Of the door he marched right through
k(266, "horse", 0, 0, -1.65, .6); k(267, "gather", 0, 0, -1.65); k(268, "palms2", 0, 0, -1.6, .35); k(271, "stand", 0, 0, .8, 2.4); k(272, "horse", 0, 0, .8, .5); hit(268, 0, 1.6, -.1, "wood", 2); hit(272, 0, .1, .9, "spark", 1.2); cam(266, 4.6, 0, 1.6); cam(268, 3.9, 0, 1.6, 0, .3);
play(265, 274, B => { lift(door.o, B, 266, 272.6, 0, -.35, 0, 1.36, 3.7); door.leaf.rotation.y = 2.05 * step(B, 268.3, .3); fx.march = onStage(269, 271, .4)(B); spot("wood", 0, 1.6, .5, door.o); });
// Jade, happy birthday from me to you!  Then they play together
k(275, "gather", 0, 0, .3, .6); k(277, "open", 0, 0, .3, .4); hit(277, 0, 1.55, .9, "fire", 1.6); k(279, "give", 0, 0, .3, .6); k(281, "sun", 0, 0, .3, .4); hit(281, 0, 1.6, .9, "fire", 1.4); cam(275, 2.9, 0, 1.75); cam(278, 4.0, .25, 1.5); cam(281, 4.4, .2, 1.5, 0, .4);
play(274, 285, B => {
  if (B > 276.4) fx.face = "smile";
  medal = Math.max(medal, step(B, 277, .3) * (1 - ramp(B, 283.4, 284)) * (1 + .4 * pulse(B, [277, 281]))); mood.warm = Math.max(mood.warm, .55 * onStage(277, 283)(B));
  if (lift(claire.o, B, 278, 999, lerp(1.2, 1.0, step(B, 285, .8)), .3, -.35, 1.12) && B < 284) { claire.rest(); claire.reach([-.3, 1.0 + .16 * beat(timeOf(B)), .36], [.3, 1.0 + .16 * beat(timeOf(B)), .36]); claire.up.rotation.z = .05 * Math.sin(B * PI / 2); }
  if (B > 277.6 && B < 284) { const u = clamp(B - 278), p = hand(jade.handL).clone().add(hand(jade.handR)).multiplyScalar(.5), d = step(B, 281, .4); peach.visible = true; peach.position.set(p.x, lerp(p.y - .15, 0, d), lerp(p.z + .1, 1.35, d)); peach.scale.setScalar(.85 * ramp(B, 277.6, 278.4) * (1 - ramp(B, 283, 283.9))); peach.rotation.set(0, 0, 0); }
  spot("fire", 0, 1.5, 1, peach);
});
duet(285, 294.6, 278);
// Break: rats return for more, and two masters answer. Then, side by side in the winter, they finish the form together
ratFight(335, 1, 343, { X: .7, ally: true });
ck(334, "ready", -.95, .1, .2); ck(335, "open"); ck(336, "coil"); ck(337, "ready"); ck(338, "-lash", -.95, 0, .2, .6, { spin: -1 }); ck(339, "open"); ck(341, "sky", -.95, .1, .2, .7, { spin: 1 });
k(344.5, "horse", .85, -.1, .1, .8); k(346, "block", .85, 0, .1); k(347, "palms", .85, 0, .1, .6); k(348, "gather", .85, 0, .1); k(350, "open", .85, 0, .1, .4); k(352, "sun", .85, 0, .1, .5, { leap: .4 }); k(354, "horse", .85, 0, .1); k(356, "bow", .85, -.35, .1, .8); k(358.5, "horse", 0, 0, 0); hit(350, .85, 1.55, .6, "fire", 1.6); hit(352, .85, 1.6, .6, "fire", 1.8); cam(345, 4.9, 0, 1.5); cam(352, 4.8, 0, 1.6, 0, .4);
ck(344.5, "ready", -1.0, .1, .2, .8); ck(346, "rise", -1.0, 0, .2); ck(347, "-lash", -1.0, 0, .2, .6); ck(348, "coil", -1.0, 0, .2); ck(350, "open", -1.0, 0, .2, .4); ck(352, "sky", -1.0, 0, .2, .6, { spin: 1, leap: .4 }); ck(354, "ready", -1.0, 0, .2); ck(356, "bow", -1.0, .35, .2, .8);
play(332, 360, B => { master(B, 334, 358); if (B < 343) return; if (B > 354.5 && B < 357.6) fx.face = "smile"; flurry = Math.max(flurry, onStage(346, 351, 1.5)(B)); mood.cold = Math.max(mood.cold, onStage(346, 350, 1.5)(B)); medal = Math.max(medal, step(B, 350, .3) * (1 - ramp(B, 357.4, 358)) * (1 + .4 * pulse(B, [350, 352]))); const w = step(B, 352) * (1 - ramp(B, 357, 358.4)); mood.warm = Math.max(mood.warm, .8 * w); fx.glow = Math.max(fx.glow || 0, .14 * w); spot("fire", .85, 1.6, .7); });
// The last note: 33 at his heart
k(397, "gather", 0, 0, .1, .8); k(398, "open", 0, 0, .2, .35); hit(398, 0, 1.55, .8, "fire", 2.2); cam(396.5, 3.6, 0, 1.55); cam(398, 3.3, 0, 1.55, 0, .4);
play(395, 9999, B => { const on = step(B, 398, .4); if (B > 399) fx.face = "smile"; medal = Math.max(medal, on * (1.15 + .5 * pulse(B, [398]))); mood.warm = Math.max(mood.warm, on); mood.ray = .8 * on; fx.glow = Math.max(fx.glow || 0, .1 * on); spot("fire", 0, 1.6, .9); });

for (const list of [KEYS, CKEYS, HITS, CAMS]) list.sort((p, q) => (p.b ?? p[0]) - (q.b ?? q[0]));
for (const list of [KEYS, CKEYS]) list.forEach((q, i) => { for (const j of [2, 3, 4]) q[j] ??= list[i - 1][j]; if (i) q[5] = Math.min(q[5], Math.max(.12, q[0] - list[i - 1][0])); });   // never start a move before the last one lands

// Wind up, whip through an arc, snap onto the beat, settle: the rhythm of a kung fu film.
function keyAt(B, list = KEYS) {
  let i = list.length - 1; while (i && list[i][0] - list[i][5] > B) i--;
  const q = list[i], p = list[Math.max(0, i - 1)], u = clamp((B - q[0] + q[5]) / q[5]), after = Math.max(0, B - q[0]), m = u * u * (3 - 2 * u), soft = WET.includes(bare(q[1])) || q[5] > .9;
  const t = lead => { const v = clamp(u * (1 + lead)); return v < 1 ? (soft ? v * v * (3 - 2 * v) : v * v * (2.9 * v - 1.9)) : 1 + (soft || lead ? 0 : .07 * Math.sin(after * 11) * Math.exp(-4 * after)); };
  return { from: p[1], to: q[1], t, u, after, start: q[0] - q[5], leap: q[7], stride: i ? Math.abs(q[2] - p[2]) + Math.abs(q[4] - p[4]) : 0,
    at: { x: lerp(p[2], q[2], m), ry: lerp(p[3], q[3], m) + q[6] * 2 * PI * (m - 1), z: lerp(p[4], q[4], m), y: q[7] * Math.sin(PI * u) + air } };
}
const SPARKS = { jade: 0, spark: 1, mold: 2, water: 3, fire: 1, wood: 4 }, PER = 12;
function drawHits(B) {
  const used = [0, 0, 0, 0, 0]; rings.forEach(r => { r.visible = false; }); let n = 0;
  for (const h of HITS) {
    const u = (B - h.b) * BEAT.period; if (u < 0 || u > .9) continue;
    if (n < rings.length && u < .32) { const r = rings[n++], e = 1 - (1 - u / .32) ** 2; r.visible = true; r.position.set(h.x, h.y, h.z + .1); r.scale.setScalar((.15 + .75 * e) * Math.sqrt(h.power)); r.material.opacity = .85 * (1 - u / .32); r.quaternion.copy(camera.quaternion); r.rotateZ(h.b * 2.4 - 6 * u); }
    const c = SPARKS[h.kind] ?? 1, m = bits[c];
    for (let i = 0; i < PER && used[c] < 48; i++) { const a = i / PER * 2 * PI + rnd(h.b + i), v = (1.4 + 2.2 * rnd(h.b * 3 + i)) * Math.sqrt(h.power); inst(m, used[c]++, h.x + Math.cos(a) * v * u, Math.max(.02, h.y + Math.sin(a) * v * u + .6 * u - 4 * u * u), h.z + .2 + 1.3 * u * rnd(i + 9), .055 * (.5 + rnd(i + h.b)) * (1 - ramp(u, .45, .9)), i + u * 9); }
  }
  bits.forEach((m, i) => { m.visible = used[i] > 0; m.count = used[i]; m.instanceMatrix.needsUpdate = true; });
}
function perform(T, now) {
  const B = beatOf(T), b = beat(T); for (const p of props) p.visible = false;
  fx = {}; medal = rain = flurry = blaze = air = silk = 0; solids = []; mood = { cold: 0, warm: 0, ray: 0, lamp: 0, ink: 0 }; man.staff.visible = false; for (const p of props) p.userData.grown = 1; door.leaf.rotation.y = 0; for (const p of [man, claire]) { p.up.rotation.set(0, 0, 0); p.up.scale.set(1, 1, 1); }
  const pre = () => { for (const s of SCENES) if (B >= s.a && B <= s.b) { const was = focus; s.draw(B); if (B < s.a + 1.1 || B > s.b - .4) focus = was; } };      // a tap answers for the scene in progress, not one still arriving
  pre(); const f = fx, key = keyAt(B);                           // first pass gathers this moment's effects, second places what his hands hold
  jade.solids = solids.map(s => { s.o.updateWorldMatrix(true, false); return { ...s, mat: s.o.matrixWorld.clone(), inv: s.o.matrixWorld.clone().invert(), size: s.o.scale.z }; });
  jade.update(key, key.at, T, b, { ...f, medal, glow: (f.glow || 0) + .05 * blaze + .06 * poke }); rain = flurry = 0; pre();
  if (f.holy > .01) { halo.visible = true; hand(jade.head); halo.position.set(W.x, W.y + .02, W.z - .3); halo.rotation.set(0, 0, 0); halo.scale.setScalar(f.holy * (1 + .05 * b)); mood.ray = Math.max(mood.ray, .55 * f.holy); mood.ink *= 1 - .7 * f.holy; }
  if (focus.obj && poke > .01) focus.obj.scale.multiplyScalar(1 + .14 * poke);
  if (rain > .01) { water.visible = true; for (let i = 0; i < 70; i++) { const g = (T * 1.15 + rnd(i)) % 1, x = -1.35 + 3 * rnd(i + 90); inst(water, i, x, Math.max(.3, 4.6 - 4.6 * g * g), Math.abs(x) < .6 ? -.45 : -.3 + .7 * rnd(i + 30), rain * (.6 + .6 * rnd(i + 8)), 0, rain * (1.2 + g * 2)); } water.instanceMatrix.needsUpdate = true; }
  if (blaze > .01) { ringFire.o.visible = true; ringFire.o.position.set(0, 0, .1); ringFire.list.forEach((q, i) => q.scale.set(1.3, blaze * (1.5 + .7 * Math.abs(Math.sin(B * PI + i * 1.3))), 1.3)); }
  if (flurry > .01) { flakes.visible = true; for (let i = 0; i < 60; i++) { const g = (T * (.1 + .07 * rnd(i)) + rnd(i + 200)) % 1; inst(flakes, i, (rnd(i + 20) - .5) * 5 + Math.sin(T + i) * .15, 4.8 * (1 - g), (rnd(i + 50) - .5) * 3.4, i < 60 * flurry ? .024 + .026 * rnd(i + 7) : 0); } flakes.instanceMatrix.needsUpdate = true; }
  if (f.snow > .01) { drift.visible = true; drift.position.set(0, -.02, 0); drift.scale.set(2.38, .13 * f.snow, 2.38); }
  if (mood.ray > .01) { rays.visible = true; rays.material.opacity = mood.ray; rays.position.x = key.at.x; rays.rotation.z = B * .06; rays.scale.setScalar(.9 + .2 * mood.ray + .05 * b); }
  const lamp = mood.lamp ? mood.lamp * .3 : 1.1 * medal + 1.2 * mood.ray; LIGHT.uInnerC.value.setRGB(lamp, .62 * lamp, .16 * lamp); LIGHT.uInner.value.set(mood.lamp ? 0 : key.at.x, mood.lamp ? .7 : 2.9, mood.lamp ? 1.1 : key.at.z + 2.2);
  SHADE.uniforms.uFloor.value = .006 + .115 * (f.snow || 0); grow(); gather();
  drawHits(B); drawStrokes(B);
}

// ---------- chips of stone ----------
const flying = { chips: [], crumbs: [] };
function burst(kind, n, from, spread, size, speed) {
  const now = wall0();
  for (let i = 0; i < n; i++) flying[kind].push({ t: now, p: from.clone().add(new THREE.Vector3((Math.random() - .5) * spread[0], (Math.random() - .5) * spread[1], (Math.random() - .5) * spread[2])), v: new THREE.Vector3((Math.random() - .5) * speed, 1 + Math.random() * speed * .6, .4 + Math.random() * speed * .5), s: size * (.4 + Math.random() * .9), r: Math.random() * 9 });
  flying[kind].splice(0, Math.max(0, flying[kind].length - (kind === "chips" ? 70 : 50)));
}
function drawChips(now) {
  for (const [kind, m] of [["chips", chips], ["crumbs", crumbs]]) {
    const l = flying[kind] = flying[kind].filter(c => now - c.t < 1.5); m.visible = l.length > 0; m.count = l.length;
    l.forEach((c, i) => { const u = now - c.t; inst(m, i, c.p.x + c.v.x * u, Math.max(-.5, c.p.y + c.v.y * u - 5.2 * u * u), c.p.z + c.v.z * u, c.s * (1 - ramp(u, 1, 1.5)), c.r + u * 7); }); m.instanceMatrix.needsUpdate = true;
  }
}

// ---------- carving sounds: a scrape of grit and the ring of jade ----------
let ac = null, grit = null;
function tone(f, dur, vol, type = "sine", wait = 0) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(freq, q, dur, vol, type = "bandpass", wait = 0) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + wait; s.buffer = grit; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * .4, dur + .02);
}
function carveSound(step, heavy) {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); grit = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = grit.getChannelData(0); let hold = 0;
    for (let i = 0; i < d.length; i++) { if (i % 90 === 0) hold = Math.random() ** 2; d[i] = (Math.random() * 2 - 1) * (.25 + hold); }
  }
  ac.resume();
  for (const w of [0, .07, .13]) noise(3400 + 900 * Math.random(), 1.2, .09, heavy ? .3 : .22, "bandpass", w);
  if (heavy) { noise(420, .8, .32, .75, "lowpass"); tone(92, .22, .4); }
  const f = [587, 659, 784, 880, 988, 1175, 1319, 1568, 1760][step % 9];
  [[1, .2, 1.1], [2.76, .09, .6], [5.4, .045, .32]].forEach(([k, v, d]) => tone(f * k, d, v, "sine", .03));
}

// Each tap also answers the lyric of the moment, with that thing's own sound and splash.
const VOICES = {
  wood: () => { noise(300, 1, .16, .6, "lowpass"); tone(150, .14, .35); }, mold: () => { noise(700, .7, .2, .4, "lowpass"); tone(80, .2, .3); },
  water: () => [1500, 1100, 1900].forEach((f, i) => tone(f, .12, .08, "sine", i * .05)), note: () => [784, 988, 1175].forEach((f, i) => tone(f, .5, .09, "triangle", i * .06)),
  squeak: () => tone(2300, .09, .08, "triangle"), snow: () => noise(6000, .6, .25, .15), leaf: () => noise(2400, .8, .1, .3), steam: () => noise(4500, .5, .4, .16),
  fire: () => [[196, 1.6, .22], [392, 1.3, .14], [588, 1, .09]].forEach(([f, d, v]) => tone(f, d, v)), spark: () => tone(1568, .5, .1), jade: () => {} };
const SPLASH = { mold: "crumbs" };
function answer() { pokeAt = wall0(); VOICES[focus.kind]?.(); burst(SPLASH[focus.kind] || "chips", 10, focus.at, [.5, .5, .2], .06, 3.4); }
let pokeAt = -9;

// ---------- taps and playback ----------
const song = new Audio(); let phase = 0, since = wall0() - 10, idle = wall0() - 10, last = 0, lastNow = 0, done = 0, carved = {};
song.preload = "auto"; { const raw = $("audio").textContent.trim(); if (raw) fetch("data:audio/mpeg;base64," + raw).then(r => r.blob()).then(b => { song.src = URL.createObjectURL(b); }); else song.src = "song.mp3"; $("audio").remove(); }
song.addEventListener("ended", () => { phase = 4; idle = wall0(); });
document.addEventListener("visibilitychange", () => { if (phase === 3) document.hidden ? song.pause() : song.play().catch(() => {}); });
const nextPart = () => PARTS.find(p => !(p in carved));

function tap() {
  const now = wall0();
  if (phase === 4) { phase = 0; carved = {}; done = 0; last = 0; song.currentTime = 0; since = now - 10; idle = now - 2; return; }
  if (phase < 3) {                                              // every tap counts, however fast: each one uncovers its own words
    phase++; since = now; idle = now; carveSound(phase - 1, true);
    burst("crumbs", 40, new THREE.Vector3(0, [2.1, 1.25, .6][phase - 1], .8), [1.7, .7, .3], .11, 4);
    if (phase === 3) { cracks = 0; song.currentTime = 0; last = 0; lastNow = now; song.play().catch(() => { phase = 2; }); }
    return;
  }
  if (song.paused) song.play().catch(() => {});
  if (phase === 3 && beatOf(last) < 4.5) { if (beatOf(last) < 3) { since = now; carveSound(2, false); } return; }   // the title keeps its moment
  idle = now; const p = nextPart();
  carveSound(3 + ++done, false); answer();
  if (p) { burst("chips", 16, jade.part(p), [.4, .4, .2], .085, 3.2); carved[p] = now; }
}
addEventListener("pointerdown", e => { e.preventDefault(); tap(); }, { passive: false });

function songTime(now) {
  if (phase === 4) return END; if (phase < 3) return 0;
  const guess = song.paused ? last : last + (now - lastNow), real = song.currentTime;
  last = Math.abs(guess - real) > .12 ? real : guess; lastNow = now; return last;
}

// ---------- hint: a dashed circle and a hand, no words ----------
const hint = $("hint"), P3 = new THREE.Vector3();
function drawHint(now, T) {
  const part = nextPart(), wait = phase === 0 ? .4 : phase < 3 ? 2.2 : 6;
  const on = now - idle > wait && (phase < 3 || phase === 4 || (part && T > 6 && T < 186));
  hint.style.opacity = on ? 1 : 0; if (!on) return;
  if (phase === 0) P3.copy(PEEK).add(boulder.position); else if (phase === 1) P3.set(.45, 1.15, .8); else if (phase === 2) P3.set(.35, .6, .8); else P3.copy(jade.part(part || "chest"));
  P3.project(camera); hint.style.transform = `translate(${(P3.x + 1) / 2 * innerWidth}px, ${(1 - P3.y) / 2 * innerHeight}px)`;
}

// ---------- frame ----------
const tablet = new Tablet(BRUSH, wood, brass); tablet.first = LINES[0];
// The stage and the tablet each get their own space, so words never cover the story: tablet below, or beside it on a phone held sideways.
let area = { x: 0, y: 0, w: innerWidth, h: innerHeight };
function look(T, now) {
  const B = beatOf(T); let i = CAMS.length - 1; while (i && CAMS[i][0] - CAMS[i][5] > B) i--;
  const q = CAMS[i], p = CAMS[Math.max(0, i - 1)], u = ramp(B, q[0] - q[5], q[0]), v = j => lerp(p[j], q[j], u);
  let w = v(1), x = v(2), y = v(3), yaw = v(4), jolt = 0;
  if (phase < 3) { w = 3.2; x = yaw = 0; y = 1.45; }
  else for (const h of HITS) { const a = (B - h.b) * BEAT.period; if (a > 0 && a < .6) jolt += h.power * Math.exp(-9 * a); }
  w *= 1 - .035 * Math.min(2, jolt) - .008 * beat(T);
  const asp = area.w / area.h, t = Math.tan(14 * PI / 180), dist = Math.max(w / 2 / (t * asp), (w + .9) / 2 / t);
  wing = dist * t * asp * 1.12 + Math.abs(x) + .9; y += asp < 1 ? 0 : -.25; x += .02 * jolt * Math.sin(now * 70); y += .02 * jolt * Math.cos(now * 83);
  camera.aspect = asp; yaw *= 1.6; camera.position.set(x + Math.sin(yaw) * dist, y + dist * .115, Math.cos(yaw) * dist); camera.lookAt(x, y, 0); camera.setViewOffset(area.w, area.h, -area.x, -area.y, innerWidth, innerHeight); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
let shown = null, edge = 2.2, seenAt = 0, cracks = 0;
const EDGE = [2.2, .25, -.62, -2.2];                            // how far down the mold is wiped after each tap: The Legend / of Jade / 33
const COLD = new THREE.Color(.78, .92, 1.1);
function render(T, now) {
  const u = now - since;
  PARTS.forEach((p, i) => { const auto = 1 - ramp(T, 186 + i * .35, 187 + i * .35); jade.raw[p] = Math.min(auto, p in carved ? 1 - .97 * ramp(now, carved[p], carved[p] + .45) : 1); });
  poke = Math.exp(-7 * (now - pokeAt)); look(T, now); perform(phase >= 3 ? T : -9, now);
  const b = boulder.u, B = phase >= 3 ? beatOf(T) : -9, aim = EDGE[Math.min(phase, 3)];
  edge = still || aim > edge ? aim : edge + (aim - edge) * (1 - Math.exp(-7 * Math.min(.1, now - seenAt))); seenAt = now; b.uEdge.value = edge; b.uOpen.value = .3 + .012 * Math.sin(now * 3);
  b.uCut.value = B < 3 ? 3 : B < 4 ? lerp(1.6, .3, ramp(B, 3, 3.4)) : lerp(.3, -1.8, ramp(B, 4, 4.5));
  boulder.visible = B < 4.5; boulder.coat.visible = edge > -1.9; jade.o.visible = B >= 3;
  const jolt = Math.exp(-u * 7) * Math.sin(u * 60) * .03 + (B > 0 ? .03 * pulse(B, [1, 2, 2.5]) * Math.sin(now * 70) : 0); boulder.position.x = boulder.visible ? jolt : 0;
  if (phase === 3 && !still) for (const [i, at] of [3, 4].entries()) if (cracks === i && B >= at) { cracks++; if (B < at + 1) { carveSound(1 + i, true); burst("chips", i ? 70 : 42, new THREE.Vector3(0, i ? 1 : 2.2, .5), i ? [2, 1.8, .9] : [1.7, 1.1, .8], .22, 5 + i); } }
  drawChips(now);
  mood.ink *= (1 - mood.warm) * (1 - mood.cold); ["a", "b", "c"].forEach((n, i) => sky.material.uniforms[n].value.copy(SILK.plain[i]).lerp(SILK.ink[i], mood.ink).lerp(SILK.cold[i], mood.cold).lerp(SILK.warm[i], mood.warm * .9));
  LIGHT.uSun.value.setRGB(1.3, 1.17, .97).lerp(COLD, mood.cold * .8).multiplyScalar(1 - .14 * mood.ink); LIGHT.uFill.value = .22 - .1 * mood.ink;
  const l = phase >= 3 && LINES.find(([a, e]) => T >= a - .12 && T < e), text = l ? l[2] : "";
  if (text !== shown) { shown = text; $("line").textContent = text; }
  drawHint(now, T); renderer.clear(); renderer.render(scene, camera);
  camera.layers.set(1); scene.overrideMaterial = SHADE; scene.matrixWorldAutoUpdate = false; renderer.render(scene, camera); camera.layers.set(0); scene.overrideMaterial = null; scene.matrixWorldAutoUpdate = true;      // the shadows
  tablet.render(renderer, l, T, phase < 3 ? 0 : clamp((beatOf(T) - 9) / 3));
}
const SHARP = Math.min(devicePixelRatio || 1, 2), modest = (navigator.deviceMemory || 8) <= 3; let ratio = modest ? .7 : SHARP;      // a modest tablet starts where it would settle, so it never re-cuts the picture mid-song
function fit() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); area = tablet.fit(innerWidth, innerHeight, parseFloat(getComputedStyle($("safe")).paddingBottom) || 0, ratio); }
addEventListener("resize", fit); fit();
let still = false, busy = 0, pace = .016, since0 = 0, prev = 0;
function frame() {
  if (still) return;
  const now = wall0(), dt = now - prev; prev = now;
  pace = lerp(pace, Math.min(dt, .4), .1); if (++since0 > 25 && pace > .034 && ratio > .7) { ratio = Math.max(.7, ratio * .84); pace = .025; since0 = 0; fit(); }   // stay smooth on older tablets
  render(songTime(now), now); busy = lerp(busy, wall0() - now, .1); requestAnimationFrame(frame);
}
// Rehearse behind the curtain: draw every toy once at postage-stamp size, so no shader or shape has to be prepared mid-song.
{ built.start = Math.round(performance.now()); const all = [], cull = [], trial = G(new THREE.Mesh(chips.geometry, SHADE), new THREE.InstancedMesh(chips.geometry, SHADE, 1));
  scene.add(trial); scene.traverse(o => { if (!o.visible) { o.visible = true; all.push(o); } if (o.frustumCulled) { o.frustumCulled = false; cull.push(o); } });
  renderer.setViewport(0, 0, 8, 8); renderer.render(scene, camera); fit(); trial.removeFromParent(); all.forEach(o => { o.visible = false; }); cull.forEach(o => { o.frustumCulled = true; }); }
built.end = Math.round(performance.now());
frame(); requestAnimationFrame(() => $("curtain").classList.add("open"));
removeEventListener("pointerdown", early); for (let i = 0; i < Math.min(2, early.n); i++) tap();      // touches made while loading count too; the third stays, because it starts the song

window.card = { built, get busy() { return busy * 1000; }, get ratio() { return ratio; }, story: () => focus.kind, song, tap, jade, get phase() { return phase; }, get edge() { return edge; }, get carved() { return Object.keys(carved).length; }, get ready() { return !!eng.ready && !!tablet.warm; }, time: () => songTime(wall0()), hintOn: () => hint.style.opacity === "1",
  still(p, T, parts = 0) { $("curtain").style.display = "none"; still = true; phase = p; since = wall0() - 10; idle = wall0() - 10; carved = Object.fromEntries(PARTS.slice(0, parts).map(q => [q, 0])); render(T, wall0()); },
  pose(T) { still = true; $("curtain").style.display = "none"; phase = 3; look(T, 0); perform(T, 0); scene.updateMatrixWorld(true); return [jade.handL, jade.handR, jade.footL, jade.footR].map(h => h.getWorldPosition(new THREE.Vector3()).toArray()); },
  offbeat: () => [...KEYS, ...CKEYS, ...HITS.map(h => [h.b, "hit"])].filter(q => q[0] > 0 && q[0] * 2 % 1).map(q => q[0] + " " + q[1]),
  // how deep any hand, forearm, foot or shin sinks into a solid thing, or into the guitar's front, at this moment
  clip(T) {
    card.pose(T); const out = [], v = new THREE.Vector3(), l = new THREE.Vector3(), list = jade.solids.map(s => ["solid", s.inv, s.size, s.x0, s.x1, s.y0, s.y1, s.z]);
    if (fx.strum > .95) { guitar.updateWorldMatrix(true, false); list.push(["guitar", guitar.matrixWorld.clone().invert(), 1, -.4, .24, -.2, .2, .085]); }
    for (const [name, inv, size, x0, x1, y0, y1, z] of list) for (const [part, limb, r] of [["left hand", jade.armL, .13], ["right hand", jade.armR, .13], ["left foot", jade.legL, .13], ["right foot", jade.legR, .13]]) for (const u of [.35, .7, 1]) {
      if (name === "guitar" && part !== "right hand") continue; v.copy(limb.mid).lerp(limb.end, u); jade.root.localToWorld(v); l.copy(v).applyMatrix4(inv); const deep = (z - l.z) * size + (u < 1 ? .09 : r); if (l.x > x0 && l.x < x1 && l.y > y0 && l.y < y1 && deep > .08) out.push(`${name} ${part} ${u} ${deep.toFixed(2)}`); }
    return out;
  },
  // which toys are on screen now, where, and how big: used to catch anything that appears, vanishes or jumps in plain sight
  seen(T) {
    card.pose(T); const v = new THREE.Vector3(), out = {}; props.forEach((o, i) => { if (!o.visible || o.isInstancedMesh || o === rays || o === drift || o === books.o || o === ringFire.o || o === halo) return; o.getWorldPosition(v); const { x, y, z } = v, s = Math.min(o.scale.x, o.scale.y); v.y += .6 * s; v.project(camera); if (Math.abs(v.x) < .98 && Math.abs(v.y) < 1) out[i] = [x, y, z, s, v.x, v.y]; });
    books.list.forEach((q, i) => { if (!books.o.visible || !q.visible) return; v.copy(q.position).project(camera); if (Math.abs(v.x) < .95 && Math.abs(v.y) < 1) out["book" + i] = [...q.position.toArray(), 1, v.x, v.y]; }); return out;
  },
  names: () => props.map(o => Object.entries({ rat0: rats[0].o, rat1: rats[1].o, rat2: rats[2].o, mold: mold.o, manager: man.o, claire: claire.o, wall, door: door.o, cabbage: veg, mop, guitar, scroll, fire: fire.o, logs, steamers: steam.o, shanghai, toronto, peach }).find(e => e[1] === o)?.[0] || (rocks.includes(o) ? "rock" : "other")),
  // draw calls, triangles and script time for one moment, and which things the triangles belong to
  cost(T, p = 3) {
    renderer.info.autoReset = false; card.still(p, T, 6); renderer.info.reset(); const t = performance.now(); card.still(p, T + .01, 6); const ms = performance.now() - t, { calls, triangles } = renderer.info.render, by = {};
    const tri = o => { let n = 0; o.traverseVisible(m => { if (m.geometry) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n); };
    scene.children.forEach(o => { if (o.visible) { const name = Object.entries({ jade: jade.o, stand, boulder, claire: claire.o, manager: man.o, mold: mold.o, wall, door: door.o, books: books.o, guitar, steam: steam.o, shanghai, toronto, halo, rat: rats[0].o }).find(e => e[1] === o)?.[0] ?? "other"; by[name] = (by[name] || 0) + tri(o); } });
    return { calls, triangles, ms: +ms.toFixed(1), programs: renderer.info.programs.length, by };
  },
  words: () => tablet.report(), live() { still = false; phase = 0; carved = {}; done = 0; since = idle = wall0() - 10; frame(); }, props: () => props.filter(p => p.visible).length };
