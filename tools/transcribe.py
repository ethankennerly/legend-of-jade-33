"""Write word timings for the song, using local speech-to-text."""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

song, out = sys.argv[1], sys.argv[2]

# Decode with ffmpeg: faster-whisper's own reader breaks on the installed PyAV version.
raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", song, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
    capture_output=True, check=True).stdout
audio = np.frombuffer(raw, dtype=np.float32)

model = WhisperModel("small.en", device="cpu", compute_type="int8")
segments, _ = model.transcribe(
    audio,
    word_timestamps=True,
    condition_on_previous_text=False,
    initial_prompt="Rats, black mold, the manager, Jade, Claire, Shanghai, dumplings, violin.",
)
words = []
for s in segments:
    print(f"{s.start:7.2f} {s.end:7.2f} {s.text.strip()}", flush=True)
    words += [{"t": round(w.start, 2), "e": round(w.end, 2), "w": w.word.strip()} for w in s.words]
json.dump({"words": words}, open(out, "w"))
