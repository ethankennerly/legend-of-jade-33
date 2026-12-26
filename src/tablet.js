// Lyrics as dishu, the water calligraphy brushed on paving stones in Chinese parks: each word is painted as it is sung, then dries.
import * as THREE from "three";
import { stone, bake, M, G, clamp, ramp } from "./stone.js";

const UNIT = 100;                                               // pixels per scene unit
// A plaque with scooped corners.
function plaque(w, h, c, d, mat) {
  const s = new THREE.Shape(), a = w / 2, b = h / 2, q = Math.PI / 2;
  s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.absarc(a, -b, c, 2 * q, q, true); s.lineTo(a, b - c); s.absarc(a, b, c, 3 * q, 2 * q, true); s.lineTo(-a + c, b); s.absarc(-a, b, c, 4 * q, 3 * q, true); s.lineTo(-a, -b + c); s.absarc(-a, -b, c, q, 0, true);
  return M(new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 5 }), mat);
}
export class Tablet {
  constructor(brush, wood, brass) {
    this.brush = brush; this.wood = wood; this.brass = brass; this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, .1, 50); this.cam.position.z = 20;
    this.face = stone({ col: "#d3d2c3", dark: "#b9baab", trans: .03, vein: .1, gloss: .7 });
    this.canvas = document.createElement("canvas"); this.x = this.canvas.getContext("2d"); this.o = new THREE.Group(); this.scene.add(this.o); this.key = "";
    const img = new Image(); img.onload = () => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); this.img = c; this.key = ""; this.ok = true; }; img.src = brush.src;      // unpacked once, and kept
  }
  fit(W, H, safe, ratio) {
    const aside = W / H > 1.45 && H < 560, m = Math.max(8, Math.min(W, H) * .022), w = aside ? Math.min(W * .37, 380) : Math.min(W - 2 * m, Math.max(860, W * .5)), h = aside ? Math.min(H - 2 * m, w * .92) : clamp(H * .18, Math.min(108, H * .24), 210);
    const cx = aside ? m + w / 2 : W / 2, cy = aside ? H / 2 : m + safe + h / 2;
    Object.assign(this.cam, { right: W / UNIT, top: H / UNIT }); this.cam.updateProjectionMatrix();
    this.o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); this.o.clear(); this.tex?.dispose();
    const u = w / UNIT, v = h / UNIT, c = Math.min(.18, v * .14), rim = Math.min(.09, v * .07);
    const back = plaque(u - .06, v - .06, c, .12, this.wood), line = plaque(u - 2 * rim - .06, v - 2 * rim - .06, c, .03, this.brass), slab = plaque(u - 2 * rim - .12, v - 2 * rim - .12, c, .05, this.face); line.position.z = .14; slab.position.z = .17;
    this.inner = { w: w - 2 * rim * UNIT - (w < 340 ? 10 : 26), h: h - 2 * rim * UNIT - 24 }; const edge = this.edge = 9; this.dpr = clamp(ratio, 1, 2); this.canvas.width = Math.round((this.inner.w + 2 * edge) * this.dpr); this.canvas.height = Math.round((this.inner.h + 2 * edge) * this.dpr);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    const wet = new THREE.Mesh(new THREE.PlaneGeometry((this.inner.w + 2 * edge) / UNIT, (this.inner.h + 2 * edge) / UNIT), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, toneMapped: false })); wet.position.z = .4;
    this.o.add(G(back, line, slab), wet); bake(this.o, false); this.home = [cx / UNIT, cy / UNIT]; this.drop = (cy + h) / UNIT; this.rows = aside ? 5 : 3; this.key = "";
    return aside ? { x: cx + w / 2, y: 0, w: W - (cx + w / 2), h: H } : { x: 0, y: 0, w: W, h: H - (cy + h / 2) };
  }
  // Try every way to break the line into rows and keep the one with the largest letters.
  arrange(text) {
    const words = text.split(" "), box = words.map(w => this.brush.words[w]), gap = this.brush.size * .27, n = words.length; let best = { k: 0 };
    for (let bits = 0; bits < 1 << (n - 1); bits++) {
      const rows = [[0]]; for (let i = 1; i < n; i++) bits >> (i - 1) & 1 ? rows.push([i]) : rows[rows.length - 1].push(i);
      if (rows.length > this.rows) continue;
      const width = rows.map(r => r.reduce((a, i) => a + box[i][2], 0) + gap * (r.length - 1)), k = Math.min(this.inner.w / Math.max(...width), this.inner.h / (rows.length * this.brush.line), .62 * this.inner.h / this.brush.line);
      const even = Math.max(...width) - Math.min(...width); if (k > best.k * 1.001 || k > best.k * .999 && even < best.even) best = { k, rows, width, even };
    }
    return { ...best, box, gap };
  }
  render(renderer, line, T, up) {
    const rehearse = !up && this.ok && !this.warm; this.o.visible = up > 0 || rehearse; if (!this.o.visible) return;
    if (rehearse) { this.warm = true; line = this.first; T = line[0] + 1; up = -9; this.o.traverse(q => { q.frustumCulled = false; }); }      // paint the first line once, far off screen, so it cannot stall the song
    this.o.position.set(this.home[0], this.home[1] - this.drop * (1 - up) ** 2, 0);
    if (this.ok) {
      const dry = line ? 1 - ramp(T, line[1] - .3, line[1]) : 0, wet = line ? line[3].map(t => Math.round(clamp((T - t + .1) / .3) * 8) / 8) : [], key = line ? line[2] + wet.map(v => v.toFixed(2)) + dry.toFixed(2) : "none";
      if (key !== this.key) {
        this.key = key; const x = this.x, d = this.dpr; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.canvas.width, this.canvas.height);
        if (line) {
          const { k, rows, width, box, gap } = this.plan = this.text === line[2] && this.planFor === this.tex ? this.plan : this.arrange(line[2]); this.text = line[2]; this.planFor = this.tex;
          const { line: lh, cell, pad } = this.brush; x.setTransform(d, 0, 0, d, this.edge * d, this.edge * d);
          rows.forEach((r, j) => { let px = (this.inner.w - width[j] * k) / 2; const py = (this.inner.h - rows.length * lh * k) / 2 + j * lh * k - (cell - lh) / 2 * k;
            for (const i of r) { const [sx, sy, w] = box[i], full = w + 2 * pad, put = (part, alpha) => { x.globalAlpha = alpha * dry; x.drawImage(this.img, sx, sy, full * part, cell, px - pad * k, py, full * part * k, cell * k); };
              put(1, .55); if (wet[i] > 0) put(wet[i], 1); px += (w + gap) * k; } });
        }
        this.tex.needsUpdate = true;
      }
    }
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(this.scene, this.cam);
  }
  report() { const p = this.plan; return p ? { text: this.text, rows: p.rows.length, px: Math.round(this.brush.size * p.k), inside: Math.max(...p.width) * p.k <= this.inner.w + 1 && p.rows.length * this.brush.line * p.k <= this.inner.h + 1 } : null; }
}
