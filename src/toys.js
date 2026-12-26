// Supporting cast and props. Every toy stands on y = 0 and faces +z.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { S, stone, ball, cube, cap, cyl, cone, ring, lathe, tube, M, G, J, crowd, Limb, clamp, lerp, ramp, rnd } from "./stone.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const slab = (w, h, d, r = .04) => {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelSize: r, bevelThickness: r, bevelSegments: 1 });
  g.translate(0, 0, -(d / 2 - r)); return g;
};
const extrude = (pts, d, mat) => {
  const s = new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]].map(p => new THREE.Vector2(...p))).getPoints(26));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }); g.translate(0, 0, -d / 2);
  return M(g, mat);
};
const eyes = (x, y, z, r) => [-1, 1].map(s => G(M(ball, S.whiteJade, [s * x, y, z], [r, r * 1.15, r * .6]), M(ball, S.obsidian, [s * x, y, z + r * .42], [r * .5, r * .62, r * .35])));

const claws = (x, y, z, down = 0) => [-1, 0, 1].map(i => M(cone(.017, .1, 8), S.whiteJade, [x + i * .045, y, z], 1, [PI / 2 + down, 0, 0]));

// A hunched, clawed rat with bared fangs and cinnabar eyes.
export function rat() {
  const m = S.smoky, o = new THREE.Group(), body = J(new THREE.Group());
  body.add(M(ball, m, [0, .3, -.12], [.25, .28, .33]), M(ball, m, [0, .43, .04], [.2, .21, .2]));
  for (let i = 0; i < 6; i++) { const a = -.5 + i * .36; body.add(M(cone(.05, .17, 6), S.obsidian, [0, .33 + .3 * Math.cos(a), -.08 - .34 * Math.sin(a)], 1, [-a - .5, 0, 0])); }
  const head = J(G(M(ball, m, [0, 0, 0], [.18, .15, .2]), M(cone(.12, .36), m, [0, -.02, .24], 1, [PI / 2, 0, 0]), M(ball, S.obsidian, [0, -.01, .42], [.035, .03, .03])));
  for (const s of [-1, 1]) head.add(M(ball, m, [s * .17, .15, -.07], [.1, .15, .035], [-.3, 0, -s * .5]), M(ball, S.carnelian, [s * .175, .15, -.045], [.06, .1, .02], [-.3, 0, -s * .5]),
    M(ball, S.ember, [s * .1, .055, .14], [.05, .04, .035], [0, 0, s * .4]), M(ball, S.obsidian, [s * .105, .055, .172], [.011, .034, .012]), M(cap(.026, .11), S.obsidian, [s * .1, .105, .15], 1, [0, 0, PI / 2 + s * .5]),
    M(cone(.02, .12, 8), S.whiteJade, [s * .04, -.1, .31], 1, [PI, 0, 0]));
  const jaw = J(G(M(ball, m, [0, -.02, .1], [.075, .028, .15]), M(ball, S.carnelian, [0, .002, .12], [.05, .015, .11]), ...[-1, 1].map(s => M(cone(.014, .07, 8), S.whiteJade, [s * .04, .03, .2]))));
  jaw.position.set(0, -.08, .08); head.add(jaw); head.position.set(0, .6, .2); body.add(head);
  const arms = [-1, 1].map(s => { const a = J(G(M(cap(.045, .2), m, [0, -.02, .1], 1, [PI / 2, 0, 0]), ...claws(0, -.02, .27))); a.position.set(s * .2, .42, .1); a.rotation.y = -s * .2; body.add(a); return a; });
  for (const s of [-1, 1]) body.add(M(ball, m, [s * .19, .16, -.08], [.1, .16, .17]), M(ball, m, [s * .19, .04, .08], [.08, .045, .15]), ...claws(s * .19, .03, .24));
  body.add(M(tube([[0, .16, -.4], [.12, .19, -.58], [.1, .22, -.76], [-.06, .27, -.86], [-.12, .35, -.84], [-.04, .43, -.8], [.06, .45, -.8]], .03, 14), S.blush));
  const cheese = J(new THREE.Group()), cs = new THREE.Shape(); cs.moveTo(-.16, 0); cs.lineTo(.16, 0); cs.lineTo(.16, .15); cs.lineTo(-.16, .03);
  const cg = new THREE.ExtrudeGeometry(cs, { depth: .14, bevelSize: .01, bevelThickness: .01, bevelSegments: 1 }); cg.translate(0, 0, -.07);
  cheese.add(M(cg, S.bronze), M(ball, S.ochre, [.07, .055, .08], .025), M(ball, S.ochre, [-.03, .035, .08], .017)); cheese.position.set(0, .3, .42); body.add(cheese);
  const bag = J(G(M(slab(.36, .26, .16), S.carnelian), M(ring(.06, .016, PI), S.gold, [0, .13, 0]), M(slab(.05, .28, .17, .01), S.gold, [-.1, 0, 0]), M(slab(.05, .28, .17, .01), S.gold, [.1, 0, 0])));
  bag.position.set(.42, .15, .1); o.add(body, bag);
  return { o, body, head, jaw, cheese, bag,
    pose({ hop = 0, sing = 0, tilt = 0, nod = 0, lunge = 0, claw = [0, 0], cheese: c = true, bag: b = false }) {
      body.position.y = hop; body.rotation.set(-.5 * lunge, 0, tilt); head.rotation.x = nod - sing * .25 + .3 * lunge; jaw.rotation.x = .12 + .75 * sing;
      arms.forEach((a, i) => { a.rotation.x = -claw[i] - 1.1 * lunge - .25 * sing + (i ? .15 : -.15) * Math.sin(hop * 30); }); cheese.visible = c; bag.visible = b; bag.position.y = .15 + hop * .7;
    } };
}

// The mold is a horned demon mask, like the taotie on old bronzes, wreathed in curling tendrils.
export function mold() {
  let g = new THREE.IcosahedronGeometry(1, 7); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .88 + .08 * Math.sin(x * 6 + 1) * Math.sin(y * 7) + .07 * Math.sin(z * 8 + x * 5); p.setXYZ(i, x * k, y * k, z * k * .5); }
  g.computeVertexNormals();
  const o = new THREE.Group(), face = new THREE.Group(), arms = []; o.add(M(g, S.onyx, [0, 0, 0], .62));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 2 * PI + .35, dir = i % 2 ? 1 : -1, pts = [];
    for (let j = 0; j <= 11; j++) { const u = j / 11, w = dir * u * u * 6.2, r = .34 * (1 - u * .72); pts.push([.42 * u + r * Math.sin(w) * u, dir * r * (1 - Math.cos(w)) * u, .1 * u]); }
    const arm = J(G(M(tube(pts, .075, 13), S.onyx), M(ball, S.onyx, pts[11], .085))); arm.position.set(Math.cos(a) * .48, Math.sin(a) * .46, -.06 + .04 * (i % 3)); arm.rotation.z = a; arm.userData.a = a; arms.push(arm); o.add(arm);
  }
  const pupils = [], brows = [];
  for (const s of [-1, 1]) {
    const pu = J(M(ball, S.obsidian, [s * .2, .1, .375], [.02, .07, .03])), b = J(G(M(cap(.055, .22), S.onyx, [0, 0, 0], 1, [0, 0, PI / 2]), M(cap(.018, .24), S.carnelian, [0, -.045, .035], 1, [0, 0, PI / 2]))); pupils.push(pu); brows.push(b); b.position.set(s * .21, .23, .33);
    face.add(M(ball, S.ember, [s * .2, .1, .31], [.13, .095, .07], [0, 0, s * .35]), pu, b);
    face.add(M(tube([[s * .24, .42, .12], [s * .42, .62, .16], [s * .4, .84, .2], [s * .24, .94, .24]], .055), S.bronze), M(cone(.055, .16, 10), S.bronze, [s * .17, .975, .26], 1, [0, 0, s * 1.15]));
  }
  face.add(M(ball, S.onyx, [0, -.02, .34], [.09, .07, .08]));
  const sm = new THREE.Shape(); sm.moveTo(-.34, .06); sm.quadraticCurveTo(0, -.06, .34, .06); sm.quadraticCurveTo(.26, -.24, 0, -.25); sm.quadraticCurveTo(-.26, -.24, -.34, .06);
  const maw = J(G(M(new THREE.ExtrudeGeometry(sm, { depth: .04, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 6 }), S.carnelian)));
  for (const x of [-.24, -.09, .09, .24]) maw.add(M(cone(.036, Math.abs(x) > .2 ? .2 : .11, 8), S.whiteJade, [x, Math.abs(x) > .2 ? -.06 : -.03, .07], 1, [PI, 0, 0]));
  for (const x of [-.16, 0, .16]) maw.add(M(cone(.032, .11, 8), S.whiteJade, [x, -.17, .07]));
  maw.position.set(0, -.18, .29); face.add(maw); o.add(face);
  return { o, pose({ T, sing = 0, fear = 0, size = 1 }) {
    const w = Math.sin(T * 6.02) * .03; o.scale.set(size * (1 + w), size * (1 - w), size);
    maw.scale.set(1 - .3 * fear, .75 + .6 * sing, 1); brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * lerp(.5, -.35, fear); });
    arms.forEach((a, i) => { a.rotation.z = a.userData.a + .28 * Math.sin(T * 3.01 + i * 1.4); a.scale.setScalar(1 + .12 * Math.sin(T * 6.02 + i)); });
    pupils.forEach((q, i) => { q.position.x = (i ? .2 : -.2) + .03 * Math.sin(T * 1.7) + (fear ? .015 * Math.sin(T * 60) : 0); });
  } };
}

// A round-bodied person carved from one stone, with inlays. Used for the manager, Claire and the townsfolk.
function person({ body, skin, h = 1.05, w = .36, arm = body, len = .27, extra }) {
  const o = new THREE.Group(), up = J(new THREE.Group()), head = J(new THREE.Group());
  up.add(M(lathe([[0, 0], [w, .01], [w * 1.03, .1], [w * .9, h * .45], [w * .82, h * .75], [w * .5, h * .95], [0, h]]), body));
  head.add(M(ball, skin, [0, 0, 0], [.34, .36, .33])); head.position.y = h + .27; up.add(head);
  const L = new Limb(arm, .075, .065, len, len), R = new Limb(arm, .075, .065, len, len);
  const hl = J(M(ball, skin, [0, 0, 0], .085)), hr = J(M(ball, skin, [0, 0, 0], .085));
  up.add(L.o, R.o, hl, hr); o.add(up); extra?.(up, head);
  const reach = (l, r) => {
    L.reach(V(-w * .74, h * .8, 0), V(...l), V(-.5, -.8, -.2)); R.reach(V(w * .74, h * .8, 0), V(...r), V(.5, -.8, -.2));
    hl.position.copy(L.end); hr.position.copy(R.end);
  };
  reach([-w - .1, h * .4, .15], [w + .1, h * .4, .15]);
  return { o, up, head, reach, h, w, hl, hr };
}

// The manager: a crooked official from Chinese opera, whose white painted face means treachery. His staff is a giant key.
export function manager() {
  let mouth;
  const p = person({ body: S.obsidian, skin: S.whiteJade, h: 1.16, w: .47, extra(up, head) {
    for (const s of [-1, 1]) up.add(M(ball, S.obsidian, [s * .36, .93, 0], [.2, .13, .22]), M(tube([[s * .22, 1.08, .2], [s * .1, .8, .4], [s * .06, .45, .44], [s * .07, .04, .5]], .028), S.carnelian));
    up.add(M(ring(.42, .045), S.carnelian, [0, .52, 0], [1, 1, 1.2], [PI / 2, 0, 0]), M(slab(.24, .24, .05, .02), S.gold, [0, .78, .39], 1, [-.2, 0, 0]), M(ring(.065, .014), S.carnelian, [0, .785, .425], 1, [-.2, 0, 0]));
    for (const s of [-1, 1]) {
      head.add(M(ball, S.ember, [s * .13, .05, .285], [.06, .032, .035], [0, 0, s * .4]), M(ball, S.obsidian, [s * .12, .048, .315], [.02, .026, .015]));
      head.add(M(tube([[s * .04, .07, .325], [s * .13, .13, .305], [s * .24, .24, .21]], .026), S.obsidian), M(tube([[s * .06, -.01, .325], [s * .14, -.05, .29], [s * .2, -.02, .25]], .011), S.obsidian));
      head.add(M(tube([[s * .03, -.12, .335], [s * .12, -.15, .3], [s * .19, -.26, .24]], .022), S.obsidian), M(slab(.44, .09, .03, .012), S.obsidian, [s * .5, .27, -.08], 1, [0, 0, s * .12]), M(ball, S.gold, [s * .7, .295, -.08], [.03, .05, .025]));
    }
    head.add(M(ball, S.whiteJade, [0, -.02, .335], [.045, .07, .05]), M(ball, S.obsidian, [0, -.31, .17], [.2, .19, .15]), M(cone(.15, .32), S.obsidian, [0, -.47, .17], 1, [PI - .15, 0, 0]));
    mouth = J(G(M(ball, S.carnelian, [0, 0, 0], [.085, .045, .03]), ...[-1, 1].map(s => M(cone(.012, .045, 6), S.whiteJade, [s * .035, .015, .028], 1, [PI, 0, 0])))); mouth.position.set(0, -.19, .31); head.add(mouth);
    head.add(M(cyl(.35, .36, .15), S.obsidian, [0, .24, -.01]), M(ball, S.obsidian, [0, .36, -.08], [.27, .23, .24]), M(ring(.355, .018), S.gold, [0, .185, -.01], 1, [PI / 2, 0, 0]), M(ball, S.carnelian, [0, .27, .35], [.05, .05, .03]));
  } });
  const staff = J(G(M(cyl(.032, .032, 1.9, 14), S.rosewood), M(ring(.17, .042), S.gold, [0, -1.08, 0]), M(cyl(.045, .045, .3), S.gold, [0, .95, 0]), M(slab(.3, .1, .05, .015), S.gold, [.16, 1.03, 0]), M(slab(.22, .1, .05, .015), S.gold, [.12, .86, 0])));
  p.up.add(staff);
  return { ...p, staff, sing(v) { mouth.scale.set(1, .5 + 1.1 * v, 1); },
    wield(x, y, z, a, grip = true) { staff.visible = true; staff.position.set(x, y, z); staff.rotation.set(0, 0, a); if (grip) p.reach([x + .24 * Math.sin(a), y - .24 * Math.cos(a), z], [x - .24 * Math.sin(a), y + .24 * Math.cos(a), z]); } };
}

export function claire() {
  const skin = stone({ col: "#f7dcc0", dark: "#e8bd98", trans: .14, vein: .06 }), copper = stone({ col: "#8f3d2a", dark: "#5b2015", vein: 0, gloss: .2 });
  let bow, lids = [], mouths = [];
  const p = person({ body: S.blush, skin, h: 1.12, w: .36, len: .32, extra(up, head) {
    // white knit top showing between the cardigan's edges, gold pendant
    up.add(M(ball, S.whiteJade, [0, .74, .15], [.15, .3, .17]), M(tube([[-.13, 1.0, .16], [0, .8, .345], [.13, 1.0, .16]], .012), S.gold), M(ball, S.gold, [0, .77, .35], [.045, .05, .025]));
    // long dark hair, swept from the forehead
    const hg = new THREE.SphereGeometry(1, 34, 24), q = hg.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), edge = .42 + .3 * (x + .25) * (x > -.25 ? -.55 : 1.4);
      const front = ramp(z, -.05, .22), hair = Math.max(1 - front, ramp(y, edge, edge + .06)), k = lerp(.86, 1.12 + .012 * Math.sin(x * 34), hair);
      const fall = Math.max(0, -y) * (1 - front) * .95;
      q.setXYZ(i, x * .34 * k * (1 + fall * .15), y * .36 * k - fall * .55, z * .33 * k - .02);
    }
    hg.computeVertexNormals(); head.add(M(hg, S.obsidian));
    for (const s of [-1, 1]) {
      head.add(M(tube([[s * .33, .02, .07], [s * .38, -.3, .08], [s * .33, -.62, .1]], .075, 6), S.obsidian));
      const e = J(M(ball, S.obsidian, [s * .125, .02, .315], [.036, .048, .02])); lids.push(e); head.add(e);
      head.add(M(ring(.095, .013), copper, [s * .125, .015, .335], [1.12, .86, 1], [0, s * .28, 0]), M(tube([[s * .04, .075, .365], [s * .13, .1, .355], [s * .24, .075, .3]], .018, 5), copper));
      head.add(M(cone(.045, .11), S.carnelian, [s * .345, -.17, .13]), M(ball, S.blush, [s * .2, -.1, .265], [.05, .035, .02]));
    }
    head.add(M(cap(.01, .05), copper, [0, .03, .365], 1, [0, 0, PI / 2]));
    const sm = new THREE.Shape(); sm.moveTo(-.09, .01); sm.quadraticCurveTo(0, -.025, .09, .01); sm.quadraticCurveTo(0, -.12, -.09, .01);
    const sg = new THREE.ExtrudeGeometry(sm, { depth: .015, bevelSize: .014, bevelThickness: .008, bevelSegments: 1, curveSegments: 6 });
    mouths = [G(M(sg, S.carnelian, [0, -.13, .305], 1, [.25, 0, 0]), M(sg, S.whiteJade, [0, -.138, .325], [.68, .5, .7], [.25, 0, 0])), M(tube([[-.055, -.15, .31], [0, -.147, .322], [.055, -.15, .31]], .016, 5), S.carnelian), M(tube([[-.06, -.18, .3], [0, -.145, .318], [.06, -.18, .3]], .016, 5), S.carnelian)]; mouths.forEach(J); head.add(...mouths);
  } });
  const violin = J(new THREE.Group());
  violin.add(extrude([[0, .02], [.1, .1], [.2, .06], [.27, .09], [.36, 0], [.27, -.09], [.2, -.06], [.1, -.1]], .06, S.ochre), M(slab(.34, .035, .03, .01), S.obsidian, [.42, 0, .05]), M(ball, S.obsidian, [.6, 0, .05], .035), M(slab(.44, .008, .008, .002), S.gold, [.32, 0, .075]));
  bow = J(M(cyl(.012, .012, .72, 5), S.bronze)); p.up.add(violin, bow);
  violin.position.set(.02, 1.02, .3); violin.rotation.set(-.5, -.25, -.06);
  const mouth = n => { mouths.forEach((m, i) => { m.visible = i === n; }); lids.forEach(e => e.scale.setY(n === 2 ? .02 : .048)); };
  return { ...p, violin, bow,
    play(T, speed) { mouth(0); violin.visible = bow.visible = true; const b = Math.sin(T * speed) * .13; p.reach([-.12, .94, .42], [.44 + b * .5, .98 + b, .5]); bow.position.set(.36 + b * .5, .98 + b * .6, .5); bow.rotation.set(0, 0, 1.0); p.head.rotation.set(0, .15, .16 + .05 * Math.sin(T * 3)); },
    // her silk-sleeve form: hands, a leaning waist, and a gown that dips when she sinks low
    form(q, face) { mouth(face); violin.visible = bow.visible = false; p.reach(q.l, q.r); p.up.rotation.set(q.pitch, 0, q.lean); p.up.scale.set(1 + .08 * q.low, 1 - .3 * q.low, 1 + .08 * q.low); p.head.rotation.set(q.nod, 0, -.5 * q.lean); },
    rest() { mouth(0); violin.visible = bow.visible = false; p.reach([-.42, .5, .2], [.42, .5, .2]); p.head.rotation.set(0, 0, 0); } };
}

// The holy light of the temple cat: a gold halo whose crest is two pricked ears.
export function halo() {
  const ear = new THREE.Shape(); ear.moveTo(-.17, 0); ear.quadraticCurveTo(-.1, .2, 0, .36); ear.quadraticCurveTo(.1, .2, .17, 0);
  const o = G(M(ring(.76, .035), S.gold), M(ring(.65, .014), S.ember));
  for (const k of [-1, 1]) for (const [size, mat, z] of [[1, S.gold, -.02], [.58, S.carnelian, .03]]) o.add(M(new THREE.ExtrudeGeometry(ear, { depth: .03, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 5 }), mat, [-k * Math.sin(-.62) * .77, Math.cos(.62) * .77, z], size, [0, 0, -k * .5]));
  for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; if (Math.cos(a) < .4) o.add(M(cone(.035, .17, 8), S.gold, [Math.sin(a) * .88, Math.cos(a) * .88, 0], 1, [0, 0, -a])); }
  return o;
}
// Carved auspicious clouds, for flying over.
export const puff = i => { const f = i % 2 ? -1 : 1, curl = (x, y, r) => tube(Array.from({ length: 9 }, (_, j) => { const u = j / 8, w = u * 7, q = r * (1 - .75 * u); return [x + f * q * Math.cos(w), y + q * Math.sin(w), .13]; }), .02, 11);
  return G(M(ball, S.snow, [0, 0, 0], [.42, .16, .13]), M(ball, S.snow, [-.16, .13, 0], [.2, .18, .13]), M(ball, S.snow, [.15, .15, 0], [.24, .21, .13]), M(curl(.15, .16, .13), S.celadon), M(curl(-.18, .1, .1), S.celadon)); };

// A garden wall as in Suzhou: white plaster on a grey brick foot, a dark tiled coping with lifted ends, and a round lattice window.
// The mold's stain covers the plaster until it is washed away.
export function wall() {
  const o = new THREE.Group(), stain = J(new THREE.Group()), y = 1.36, r = .4;
  o.add(M(slab(1.74, .34, .26, .02), S.granite, [0, .17, 0])); for (const x of [-.58, 0, .58]) o.add(M(slab(.02, .34, .27, .004), S.slate, [x, .17, 0]));
  o.add(M(slab(1.62, 1.7, .16, .02), S.plaster, [0, 1.18, 0]), M(slab(1.86, .09, .36, .02), S.slate, [0, 2.07, 0]));
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * .23; o.add(M(cap(.055, .24), S.slate, [x, 2.15, .1], 1, [1.05, 0, 0]), M(cyl(.06, .06, .03), S.granite, [x, 2.075, .235], 1, [PI / 2, 0, 0])); }      // round tile ends
  o.add(M(tube([[-1.12, 2.44, 0], [-.86, 2.28, 0], [0, 2.24, 0], [.86, 2.28, 0], [1.12, 2.44, 0]], .06, 10), S.slate));
  o.add(M(cyl(r, r, .02, 24), S.celadon, [0, y, .085], 1, [PI / 2, 0, 0]), M(ring(r, .045), S.slate, [0, y, .1]));
  for (const q of [-.17, .17]) { const h = 2 * Math.sqrt(r * r - q * q); o.add(M(slab(.032, h, .03, .006), S.rosewood, [q, y, .11]), M(slab(h, .032, .03, .006), S.rosewood, [0, y + q, .11])); }
  for (const k of [-1, 1]) o.add(M(slab(.24, .24, .03, .006), S.rosewood, [0, y, .112], 1, [0, 0, PI / 4]));
  [[-.5, .62, .2], [.42, .78, .24], [.5, 1.52, .17], [-.52, 1.3, .2], [-.12, .56, .14], [.18, 1.86, .15], [-.4, 1.8, .13]].forEach(([x, h, w], i) => stain.add(M(ball, S.onyx, [x, h, .085], [w, w * (.7 + .5 * rnd(i)), .035], [0, 0, i])));
  o.add(stain); o.stain = v => { stain.visible = v > .02; stain.scale.set(1, 1, Math.max(.01, v)); };
  return { o, stain: o.stain };
}
export function door() {
  const o = new THREE.Group(), leaf = J(new THREE.Group());
  o.add(M(slab(.13, 2.3, .22), S.rosewood, [-.6, 1.15, 0]), M(slab(.13, 2.3, .22), S.rosewood, [.6, 1.15, 0]), M(slab(1.42, .17, .3), S.rosewood, [0, 2.34, 0]),
    M(tube([[-.98, 2.72, 0], [-.68, 2.54, 0], [0, 2.49, 0], [.68, 2.54, 0], [.98, 2.72, 0]], .075), S.slate));
  leaf.add(M(slab(1.06, 2.2, .1), S.carnelian, [-.53, 1.12, 0]));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) leaf.add(M(ball, S.gold, [-.24 - c * .29, .4 + r * .48, .06], [.05, .05, .04]));
  leaf.add(M(ring(.09, .02), S.gold, [-.92, 1.06, .1])); leaf.position.x = .53; o.add(leaf);
  return { o, leaf };
}

export function books(n = 11) {
  const mats = [S.slate, S.carnelian, S.bronze, S.ochre, S.malachite], o = new THREE.Group();
  const list = Array.from({ length: n }, (_, i) => { const w = .78 + .16 * rnd(i + 4), b = J(G(M(slab(w, .055, .6, .02), mats[i % 5], [0, .1, 0]), M(slab(w, .055, .6, .02), mats[i % 5], [0, -.1, 0]), M(slab(.06, .25, .6, .02), mats[i % 5], [-w / 2 + .02, 0, 0]), M(cube, S.whiteJade, [.01, 0, 0], [w - .1, .17, .54]))); o.add(b); return b; });
  return { o, list };
}
export function cabbage() {                                     // after the famous carved jadeite cabbage
  const o = new THREE.Group();
  o.add(M(lathe([[0, 0], [.09, .01], [.12, .1], [.08, .28], [0, .32]]), S.whiteJade));
  for (let i = 0; i < 7; i++) { const a = i * .9; o.add(M(ball, S.malachite, [Math.cos(a) * .09, .36 + .04 * (i % 3), Math.sin(a) * .09], [.1, .17, .045], [0, -a + PI / 2, 0])); }
  return o;
}
export function guitar() {
  const o = G(extrude([[-.42, 0], [-.36, .2], [-.18, .25], [0, .16], [.14, .19], [.26, .1], [.27, 0], [.26, -.1], [.14, -.19], [0, -.16], [-.18, -.25], [-.36, -.2]], .13, S.ochre),
    M(slab(.75, .075, .05, .015), S.rosewood, [.6, 0, .06]), M(slab(.2, .13, .05, .02), S.rosewood, [1.02, 0, .05]), M(cyl(.085, .085, .02), S.obsidian, [.02, 0, .085], 1, [PI / 2, 0, 0]), M(ring(.095, .014), S.gold, [.02, 0, .09]), M(slab(.04, .2, .03, .01), S.obsidian, [-.22, 0, .09]));
  for (const y of [-.025, 0, .025]) o.add(M(slab(1.2, .005, .005, .001), S.gold, [.38, y, .105]));
  return o;
}
export const scroll = () => G(M(cyl(.045, .045, .5, 16), S.gold, [0, .26, 0], 1, [0, 0, PI / 2]), M(cyl(.045, .045, .5, 16), S.gold, [0, -.26, 0], 1, [0, 0, PI / 2]), M(slab(.42, .5, .025, .01), S.whiteJade), ...[.13, .05, -.03, -.11].map((y, i) => M(slab(.28 - .06 * (i % 2), .022, .02, .004), S.obsidian, [0, y, .015])));
export function flames(n = 9, r = .15) {
  const o = new THREE.Group(), g = lathe([[0, 0], [.09, .06], [.1, .16], [.05, .32], [0, .46]], 7), two = [S.bronze, S.carnelian].map((m, k) => crowd(g, m, Math.floor((n + k) / 2)));
  o.add(...two); const list = Array.from({ length: Math.floor(n / 2) * 2 }, (_, i) => { const a = i / n * 2 * PI, f = two[i % 2].list[i >> 1]; f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); return f; });
  return { o, list };
}
export const mop = () => G(M(cyl(.028, .028, 1.45, 12), S.bronze, [0, .85, 0]), M(ball, S.rosewood, [0, .17, 0], [.13, .06, .09]), ...[-2, -1, 0, 1, 2].map(i => M(cap(.034, .14), S.whiteJade, [i * .05, .08, 0], 1, [0, 0, i * .16])));
export const logs = () => G(...[0, 1, 2].map(i => M(cap(.06, .42), S.rosewood, [0, .07, 0], 1, [PI / 2, i * 1.05, 0])));
export function steamers() {
  const o = new THREE.Group();
  for (let i = 0; i < 4; i++) o.add(M(lathe([[0, 0], [.56, 0], [.58, .03], [.58, .28], [.52, .3], [.5, .22], [0, .22]]), S.bronze, [0, i * .29, 0]), M(ring(.575, .025), S.smoky, [0, i * .29 + .15, 0], 1, [PI / 2, 0, 0]));
  const g = new THREE.SphereGeometry(1, 24, 9), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), u = clamp(y), k = 1 + .09 * u * Math.sin(a * 12); q.setXYZ(i, x * k * .2, y * .13 + .1 * u ** 5, z * k * .2); }
  g.computeVertexNormals();
  const at = [[-.24, 0, .16], [.22, 0, .2], [0, 0, -.22], [-.32, 0, -.2], [.33, 0, -.15], [0, 0, .33], [-.13, .2, .02], [.17, .2, 0], [.02, .2, .22], [.02, .39, .06]], pile = crowd(g, S.whiteJade, at.length), dump = pile.list; o.add(pile); at.forEach(([x, y, z], i) => { dump[i].userData = { x, y: 1.22 + y, z }; });
  return { o, dump };
}
export function shanghai() {
  const o = new THREE.Group(), c = S.slate, p = S.blush;
  o.add(M(cyl(.06, .1, 1.6), p, [-1.5, .8, 0]), M(ball, S.carnelian, [-1.5, .55, 0], .27), M(ball, S.carnelian, [-1.5, 1.5, 0], .19), M(ball, S.carnelian, [-1.5, 1.92, 0], .08), M(cone(.035, .9), p, [-1.5, 2.3, 0]));
  for (const s of [-1, 1]) o.add(M(cyl(.035, .035, .75, 10), p, [-1.5 + s * .22, .27, .05], 1, [0, 0, s * .5]));
  const tg = new THREE.CylinderGeometry(.17, .34, 3.1, 3, 12), q = tg.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = q.getY(i) / 3.1 + .5, a = u * 1.7, x = q.getX(i), z = q.getZ(i); q.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), q.getY(i), x * Math.sin(a) + z * Math.cos(a)); }
  tg.computeVertexNormals(); o.add(M(tg, S.celadon, [1.5, 1.55, -.1]));
  const w = new THREE.Shape(); w.moveTo(-.24, 0); w.lineTo(.24, 0); w.lineTo(.15, 2.5); w.lineTo(-.15, 2.5); const h = new THREE.Path(); h.moveTo(-.09, 2.18); h.lineTo(.09, 2.18); h.lineTo(.1, 2.4); h.lineTo(-.1, 2.4); w.holes.push(h);
  o.add(M(new THREE.ExtrudeGeometry(w, { depth: .22, bevelSize: .02, bevelThickness: .02 }), c, [.88, 0, -.1]));
  [[-2.0, .9], [-.95, 1.25], [-.5, .8], [.35, 1.05], [2.0, 1.2]].forEach(([x, y]) => o.add(M(slab(.36, y, .3), c, [x, y / 2, 0])));
  return o;
}
export const toronto = () => G(M(lathe([[0, 0], [.22, 0], [.1, .5], [.065, 1.75], [.24, 1.86], [.26, 1.98], [.13, 2.08], [.05, 2.12], [.035, 2.5], [.012, 3.1], [0, 3.1]]), S.snow, [-1.45, 0, 0]),
  ...[[-2.0, .9], [-.9, 1.1], [.95, 1.3], [1.45, .95], [1.95, 1.2]].flatMap(([x, h]) => [M(slab(.4, h, .3), S.celadon, [x, h / 2, 0]), M(slab(.44, .1, .34), S.snow, [x, h + .03, 0])]));
export const peach = () => G(M(ball, S.blush, [-.05, .26, 0], [.25, .27, .25]), M(ball, S.blush, [.05, .26, 0], [.25, .27, .25]), M(cone(.12, .2), S.carnelian, [0, .55, 0]), M(ball, S.malachite, [-.24, .1, .1], [.2, .05, .09], [0, 0, .5]), M(ball, S.malachite, [.24, .1, .1], [.2, .05, .09], [0, 0, -.5]));
export const note = () => G(M(ball, S.ochre, [-.09, 0, 0], [.085, .065, .04], [0, 0, .4]), M(ball, S.ochre, [.17, .03, 0], [.085, .065, .04], [0, 0, .4]), M(cap(.016, .34), S.ochre, [-.02, .18, 0]), M(cap(.016, .34), S.ochre, [.24, .21, 0]), M(slab(.29, .07, .04, .015), S.ochre, [.11, .39, 0], 1, [0, 0, .11]));
