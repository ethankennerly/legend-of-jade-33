"""Print each sung word as beat number and word, to place moves on words."""
import json
from pathlib import Path

words = json.loads((Path(__file__).parent / "timing.json").read_text())["words"]
P, O, row, last = 60 / 115, .482, [], 0
for w in words:
    if w["t"] - last > 1.2 and row:
        print(" ".join(row)); row = []
    row.append(f'{(w["t"] - O) / P:.1f}:{w["w"]}'); last = w["e"]
print(" ".join(row))
