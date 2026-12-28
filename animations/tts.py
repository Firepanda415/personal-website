"""One cue per spoken sentence. Keep unaffected takes when a line changes."""
import json
from pathlib import Path

import numpy as np
import soundfile as sf

RATE = 24000
VOICE = "am_puck"
SPEED = 1.0
_pipeline = None


def _speak(text):
    global _pipeline
    if _pipeline is None:
        from kokoro import KPipeline
        _pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    pieces = [np.asarray(result.audio) for result in
              _pipeline(text, voice=VOICE, speed=SPEED, split_pattern=None)]
    wave = np.concatenate(pieces)
    loud = np.flatnonzero(np.abs(wave) > 1e-3)
    pad = round(RATE * .055)
    return wave[max(0, loud[0]-pad):loud[-1]+pad]


def synthesize(script, folder):
    folder.mkdir(parents=True, exist_ok=True)
    takes = folder / "takes.json"
    old = json.loads(takes.read_text()) if takes.exists() else {}
    current, audio, shots = {}, [], []
    elapsed = 0

    def append(samples):
        nonlocal elapsed
        audio.append(samples)
        elapsed += len(samples)

    def pause(seconds):
        append(np.zeros(round(seconds * RATE), dtype=np.float32))

    for key, lines in script.items():
        shot = dict(key=key, start=elapsed/RATE, lines=[])
        pause(.48)
        for i, line in enumerate(lines):
            text, spoken = (line, line) if isinstance(line, str) else line
            name = f"{key}-{i}"
            wav = folder / (name + ".wav")
            spec = [spoken, VOICE, SPEED]
            if old.get(name) != spec or not wav.exists():
                sf.write(wav, _speak(spoken), RATE)
                print(name, spoken, flush=True)
            current[name] = spec
            wave, rate = sf.read(wav, dtype="float32")
            assert rate == RATE
            start = elapsed / RATE
            append(wave)
            shot["lines"].append([start, elapsed/RATE, text])
            pause(.29)
        if key == next(reversed(script)):
            # Adjust only the silent hold so the browser and both site labels
            # get exactly the same whole-second duration, even at half seconds.
            stop = round(elapsed/RATE + .97)*RATE
            append(np.zeros(stop-elapsed, dtype=np.float32))
        else:
            pause(.35)
        shot["end"] = elapsed/RATE
        shots.append(shot)
        takes.write_text(json.dumps(old | current, indent=2))
    sf.write(folder / "voice.wav", np.concatenate(audio), RATE)
    (folder / "timing.json").write_text(json.dumps(shots, indent=2, ensure_ascii=False))
    return shots


if __name__ == "__main__":
    import importlib
    import sys
    for video in sys.argv[1:]:
        synthesize(importlib.import_module(f"{video}.narration").SCRIPT,
                   Path(__file__).parent / "build" / "films" / video)
