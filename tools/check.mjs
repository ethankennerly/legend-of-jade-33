// Checks the built card in Chrome. usage: node check.mjs CARD.html OUTDIR play | a | b | c | d | e | f | g | h | sizes | motion | clip | cost | pop
// A letter photographs one share of the scenes, so they can run side by side; "play" taps through the card for real.
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [cardPath, out, mode] = process.argv.slice(2), port = 9370 + ["a", "b", "c", "d", "e", "f", "g", "h", "sizes", "motion", "play", "clip", "cost", "pop"].indexOf(mode);
mkdirSync(out, { recursive: true });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "jade-chrome-"))}`,
  "--no-first-run", "--mute-audio", "--window-size=405,720", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.error("timed out"); chrome.kill(); process.exit(2); }, 60000);
let code = 0;
const check = (name, ok, info = "") => { console.log(ok ? "PASS" : "FAIL", name, info); if (!ok) code = 1; };
try {
  let page;
  for (let i = 0; i < 50 && !page; i++) { await sleep(200); page = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(p => p.type === "page")).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const wait = new Map(), errors = [];
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)(d); wait.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description);
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map(a => a.value ?? a.description).join(" ").slice(0, 700)); });
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async s => { const r = await send("Runtime.evaluate", { expression: s, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; };
  const shot = async name => writeFileSync(join(out, name), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 88 })).result.data, "base64"));
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 405, height: 720, deviceScaleFactor: mode === "play" ? 1 : 2, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(cardPath).href });
  let up = false; for (let i = 0; i < 100 && !up; i++) { await sleep(100); up = await ev("!!(window.card && card.ready)").catch(() => false); }
  if (!up) throw new Error("card did not load: " + errors.join("\n"));
  const tap = async (x = 200, y = 330) => { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };

  if (mode === "sizes") {                                       // every lyric line must fit its tablet, at a readable size, on every screen
    const sizes = [[320, 568], [390, 844], [600, 600], [768, 1024], [667, 375], [844, 390], [1024, 768], [1440, 900], [2560, 1080]];
    for (const [i, [width, height]] of sizes.entries()) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }); await sleep(120); let least = 999, bad = [];
      const lines = await ev("CARD.LINES.map(l => (l[0] + l[1]) / 2)"); for (const T of lines) { await ev(`card.still(3, ${T}, 6)`); const w = await ev("card.words()"); least = Math.min(least, w.px); if (!w.inside) bad.push(w.text); }
      check(`${width}x${height}: all lines fit, letters at least 24px`, !bad.length && least >= 24, `smallest ${least}px ${bad.join(" / ")}`);
      await ev(`card.still(3, ${.482 + [28.8, 179, 190.1][i % 3] * 60 / 115}, 6)`); await sleep(100); await shot(`size-${i}.jpg`);
    }
    execFileSync("ffmpeg", ["-v", "error", "-y", ...sizes.flatMap((_, i) => ["-i", join(out, `size-${i}.jpg`)]), "-filter_complex", sizes.map((_, i) => `[${i}]scale=640:520:force_original_aspect_ratio=decrease,pad=660:540:(ow-iw)/2:(oh-ih)/2:gray[v${i}]`).join(";") + ";" + sizes.map((_, i) => `[v${i}]`).join("") + "xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h1|w0_h0+h1|w0+w1_h0+h1", "-frames:v", "1", join(out, "sheet-sizes.jpg")]);
  } else if (mode === "motion") {                               // a limb that jumps between two frames, far beyond its speed just before and after, is a glitch
    const jumps = await ev(`(() => { const out = [], n = 60 * 209, d = [[0, 0, 0, 0]]; let p = card.pose(0);
      for (let i = 1; i <= n; i++) { const q = card.pose(i / 60); d.push(q.map((v, j) => Math.hypot(...v.map((c, a) => c - p[j][a])))); p = q; }
      for (let i = 2; i < d.length - 2; i++) d[i].forEach((v, j) => { if (v > .16 && v > 2.5 * Math.max(d[i - 1][j], d[i + 1][j])) out.push([((i / 60 - .482) * 115 / 60).toFixed(1), "lhand rhand lfoot rfoot".split(" ")[j], v.toFixed(2)].join(" ")); });
      return out; })()`);
    check("no limb jumps anywhere in the song", !jumps.length, jumps.length + " " + jumps.slice(0, 24).join(" | "));
    const off = await ev("card.offbeat()"); check("every move and blow lands on a beat or half-beat", !off.length, off.slice(0, 20).join(" | "));
  } else if (mode === "cost") {                                 // what an old tablet has to pay for each frame
    const nav = await ev("(() => { const n = performance.getEntriesByType('navigation')[0]; return Math.round(n.domContentLoadedEventEnd) + ' ms to ready'; })()"); console.log("load", nav);
    let worst = [0, 0]; for (const [name, b, p] of [["title", 0, 0], ["opening", 6.1, 3], ["rats", 17, 3], ["mold", 29, 3], ["door", 49, 3], ["snow", 82, 3], ["books", 99.5, 3], ["duet", 115, 3], ["trio", 155.5, 3], ["water", 184, 3], ["cat", 189, 3], ["fire", 203, 3], ["flight", 235, 3], ["dumplings", 249, 3], ["campfire", 263, 3], ["ally", 337, 3], ["final", 400, 3]]) {
      const c = await ev(`card.cost(${Math.max(0, .482 + b * 60 / 115)}, ${p})`); worst = [Math.max(worst[0], c.calls), Math.max(worst[1], c.triangles)]; console.log(name.padEnd(10), String(c.calls).padStart(4), "draws", String(Math.round(c.triangles / 1000)).padStart(5) + "k triangles", String(c.ms).padStart(6), "ms script", c.programs, "programs", JSON.stringify(c.by)); }
    check("light enough for a 2017 tablet: at most 150 draws and 90k triangles", worst[0] <= 150 && worst[1] <= 90000, worst.join(" / "));
  } else if (mode === "pop") {                                  // nothing may appear, vanish or jump in plain sight (the guitar swings from behind his back; the rocks are punched to pieces)
    const bad = await ev(`(() => { const names = card.names(), out = [], n = 30 * 209; let p = card.seen(2.7); for (let i = 82; i <= n; i++) { const q = card.seen(i / 30), at = ((i / 30 - .482) * 115 / 60).toFixed(1), nm = k => names[k] || k;
      const open = v => v[3] > .25 && Math.abs(v[4]) < .72 && Math.abs(v[5]) < .8, xy = v => v.slice(4).map(x => x.toFixed(2)).join();
      for (const k in q) { if (!p[k]) { if (open(q[k]) && nm(k) !== "guitar") out.push(at + " " + nm(k) + " appears at " + xy(q[k])); } else if (Math.hypot(q[k][0] - p[k][0], q[k][1] - p[k][1], q[k][2] - p[k][2]) > 1 && Math.min(q[k][3], p[k][3]) > .25) out.push(at + " " + nm(k) + " jumps"); }
      for (const k in p) if (!q[k] && open(p[k]) && !["guitar", "rock"].includes(nm(k))) out.push(at + " " + nm(k) + " vanishes at " + xy(p[k])); p = q; } return out; })()`);
    console.log(bad.join(" | ")); check("nothing pops in, out or about", !bad.length, bad.length);
  } else if (mode === "clip") {                                 // hands and feet touch things; they never pass through them
    const deep = await ev(`(() => { const m = {}; for (let b = 4; b < 400; b += .1) for (const c of card.clip(.482 + b * 60 / 115)) { const k = c.replace(/ \\S+$/, "") + " at beats " + Math.floor(b / 4) * 4, d = +c.split(" ").pop(); if (!(m[k]?.[0] > d)) m[k] = [d, b.toFixed(1)]; } return Object.entries(m).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => k + ": " + v.join(" deep at ")); })()`);
    check("no hand or foot cuts through a door, foe or guitar", !deep.length, deep.length + "\n  " + deep.slice(0, 40).join("\n  "));
  } else if (mode !== "play") {
    // [song beat, taps after the third]; the first three of sheet a are the opening
    const beats = { a: [1.5, 3.4, 4.3, 6.1, 20.5, 29, 40, 45.1, 49, 57.5], b: [61, 78, 82, 84, 85.4, 89, 93.4, 107, 115, 141.3], c: [126.8, 128, 130.1, 148.6, 155.5, 160.1, 164.1, 168.1, 172.5, 179],
      d: [186, 187, 187.8, 188, 189, 190, 191, 192, 193.3, 194], e: [210.2, 212.5, 218.1, 220.1, 222, 231, 235, 240, 244, 249], f: [253.5, 256.2, 268.1, 269.5, 290, 330.1, 338, 347, 352, 401] };
    const sheets = Object.fromEntries(Object.entries(beats).map(([n, l]) => [n, l.map(b => [3, .482 + b * 60 / 115, n === "a" ? 3 : 6])]));
    sheets.g = [[0, 0, 0], [1, 0, 0], [2, 0, 0], ...[96, 97, 98, 99.5, 100, 101.2, 104].map(b => [3, .482 + b * 60 / 115, 6])];
    sheets.i = [23.2, 26, 104.8, 105.3, 142.6, 143.4, 14.6, 185.4, 249, 73.2].map(b => [3, .482 + b * 60 / 115, 6]);      // the wall, the guitar swung round, and arrivals half way
    sheets.j = [218, 218.25, 218.5, 218.75, 219, 219.5, 26, 75, 104, 168].map(b => [3, .482 + b * 60 / 115, 6]);      // one stroke of the mop, and dark polished pieces
    sheets.k = [69, 71, 73, 75, 77, 69, 71, 73, 75, 77].map((b, i) => [3, .482 + b * 60 / 115, i < 5 ? 0 : 6]);      // snow settling on rough and polished stone
    sheets.h = [177.5, 178, 160, 170, 220, 309, 310, 338, 341.5, 352].map(b => [3, .482 + b * 60 / 115, 6]);      // consecutive frames of two moves
    const s = mode;
    for (const [i, [p, T, n]] of sheets[s].entries()) { await ev(`card.still(${p}, ${T}, ${n})`); await sleep(150); await shot(`${s}-${i}.jpg`); }
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(out, `${s}-%d.jpg`), "-vf", "scale=405:-1,tile=5x2", "-frames:v", "1", join(out, `sheet-${s}.jpg`)]);
  } else {
    await sleep(900);
    check("hint shows before the first tap", await ev("card.hintOn()"));
    check("no words before the song", await ev("document.getElementById('line').textContent === ''"));
    await tap(); await sleep(700); check("tap 1 uncovers The Legend, no song yet", await ev("card.phase === 1 && card.song.paused && Math.abs(card.edge - .25) < .05")); check("hint hides after a tap", !(await ev("card.hintOn()")));
    await sleep(2100); check("hint returns when idle", await ev("card.hintOn()"));
    await tap(); await sleep(700); check("tap 2 uncovers of Jade", await ev("card.phase === 2 && card.song.paused && Math.abs(card.edge + .62) < .05"));
    await tap(); await sleep(3100); check("tap 3 uncovers 33 and starts the song", await ev("card.phase === 3 && !card.song.paused && card.song.currentTime > 2 && card.edge < -2"), await ev("card.song.currentTime"));
    check("animation follows song", await ev("Math.abs(card.time() - card.song.currentTime) < .15"));
    for (let i = 0; i < 6; i++) { await tap(); await sleep(120); }
    await sleep(500); check("six more taps finish the carving", await ev("card.carved === 6 && Object.values(card.jade.raw).every(v => v < .05)"));
    for (const [b, kind] of [[29, "mold"], [50, "wood"], [89, "leaf"], [115, "note"], [183, "water"], [200, "fire"]]) { await ev(`card.song.currentTime = ${.482 + b * 60 / 115}`); await sleep(250); await tap(); check(`tap at beat ${b} answers with ${kind}`, await ev("card.story()") === kind); }
    await sleep(6500); check("no hint once finished", !(await ev("card.hintOn()")));
    const fps = await ev("new Promise(r => { let n = 0; const t = performance.now(); (function f() { n++; performance.now() - t > 2000 ? r(Math.round(n / 2)) : requestAnimationFrame(f); })(); })"); check("smooth enough on this Mac", fps >= 30, fps + " fps");
    await ev("card.song.currentTime = card.song.duration - .5"); await sleep(1500); check("reaches the end", await ev("card.phase") === 4);
    await tap(); await sleep(600); check("tap at the end resets to the mold-covered stone", await ev("card.phase === 0 && card.carved === 0"));
    for (let i = 0; i < 5; i++) await tap(); await sleep(900); check("five frantic taps still show the whole title, rock unbroken", await ev("card.phase === 3 && card.edge < -2 && card.time() < 2 && !card.jade.o.visible && card.carved === 0"), await ev("card.edge + ' at ' + card.time()"));
  }
  check("no script or shader errors", errors.length === 0, errors.slice(0, 2).join("\n"));
} catch (e) { console.error("FAIL", e); code = 1; }
clearTimeout(watchdog); chrome.kill(); process.exit(code);
