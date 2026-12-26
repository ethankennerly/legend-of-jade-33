// Jade the hero: a jointed jade figurine posed by where his hands and feet reach.
import * as THREE from "three";
import { S, LIGHT, jade, ball, cap, ring, lathe, tube, M, G, J, Limb, clamp, lerp, ramp } from "./stone.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Hands (l, r) and feet (fl, fr) in front-facing space: +x is screen right, +z toward the viewer.
const base = { l: [-.62, 1.12, .3], r: [.62, 1.12, .3], fl: [-.3, 0, .05], fr: [.3, 0, .05], hip: [0, .92, 0], lean: 0, pitch: 0, twist: 0, nod: 0,
  pl: [-.6, -.7, -.5], pr: [.6, -.7, -.5], long: 0 };                      // which way the elbows point, and how far the arms stretch
const P = {
  stand: {},
  stuck: { l: [-.55, .95, .1], r: [.55, .95, .1], fl: [-.2, 0, 0], fr: [.2, 0, 0] },
  bow: { l: [-.09, 1.55, .72], r: [.09, 1.55, .72], pitch: .28, nod: .25 },
  horse: { l: [-.28, 1.3, .62], r: [.62, 1.72, .68], fl: [-.72, 0, -.1], fr: [.6, 0, .25], hip: [-.04, .62, 0], twist: .28 },      // open-handed guard
  punch: { l: [-.5, 1.1, .3], r: [1.3, 1.62, .35], fl: [-.72, 0, -.05], fr: [.6, 0, .2], hip: [.12, .7, 0], twist: .45, lean: -.08 },
  palms: { l: [.75, 1.35, .6], r: [1.15, 1.75, .45], fl: [-.75, 0, 0], fr: [.55, 0, .15], hip: [.15, .7, 0], twist: .5, lean: -.12 },
  kick: { l: [-.9, 1.6, .3], r: [.25, 1.5, .6], fl: [-.12, 0, 0], fr: [1.2, 1.4, .25], hip: [-.12, .95, 0], lean: .42, twist: .25 },
  fly: { l: [-.85, 2.0, .1], r: [.8, 1.6, .5], fl: [-.25, .62, -.45], fr: [1.05, .85, .25], hip: [0, 1.05, 0], lean: .2, twist: .4 },
  crane: { l: [-1.05, 2.25, .1], r: [1.05, 2.25, .1], fl: [-.05, 0, 0], fr: [.28, .72, .5], hip: [-.03, .96, 0] },
  block: { l: [-.2, 2.55, .55], r: [.75, 1.25, .65], fl: [-.65, 0, 0], fr: [.5, 0, .3], hip: [0, .72, 0], twist: .2 },
  // Temple cat style: crouch, paw guard, swipe, pounce
  arch: { l: [-.3, .62, .85], r: [.42, .72, .9], fl: [-.62, 0, -.3], fr: [.55, 0, .15], hip: [-.1, .52, -.2], pitch: .5, nod: -.5, twist: .1 },
  temple: { l: [-.18, 1.1, .8], r: [.7, 1.92, .42], fl: [-.42, 0, -.25], fr: [.24, .07, .5], hip: [-.04, .6, -.05], pitch: .06, twist: .1, nod: .04, pr: [.9, -.4, .1] },
  swipe: { l: [-.6, 1.85, .3], r: [1.15, 1.15, .55], fl: [-.75, 0, -.1], fr: [.6, 0, .25], hip: [.1, .6, 0], lean: -.25, twist: .5 },
  pounce: { l: [.75, 1.45, .65], r: [1.2, 1.75, .5], fl: [-.95, .7, -.2], fr: [-.55, .55, .1], hip: [.1, 1.0, 0], lean: -.6, twist: .35 },
  // Flying kick, held in the air
  soar: { l: [-.95, 1.75, .3], r: [.3, 1.6, .62], fl: [-.05, .62, -.35], fr: [1.1, 1.2, .2], hip: [0, 1.05, 0], lean: .5, twist: .3 },
  soar2: { l: [-.7, 2.1, .2], r: [.95, 2.0, .5], fl: [-.2, .6, -.4], fr: [1.05, 1.1, .2], hip: [0, 1.05, 0], lean: .3, twist: .45 },
  shiver: { l: [.2, 1.42, .5], r: [-.2, 1.52, .55], fl: [-.14, 0, 0], fr: [.14, 0, 0], hip: [0, .86, 0], pitch: .16, nod: .15 },
  eat: { l: [-.5, 1.05, .4], r: [.17, 1.64, .78], nod: -.02 },
  sun: { l: [-1.0, 2.3, .15], r: [1.0, 2.3, .15], fl: [-.45, 0, 0], fr: [.45, 0, 0], hip: [0, .9, 0], nod: -.18, pitch: -.1 },
  strum: { l: [-.66, 1.36, .5], r: [.14, 1.1, .8], fl: [-.32, 0, .1], fr: [.34, 0, 0], twist: -.2, pr: [.7, .35, 1.1], long: 1 },
  knock: { l: [-.55, 1.1, .3], r: [.88, 1.78, .55], fl: [-.35, 0, 0], fr: [.38, 0, .2], twist: .35, lean: -.05 },
  point: { l: [-.45, 1.05, .1], r: [1.2, 1.85, .45], fl: [-.4, 0, 0], fr: [.42, 0, .2], twist: .4 },
  hold: { l: [-.55, 1.1, .3], r: [.8, 2.2, .5], fl: [-.5, 0, 0], fr: [.45, 0, .1], hip: [0, .84, 0], lean: -.05 },
  heart: { l: [-.17, 1.06, .62], r: [.17, 1.06, .62], fl: [-.4, 0, 0], fr: [.4, 0, 0], hip: [0, .86, 0], nod: -.06 },
  still: { l: [-.07, 1.38, .6], r: [.07, 1.38, .6], fl: [-.6, 0, 0], fr: [.6, 0, 0], hip: [0, .6, 0], nod: .1 },
  gather: { l: [-.34, 1.05, .5], r: [.34, 1.05, .5], fl: [-.46, 0, 0], fr: [.46, 0, 0], hip: [0, .68, 0], pitch: .16 },
  open: { l: [-.85, 1.35, .35], r: [.85, 1.35, .35], fl: [-.5, 0, 0], fr: [.5, 0, 0], hip: [0, .84, 0], pitch: -.14, nod: -.05 },
  raise: { l: [-.55, 1.75, .7], r: [.65, 1.95, .7], fl: [-.35, 0, -.5], fr: [.35, 0, .35], hip: [0, .56, 0], pitch: -.08, nod: -.25 },
  cock: { l: [-.5, 1.1, .3], r: [.42, 1.75, .35], fl: [-.4, 0, 0], fr: [.42, 0, .2], hip: [0, .84, 0], twist: .1 },
  palms2: { l: [-.3, 1.55, .95], r: [.3, 1.55, .95], fl: [-.4, 0, -.3], fr: [.4, 0, .35], hip: [0, .74, .05], pitch: .12 },
  catch: { l: [-1.2, 2.05, .45], r: [.66, 1.9, .45], fl: [-.42, 0, -.25], fr: [.24, .07, .5], hip: [-.04, .62, -.05], pitch: 0, nod: .04, pr: [.9, -.4, .1] },
  rise: { l: [-.72, 2.45, .3], r: [.72, 2.45, .3], fl: [-.36, 0, 0], fr: [.36, 0, 0], hip: [0, .93, 0], pitch: -.14, nod: -.3 },
  fall: { l: [.3, .78, .8], r: [1.02, .82, .7], fl: [-.88, 0, -.1], fr: [.62, 0, .3], hip: [.04, .5, .05], pitch: .28, twist: .4, nod: .05 },
  dodge: { l: [-.95, 1.25, .2], r: [.6, 1.1, .5], fl: [-.45, 0, .25], fr: [.6, 0, .3], hip: [.02, .62, .25], pitch: -.75, nod: .3 },
  sweep: { l: [-.75, 1.35, .3], r: [-.05, .95, .65], fl: [-.35, 0, 0], fr: [1.12, .1, .35], hip: [-.22, .42, 0], lean: .28, twist: .3 },
  give: { l: [-.22, 1.3, .82], r: [.22, 1.3, .82], nod: .1 },
};
// Falling water: the hands circle opposite ways, wax on and wax off, one palm arriving on every beat while the weight rolls beneath them.
const water = B => { const a = B * Math.PI, c = Math.cos(a), n = Math.sin(a);
  return { l: [.3 + .4 * c, 1.12 - .34 * n, .72], r: [1.04 + .28 * c, 1.45 + .42 * n, .56], fl: [-.8, 0, -.12], fr: [.62, 0, .28], hip: [.02 + .17 * c, .6 + .06 * n, 0], twist: .36 + .3 * c, lean: -.13 * c, pitch: .06, nod: 0 }; };
function pose(name, B) {
  const flip = name[0] === "-", key = flip ? name.slice(1) : name, p = { ...base, ...(key === "water" ? water(B) : P[key]) };
  if (!flip) return p;
  const m = a => [-a[0], a[1], a[2]];
  return { ...p, pl: m(p.pr), pr: m(p.pl), l: m(p.r), r: m(p.l), fl: m(p.fr), fr: m(p.fl), hip: m(p.hip), lean: -p.lean, twist: -p.twist };
}
// Hands swing in arcs about the chest instead of cutting straight through it.
function arc(a, b, t) {
  const u = V(a[0], a[1] - 1.5, a[2] + .1), v = V(b[0], b[1] - 1.5, b[2] + .1), n = u.length(), m = v.length(), w = Math.acos(clamp(u.dot(v) / (n * m), -1, 1));
  if (w < .05 || w > 2.7) return mix(a, b, t);
  const q = u.multiplyScalar(Math.sin((1 - t) * w) / n).addScaledVector(v, Math.sin(t * w) / m).multiplyScalar(lerp(n, m, t) / Math.sin(w)); return [q.x, q.y + 1.5, q.z - .1];
}
// Faces: brow anger, eyes open, smile, closed mouth, shout.
const FACES = { stern: [1, .78, 0, 1, 0], shout: [1.25, .95, 0, 0, 1], calm: [.25, .3, 0, 1, 0], smile: [-.25, 1, 1, 0, 0], strain: [-1, .6, 0, 1, 0] };
const MOOD = { punch: "shout", palms: "shout", kick: "shout", fly: "shout", fall: "shout", palms2: "shout", sweep: "shout", swipe: "shout", pounce: "shout", catch: "calm", temple: "calm", sun: "shout", still: "calm", water: "calm", rise: "calm", bow: "calm", heart: "calm", eat: "calm", stuck: "calm", strum: "smile", give: "smile", shiver: "strain" };
const faceOf = n => FACES[MOOD[n.replace("-", "")] || "stern"];
const CATS = ["arch", "temple", "swipe", "pounce", "catch"], catOf = n => (CATS.includes(n.replace("-", "")) ? 1 : 0), Y = V(0, 1, 0);
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);

export const PARTS = ["head", "armR", "chest", "armL", "legs", "robe"];

export class Jade {
  constructor() {
    const mt = this.mat = { head: jade({ col: "#43bf8b", dark: "#178a60", part: 1 }), armR: jade({ col: "#37b581", dark: "#0e7350", part: 2 }), armL: jade({ col: "#37b581", dark: "#0e7350", part: 4 }),
      chest: jade({ part: 3 }), legs: jade({ col: "#12734d", dark: "#053c28", part: 5 }), robe: jade({ col: "#15835a", dark: "#05482f", part: 6 }) }, hair = jade({ col: "#8f5530", dark: "#4a2a16", vein: .05, trans: .06, part: 1 });
    this.o = new THREE.Group(); this.root = new THREE.Group(); this.o.add(this.root);

    // torso and vest, with carved lapels, chest and shoulders
    this.torso = J(new THREE.Group());
    const trunk = M(lathe([[0, -.06], [.31, -.05], [.33, .1], [.37, .3], [.47, .52], [.5, .68], [.42, .8], [.2, .88], [.17, .98], [0, .98]]), mt.chest); trunk.scale.z = .72;
    this.torso.add(trunk);
    for (const s of [-1, 1]) {
      this.torso.add(M(ball, mt.chest, [s * .185, .62, .27], [.2, .135, .075]));
      this.torso.add(M(tube([[s * .22, .86, .16], [s * .17, .7, .36], [s * -.02, .32, .32], [s * -.12, .06, .26]], .03), mt.robe));
    }
    for (const y of [.2, .34, .48]) this.torso.add(M(cap(.028, .1), mt.robe, [.05, y, .325 + y * .06], 1, [0, 0, Math.PI / 2]));
    this.torso.add(M(ring(.335, .06), mt.robe, [0, .02, 0], [1, .74, 1.3], [Math.PI / 2, 0, 0]));
    const skirt = M(lathe([[.3, -.1], [.44, -.38], [.46, -.36], [.37, -.12], [.32, 0]]), mt.robe); skirt.scale.z = .76; this.torso.add(skirt);
    this.sash = G(M(cap(.05, .3), mt.robe, [0, -.2, 0], [1, 1, .5]), M(cap(.045, .24), mt.robe, [.1, -.17, 0], [1, 1, .5], [0, 0, .3])); this.sash.position.set(.13, 0, .3);
    this.torso.add(this.sash);

    // the power at his heart: a carnelian medal cut with his age
    this.medal = J(G(M(new THREE.CylinderGeometry(.2, .2, .07, 24), S.carnelian, [0, 0, 0], 1, [Math.PI / 2, 0, 0]), M(ring(.2, .026), S.gold, [0, 0, .02])));
    this.medal.position.set(0, .58, .37); this.torso.add(this.medal);

    // head: smooth on top, short beard, wide grin
    this.head = J(new THREE.Group());
    this.head.add(M(new THREE.SphereGeometry(1, 30, 20), mt.head, [0, 0, 0], [.47, .5, .47]));
    const bg = new THREE.SphereGeometry(1, 36, 26), q = bg.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      const inside = ramp(-.56 + .6 * Math.abs(x) - y, -.05, .05) * ramp(z, .0, .16);
      const k = lerp(.9, 1.018 + .012 * Math.sin(x * 60) * inside, inside);
      q.setXYZ(i, x * .47 * k, y * .5 * k, z * .47 * k);
    }
    bg.computeVertexNormals();
    this.head.add(M(bg, hair));
    for (const s of [-1, 1]) this.head.add(M(ball, mt.head, [s * .47, 0, -.02], [.07, .12, .08]));
    this.head.add(M(ball, mt.head, [0, -.03, .47], [.065, .085, .075]));
    this.face = new THREE.Group(); this.eyes = []; this.brows = [];
    for (const s of [-1, 1]) {
      const e = J(G(M(ball, S.obsidian, [0, 0, 0], [.05, .066, .03]), M(ball, S.whiteJade, [.018, .024, .026], .014)));
      e.position.set(s * .17, .08, .435); e.rotation.y = s * .35; this.eyes.push(e); this.face.add(e);
      this.face.add(M(tube([[s * .015, -.115, .468], [s * .1, -.122, .458], [s * .19, -.175, .415]], .021, 5), hair));
      const brow = J(G(M(tube([[-s * .1, -.015, .02], [0, .02, 0], [s * .1, -.02, -.05]], .026, 5), hair))); brow.position.set(s * .175, .215, .43); this.brows.push(brow); this.face.add(brow);
    }
    const sm = new THREE.Shape(); sm.moveTo(-.17, .02); sm.quadraticCurveTo(0, -.045, .17, .02); sm.quadraticCurveTo(.02, -.2, -.17, .02);
    const sg = new THREE.ExtrudeGeometry(sm, { depth: .03, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 9 });
    const sq = sg.attributes.position; for (let i = 0; i < sq.count; i++) sq.setZ(i, sq.getZ(i) - 1.15 * sq.getX(i) ** 2);
    sg.computeVertexNormals();
    this.smile = J(M(sg, S.whiteJade, [0, -.17, .455], 1, [.2, 0, 0])); this.face.add(this.smile);
    this.set = J(M(tube([[-.12, -.03, -.035], [0, 0, 0], [.12, -.03, -.035]], .017, 5), S.obsidian, [0, -.2, .475])); this.face.add(this.set);
    this.shout = J(G(M(ball, S.obsidian, [0, 0, 0], [.11, .085, .035]), M(cap(.02, .1), S.whiteJade, [0, .05, .025], 1, [0, 0, Math.PI / 2]), M(ball, S.carnelian, [0, -.045, .012], [.06, .03, .03]))); this.shout.position.set(0, -.225, .45); this.face.add(this.shout);
    this.head.add(this.face);

    this.armL = new Limb(mt.armL, .125, .1, .4, .4, 1.12); this.armR = new Limb(mt.armR, .125, .1, .4, .4, 1.12);
    this.legL = new Limb(mt.legs, .17, .14, .43, .43); this.legR = new Limb(mt.legs, .17, .14, .43, .43);
    const fist = mat => J(G(M(ball, mat, [0, 0, 0], [.145, .14, .15]), M(cap(.035, .1), mat, [0, .02, .13], 1, [0, 0, 1.3])));
    const shoe = () => J(G(M(ball, mt.robe, [0, .06, .09], [.14, .1, .24]), M(ball, mt.legs, [0, .1, 0], [.135, .12, .14])));
    this.handL = fist(mt.armL); this.handR = fist(mt.armR); this.solids = [];
    this.claws = [this.handL, this.handR].map(h => { const c = J(G(...[-1, 0, 1].map(i => M(new THREE.ConeGeometry(.026, .14, 5), S.gold, [i * .065, -.05, .16], 1, [Math.PI / 2 + .6, 0, 0])))); h.add(c); return c; });
    this.tail = J(G(M(tube([[0, 0, 0], [-.3, -.2, -.12], [-.66, -.14, -.16], [-.86, .16, -.14], [-.76, .5, -.12], [-.9, .78, -.1]], .055, 14), mt.robe), M(ball, S.gold, [-.9, .8, -.1], .075))); this.tail.position.set(0, .02, -.22); this.torso.add(this.tail); this.footL = shoe(); this.footR = shoe();
    this.root.add(this.torso, this.head, this.armL.o, this.armR.o, this.legL.o, this.legR.o, this.handL, this.handR, this.footL, this.footR);

    // snow that settles on him
    const capG = new THREE.SphereGeometry(1, 18, 7, 0, 2 * Math.PI, 0, 1.25);
    this.snow = [M(capG, S.snow, [0, .1, 0], [.43, .47, .43]), M(ball, S.snow, [-.47, .82, 0], [.21, .12, .19]), M(ball, S.snow, [.47, .82, 0], [.21, .12, .19])];
    this.snow.forEach(J); this.head.add(this.snow[0]); this.torso.add(this.snow[1], this.snow[2]);
    this.raw = Object.fromEntries(PARTS.map(p => [p, 1]));
  }

  // key: {from, to, t(lead), after} pose names and easing; at: {x, y, z, ry}. Feet plant first, then hips turn, then hands arrive.
  blend(key, B) {
    const a = pose(key.from, B), b = pose(key.to, B), t = key.t(0), k = {};
    for (const n in base) k[n] = n === "l" || n === "r" ? arc(a[n], b[n], t) : mix(a[n], b[n], key.t(n[0] === "f" && b[n][1] < .5 && a[n][1] < .5 ? .6 : n[0] === "f" ? 0 : .35));
    if (key.stride > .15 && !key.leap) { const u = key.u; k.fl[1] += .2 * Math.sin(Math.PI * clamp(u * 2.2)); k.fr[1] += .2 * Math.sin(Math.PI * clamp(u * 2.2 - 1)); }
    return k;
  }
  // where a hand or foot is at any beat, for the brush stroke it leaves in the air
  trace(limb, key, at, B, out) {
    const k = this.blend(key, B), s = limb === "l" ? -1 : 1, foot = limb[0] === "f"; out.set(...k[limb]);
    if (!foot) { const c = V(k.hip[0] + s * .5 * Math.cos(k.twist), k.hip[1] + .72, k.hip[2] - s * .5 * Math.sin(k.twist)); out.sub(c).clampLength(0, .8).add(c); } else out.y += .1;
    return this.push(out.applyAxisAngle(Y, at.ry).add(V(at.x, at.y, at.z)), foot ? .2 : .15);
  }
  // Solid things stay solid: a hand or foot that would sink into one is held at its front face instead.
  push(w, r) {
    for (const s of this.solids) {
      const l = w.clone().applyMatrix4(s.inv), q = r / s.size, dx = Math.max(s.x0 - l.x, 0, l.x - s.x1), dy = Math.max(s.y0 - l.y, 0, l.y - s.y1), on = 1 - ramp(Math.hypot(dx, dy), q * .5, q * 2);
      if (on > 0 && l.z < s.z + q) { l.z = lerp(l.z, s.z + q, on); w.copy(l.applyMatrix4(s.mat)); }
    }
    return w;
  }
  update(key, at, T, beat, fx) {
    const B = (T - .482) / .52174, k = this.blend(key, B);
    if (fx.march) {                                             // walking on the spot or across the stage
      const w = (T - .482) * Math.PI / .52174;
      k.fl = mix(k.fl, [-.2, Math.max(0, Math.sin(w)) * .4, .3 * Math.cos(w)], fx.march); k.fr = mix(k.fr, [.2, Math.max(0, -Math.sin(w)) * .4, -.3 * Math.cos(w)], fx.march);
      k.l = mix(k.l, [-.5, 1.2, -.4 * Math.cos(w) + .25], fx.march); k.r = mix(k.r, [.5, 1.2, .4 * Math.cos(w) + .25], fx.march);
    }
    if (fx.knock) k.r = [k.r[0] - .16 * (1 - beat), k.r[1], k.r[2]];
    k.l = [k.l[0], k.l[1] + .018 * Math.sin(T * 2.3), k.l[2]]; k.r = [k.r[0], k.r[1] + .018 * Math.sin(T * 2.3 + 1), k.r[2]];
    if (fx.strum) k.r = [k.r[0], k.r[1] + .1 * fx.strum * Math.cos(B * 2 * Math.PI), k.r[2]];
    if (fx.shake) k.hip = [k.hip[0] + Math.sin(T * 70) * .012 * fx.shake, k.hip[1], k.hip[2]];
    this.root.position.set(at.x, at.y || 0, at.z || 0); this.root.rotation.y = at.ry || 0;
    if (this.solids.length) for (const n of ["l", "r", "fl", "fr"]) { const f = n[0] === "f", o = V(at.x, (at.y || 0) + (f ? .1 : 0), at.z || 0), w = this.push(V(...k[n]).applyAxisAngle(Y, at.ry || 0).add(o), f ? .2 : .15); k[n] = w.sub(o).applyAxisAngle(Y, -(at.ry || 0)).toArray(); }
    const hip = V(k.hip[0], k.hip[1] - .045 * beat, k.hip[2]);
    this.torso.position.copy(hip); this.torso.rotation.set(k.pitch, k.twist, k.lean); this.torso.updateMatrix();
    const on = (x, y, z) => V(x, y, z).applyMatrix4(this.torso.matrix);
    this.head.position.copy(on(0, 1.32, .03)); this.head.rotation.set(k.pitch * .4 + k.nod, k.twist * .5, k.lean * .4 + Math.sin(T * 3.01) * .03);
    for (const a of [this.armL, this.armR]) a.l1 = a.l2 = .4 + .08 * k.long;
    this.armL.reach(on(-.5, .72, 0), V(...k.l), V(...k.pl)); this.armR.reach(on(.5, .72, 0), V(...k.r), V(...k.pr));
    const cat = clamp(lerp(catOf(key.from), catOf(key.to), clamp(key.t(0)))), flip = key.to[0] === "-" ? -1 : 1;
    for (const c of [...this.claws, this.tail]) c.visible = cat > .02;
    this.claws.forEach(c => c.scale.setScalar(Math.max(.01, cat))); this.tail.scale.set(flip * Math.max(.01, cat), Math.max(.01, cat), Math.max(.01, cat)); this.tail.rotation.set(0, 0, .16 * Math.sin(B * Math.PI));
    for (const [leg, foot, f, s] of [[this.legL, this.footL, k.fl, -1], [this.legR, this.footR, k.fr, 1]]) {
      const kicked = clamp((f[1] - .5) / .5);
      leg.reach(on(s * .17, -.04, 0), V(f[0], f[1] + .12, f[2]), V(s * .35, .1, 1));
      foot.position.copy(leg.end).y -= .1; foot.rotation.set(-kicked * .9, s * .35 * (1 - kicked), kicked * .5 * Math.sign(f[0]));
    }
    this.handL.position.copy(this.armL.end); this.handR.position.copy(this.armR.end);

    PARTS.forEach((p, i) => { LIGHT.uRaws.value[i + 1] = this.raw[p]; });
    const done = 1 - this.raw.head, t = clamp(key.t(0));         // the face is only slits until it is carved
    let f = fx.face ? FACES[fx.face] : mix(faceOf(key.from), faceOf(key.to), t); if (!fx.face && f[4] > .5) f = mix(f, FACES.stern, ramp(key.after, .6, 1.1));
    const big = v => Math.max(.001, v), seen = v => ramp(v, .35, .65);
    this.eyes.forEach(e => e.scale.set(1, (T % 4.1 < .12 ? .12 : 1) * lerp(.22, f[1], done) * (fx.squint ? .35 : 1), 1));
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = s * .42 * f[0] * done; b.position.y = .215 - .035 * Math.max(0, f[0]) * done; });
    this.smile.scale.set(big(seen(f[2]) * lerp(.5, 1, done)), big(lerp(.16, 1, done)), 1); this.smile.visible = f[2] > .36;
    const chew = fx.chew ? .6 + .5 * Math.abs(Math.sin(T * 14)) : 1; this.set.visible = f[3] > .36; this.set.scale.set(big(seen(f[3]) * chew), 1, 1);
    this.shout.visible = f[4] > .36; this.shout.scale.set(big(seen(f[4]) * lerp(.4, 1, done)), big(seen(f[4]) * lerp(.2, 1, done)), 1);
    this.snow.forEach((s, i) => { const u = fx.snow || 0; s.visible = u > .02; s.scale.set(...[[.43, .47, .43], [.21, .12, .19], [.21, .12, .19]][i].map((v, j) => v * (j === 1 ? (i ? u : .84 + .16 * u) : i ? .55 + .45 * u : .9 + .1 * u) * (1.12 + (i ? 0 : .12 * this.raw.head)))); });
    const power = fx.medal || 0; this.medal.visible = power > .02; this.medal.scale.setScalar(Math.max(.001, power)); this.medal.position.z = .36 + .05 * power;
    const glow = fx.glow || 0;
    LIGHT.uGlow.value.setRGB(1.0 * glow, .72 * glow, .2 * glow);
    this.o.updateMatrixWorld(true);
  }
  part(p) {                                                     // where the hint points for each part
    const o = { head: this.head, armR: this.handR, armL: this.handL, chest: this.torso, legs: this.footR, robe: this.torso }[p];
    return o.localToWorld(V(...{ head: [0, .1, .45], chest: [0, .55, .4], robe: [0, -.1, .4], armR: [0, 0, 0], armL: [0, 0, 0], legs: [0, .3, 0] }[p]));
  }
}
