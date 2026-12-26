"""Build index.html (which plays song.mp3 from beside it) and one-file.html (which carries the song inside).

usage: .venv/bin/python tools/build.py      (reads song.mp3; see README.md for setup)
"""
import base64
import io
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

here = Path(__file__).resolve().parent.parent
song, node = here / "song.mp3", here
FONT = "/System/Library/Fonts/Supplemental/Apple Chancery.ttf"

# Lyric times come from speech-to-text (timing.json); the beat was measured once at exactly 115 bpm.
# Lines are matched to the transcript in order, one section at a time.
import difflib
SECTIONS = [0, 32, 64, 92, 122, 150, 180, 209]
norm = lambda w: {"33": "thirtythree", "33,": "thirtythree", "thirty": "thirtythree"}.get(w.lower(), re.sub(r"[^a-z]", "", w.lower()))   # heard as "33" or "Thirty -three"
words = json.loads((here / "tools/timing.json").read_text())["words"]
starts, sung_at = [], []
for i, stanza in enumerate((here / "lyrics.txt").read_text().strip().split("\n\n")):
    heard = [w for w in words if SECTIONS[i] - 2 <= w["t"] < SECTIONS[i + 1] + 1 and norm(w["w"])]
    rows = stanza.splitlines()
    sung = [(norm(w), k) for k, l in enumerate(rows) for w in l.split()]
    first = {k: next(n for n, s in enumerate(sung) if s[1] == k) for k in range(len(rows))}
    hits = {}
    for m in difflib.SequenceMatcher(None, [s[0] for s in sung], [norm(w["w"]) for w in heard], autojunk=False).get_matching_blocks():
        for j in range(m.size):
            hits.setdefault(sung[m.a + j][1], []).append((m.a + j, heard[m.b + j]))
    for k, text in enumerate(rows):
        n, w = hits[k][0]
        starts.append([w["t"] - .3 * (n - first[k]), hits[k][-1][1]["e"], text])
        # when each word of the line is sung; words the transcript missed are spaced between their neighbours
        known = {m - first[k]: h["t"] for m, h in hits[k]}; known.setdefault(0, starts[-1][0]); count = len(text.split())
        times = []
        for i in range(count):
            lo = max(j for j in known if j <= i); hi = min((j for j in known if j > i), default=None)
            times.append(round(known[lo] + (i - lo) * ((known[hi] - known[lo]) / (hi - lo) if hi is not None else .3), 2))
        sung_at.append(times)
lines = []
for n, (a, e, text) in enumerate(starts):
    nxt = starts[n + 1][0] if n + 1 < len(starts) else 209
    lines.append([round(a, 2), round(nxt - .15 if nxt - e < 3 else e + 1, 2), text, sung_at[n]])


def data_uri(img):
    buf = io.BytesIO(); img.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

def lettering(rows, size, spacing, stroke, blur):
    """White lettering on black: rows of (text, font size)."""
    img = Image.new("L", size, 0); d = ImageDraw.Draw(img)
    fonts = [ImageFont.truetype(FONT, s) for _, s in rows]
    y = (size[1] - sum(spacing)) / 2
    for (text, _), f, h in zip(rows, fonts, spacing):
        d.text((size[0] / 2, y + h / 2), text, font=f, fill=255, anchor="mm", stroke_width=stroke, stroke_fill=255)
        y += h
    return img.filter(ImageFilter.GaussianBlur(blur))

engraving = lettering([("The", 125), ("Legend", 178), ("of", 115), ("Jade", 205), ("33", 185)], (640, 870), [135, 190, 150, 205, 190], 3, 2.2)
digits = lettering([("33", 250)], (384, 384), [384], 7, 1)
edge = lettering([("33", 250)], (384, 384), [384], 20, 1)          # dark cut edge keeps the gold readable in bright light
seal = Image.composite(Image.new("RGB", (384, 384), (255, 226, 130)), Image.new("RGB", (384, 384), (110, 22, 8)), digits); seal.putalpha(edge)

# Every lyric word, brushed once in wet ink; the card lays them out to fit any screen.
SIZE, LINE, CELL, PAD, SHEET = 92, 116, 176, 26, 2048                 # CELL leaves room for tall and hanging strokes
face = ImageFont.truetype(FONT, SIZE); x = y = 0; words_at = {}
for word in sorted({w for l in lines for w in l[2].split()}):
    w = round(face.getlength(word))
    if x + w + 2 * PAD > SHEET: x, y = 0, y + CELL
    words_at[word] = [x, y, w]; x += w + 2 * PAD + 40                # a clear gap, so no word shows its neighbour's swashes
mask = Image.new("L", (SHEET, y + CELL), 0); d = ImageDraw.Draw(mask)
for word, (x, y, w) in words_at.items():
    d.text((x + PAD, y + 114), word, font=face, fill=255, anchor="ls", stroke_width=2, stroke_fill=255)
wet = Image.new("RGBA", mask.size, (22, 34, 31, 0)); wet.putalpha(mask)
brush = {"size": SIZE, "line": LINE, "cell": CELL, "pad": PAD, "words": words_at, "src": data_uri(wet)}

bundle = subprocess.run([str(node / "node_modules/.bin/esbuild"), str(here / "src/main.js"), "--bundle", "--minify", "--format=iife", "--target=es2020", "--legal-comments=none"],
                        capture_output=True, text=True, env={**os.environ, "NODE_PATH": str(node / "node_modules")})
if bundle.returncode:
    sys.exit(bundle.stderr)
data = {"LINES": lines, "BEAT": {"period": 60 / 115, "offset": .482}, "ENGRAVING": data_uri(engraving), "SEAL": data_uri(seal), "BRUSH": brush}
html = (here / "src/card.html").read_text()
for key, val in {"__DATA__": json.dumps(data), "__SCRIPT__": bundle.stdout.replace("</script", "<\\/script")}.items():
    assert html.count(key) == 1, key
    html = html.replace(key, val)
# index.html plays song.mp3 from beside it, so the page opens fast; one-file.html carries the song inside, for sending as a single file
(here / "index.html").write_text(html.replace("__AUDIO__", ""))
(here / "one-file.html").write_text(html.replace("__AUDIO__", base64.b64encode(song.read_bytes()).decode()))
print(f"{len(lines)} lyric lines, first {lines[0][:2]}, last {lines[-1][:2]}; page {len(html) // 1000} KB, song {song.stat().st_size // 1000} KB beside it")
