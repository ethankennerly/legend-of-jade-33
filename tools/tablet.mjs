// Plays the built card, muted, in Chrome on an Android tablet connected by USB, and reports load time and smoothness.
// usage: node tools/tablet.mjs OUTDIR [beat,beat,... | load]      (load: which functions the loading time goes to)
//      Touches only the tab it opens, and closes it at the end.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), [out, list = "6,17,29,49,82,99,115,155,184,189,235,249,337"] = process.argv.slice(2), WEB = 8133, DEV = 9444, url = `http://localhost:${WEB}/?run=${Date.now()}`, blank = `http://localhost:${WEB}/blank?${Date.now()}`;
mkdirSync(out, { recursive: true });
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8" }), sleep = ms => new Promise(r => setTimeout(r, ms));
let calm; const quiet = new Promise(r => { calm = r; });          // a heavy page left open in another tab can hold up Chrome's graphics for many seconds: wait that out on a blank page first
let told; const alone = new Promise(r => { told = r; });          // the page reports its own loading time before any debugger touches it
const TELL = `<script>(function f() { window.card && card.ready ? fetch('/ready?' + Math.round(performance.now()) + ' ms ' + JSON.stringify(card.built)) : setTimeout(f, 50); })()</script></body>`;
const server = createServer((q, r) => {
  if (q.url.startsWith("/calm")) { calm(); r.writeHead(204); return r.end(); }
  if (q.url.startsWith("/blank")) { r.writeHead(200, { "Content-Type": "text/html" }); return r.end("<body style='background:#e9dcc0'><script>let n = 0; (function f() { ++n > 20 ? fetch('/calm') : requestAnimationFrame(f); })()</script>"); }
  if (q.url.startsWith("/ready")) { told(decodeURIComponent(q.url.slice(7))); r.writeHead(204); return r.end(); }
  const name = { "/": "index.html", "/song.mp3": "song.mp3" }[q.url.split("?")[0]], file = name && join(root, name); if (!file || !existsSync(file)) { r.writeHead(404); return r.end(); }
  let data = readFileSync(file); if (name.endsWith("html")) data = Buffer.from(data.toString().replaceAll(".4545", ".4545" + String(Date.now()).slice(-6)).replace("</body>", TELL));      // shaders the tablet has never seen, as on a first visit
  const type = name.endsWith("mp3") ? "audio/mpeg" : "text/html", m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || "");
  if (m) { const a = +m[1], b = m[2] ? +m[2] : data.length - 1; r.writeHead(206, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Range": `bytes ${a}-${b}/${data.length}`, "Content-Length": b - a + 1 }); r.end(data.subarray(a, b + 1)); }
  else { r.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": data.length, "Cache-Control": "no-store" }); r.end(data); }
}).listen(WEB);
const shut = () => fetch(`http://127.0.0.1:${DEV}/json`).then(r => r.json()).then(l => Promise.all(l.filter(x => x.url === blank).map(x => fetch(`http://127.0.0.1:${DEV}/json/close/${x.id}`)))).catch(() => {});
let tab, code = 0; const stop = setTimeout(async () => { console.log("TIMED OUT: the page stopped answering"); await shut(); if (tab) await fetch(`http://127.0.0.1:${DEV}/json/close/${tab.id}`).catch(() => {}); try { adb("reverse", "--remove", `tcp:${WEB}`); adb("forward", "--remove", `tcp:${DEV}`); } catch {} process.exit(2); }, 110000);
try {
  adb("reverse", `tcp:${WEB}`, `tcp:${WEB}`); adb("forward", `tcp:${DEV}`, "localabstract:chrome_devtools_remote");
  const open = u => adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", `"${u}"`, "com.android.chrome"), t0 = Date.now();
  const old = await fetch(`http://127.0.0.1:${DEV}/json`).then(r => r.json()).then(l => l.filter(x => /legend-of-jade-33/.test(x.url)).length).catch(() => 0); if (old) console.log("note:", old, "other tab(s) on the tablet have this card open");
  open(blank); await Promise.race([quiet, sleep(40000)]); console.log("Chrome was busy with other tabs for", Date.now() - t0, "ms"); open(url);
  const own = await Promise.race([alone, sleep(45000)]); console.log("on its own, ready after", own || "more than 45 s");
  for (let i = 0; i < 60 && !tab; i++) { await sleep(250); tab = await fetch(`http://127.0.0.1:${DEV}/json`).then(r => r.json()).then(l => l.find(p => p.url === url)).catch(() => null); }
  if (!tab) throw new Error("could not reach the test tab");
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const wait = new Map(), errors = [];
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description); if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push(d.params.args.map(a => a.value ?? a.description).join(" ").slice(0, 500)); });
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async s => { const r = await send("Runtime.evaluate", { expression: s, returnByValue: true, awaitPromise: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result.value; };
  await send("Runtime.enable"); const load = list === "load";
  if (load) { await send("Page.enable"); await send("Profiler.enable"); await send("Profiler.setSamplingInterval", { interval: 2000 }); await send("Profiler.start"); await send("Page.reload", { ignoreCache: true }); await sleep(400); }
  let ready = 0; for (let i = 0; i < 200 && !ready; i++) { ready = await ev("window.card && card.ready ? Math.round(performance.now()) : 0").catch(() => 0); if (!ready) await sleep(150); }
  console.log("shaders", await ev("JSON.stringify(card.built)"));
  console.log("ready after", ready, "ms; first paint", await ev("Math.round(performance.getEntriesByType('paint')[0]?.startTime || 0)"), "ms");
  console.log("marks", await ev("JSON.stringify((({ responseStart, responseEnd, domInteractive }) => ({ responseStart, responseEnd, domInteractive }))(performance.getEntriesByType('navigation')[0]))"));
  if (load) {
    const { nodes, samples, timeDeltas } = (await send("Profiler.stop")).result.profile, by = new Map(nodes.map(n => [n.id, n])), up = new Map(), self = new Map(), all = new Map(); for (const n of nodes) for (const c of n.children || []) up.set(c, n.id);
    const nm = n => `${n.callFrame.functionName || "(anon)"}:${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`;
    samples.forEach((s, i) => { const d = timeDeltas[i] / 1000, met = new Set(); self.set(nm(by.get(s)), (self.get(nm(by.get(s))) || 0) + d); for (let k = s; k; k = up.get(k)) { const n = nm(by.get(k)); if (!met.has(n)) { met.add(n); all.set(n, (all.get(n) || 0) + d); } } });
    const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([n, d]) => `${Math.round(d)} ${n}`).join("\n  "); console.log("SELF ms\n  " + top(self) + "\nTOTAL ms\n  " + top(all));
    console.log("page load marks", await ev("JSON.stringify((({ responseStart, responseEnd, domInteractive, loadEventEnd }) => ({ responseStart, responseEnd, domInteractive, loadEventEnd }))(performance.getEntriesByType('navigation')[0]))"));
  }
  console.log(await ev("(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); const s = g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'no webgl2'; g?.getExtension('WEBGL_lose_context')?.loseContext(); return s + ', page ' + innerWidth + 'x' + innerHeight + ' at ' + devicePixelRatio + ', ' + navigator.userAgent.match(/Chrome.[0-9]+/)[0]; })()"));
  const smooth = secs => ev(`new Promise(r => { const t0 = performance.now(), g = []; let p = t0; (function f(t) { const n = performance.now(); g.push(n - p); p = n; if (n - t0 > ${secs * 1000}) { g.shift(); r({ fps: +(g.length / (n - t0) * 1000).toFixed(1), worst: Math.round(Math.max(...g)) }); } else requestAnimationFrame(f); })(); })`);
  const say = async (name, secs) => { const s = await smooth(secs); console.log(name.padEnd(9), String(s.fps).padStart(5), "fps, longest frame", s.worst, "ms, script", await ev("+card.busy.toFixed(1)"), "ms, sharpness", await ev("+card.ratio?.toFixed(2)")); return s; };
  if (!load) {
  await say("title", 2); await ev("card.song.muted = true"); for (let i = 0; i < 3; i++) { await ev("card.tap()"); await sleep(300); } await say("opening", 4);
  let least = 99; for (const b of list.split(",")) { await ev(`card.song.currentTime = ${.482 + b * 60 / 115}`); const s = await say("beat " + b, 2.5); least = Math.min(least, s.fps); }
  const pic = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); if (pic.result?.data) writeFileSync(join(out, "tablet.jpg"), Buffer.from(pic.result.data, "base64"));
  console.log("slowest scene", least, "fps; song playing:", await ev("!card.song.paused")); } if (errors.length) { console.log("ERRORS", errors.slice(0, 3).join("\n")); code = 1; }
} catch (e) { console.log("FAIL", e.message); code = 1; }
clearTimeout(stop); await shut(); if (tab) await fetch(`http://127.0.0.1:${DEV}/json/close/${tab.id}`).catch(() => {});
adb("reverse", "--remove", `tcp:${WEB}`); adb("forward", "--remove", `tcp:${DEV}`); server.close(); process.exit(code);
