"""Render one or more narrated films, or inspect their per-sentence frames."""
import argparse
from functools import lru_cache
import importlib
import math

from PIL import Image

from house_style import Beat, BUILD, HERE, Frame, INK, LINE, ROSE, SOFT, WASH, ease, font
from finish import encode
from tts import synthesize

VIDEOS = ("nwqlib", "lchs", "qflow", "downfolding", "gcim", "deeponet", "bayesian")


@lru_cache(None)
def caption(text):
    face = font(36, False)
    words = text.split()
    if face.getlength(text) <= 1600:
        return [text]
    def balance(i):
        left, right = " ".join(words[:i]), " ".join(words[i:])
        widths = face.getlength(left), face.getlength(right)
        penalty = 160 if words[i-1].lower() in ("a", "the", "an", "in", "of", "on", "to") else 0
        return abs(widths[0]-widths[1])+penalty-(150 if left.endswith((".", ",")) else 0)
    pos = min(range(1, len(words)), key=balance)
    lines = [" ".join(words[:pos]), " ".join(words[pos:])]
    if max(face.getlength(line) for line in lines) > 1730:
        raise ValueError(f"Caption too long: {text}")
    return lines


def frame(scene, shots, i, t, width):
    shot = shots[i]
    b = Beat(shot, t)
    f = Frame(width)
    title, ref, draw = scene.SHOTS[shot["key"]]
    # The cut is inside the breathing space, leaving speech and captions intact.
    opacity = min(ease((t-shot["start"])/.44) if i else 1,
                  ease((shot["end"]-t)/.44) if i+1 < len(shots) else 1)
    f.label(78, 51, scene.NAME, ROSE)
    f.text(1522, 51, ref, 23, SOFT, "right", a=opacity)
    f.line(78, 88, 1522, 88, LINE, 1.6, .6)
    f.line(78, 88, 78+1444*t/shots[-1]["end"], 88, ROSE, 3)
    with f.layer(y=16*(1-opacity), opacity=opacity):
        f.text(75, 149, title, 59, INK, bold=True, limit=1440)
        draw(f, b)
    f.line(78, 752, 1522, 752, LINE, 1.3, .66)
    for start, end, text in shot["lines"]:
        if start-.055 <= t < end+.21:
            lines = caption(text)
            for j, line in enumerate(lines):
                f.text(800, 816+46*(j-(len(lines)-1)/2), line, 36, INK, "center")
            break
    return f


def poster(scene):
    f = Frame(1920, WASH)
    scene.cover(f)
    first, second = scene.TITLE
    f.rect(84, 181, 120, 8, ROSE)
    f.text(80, 306, scene.NAME.split("  /  ")[0], 48, ROSE, bold=True, limit=710)
    f.text(76, 438, first, 95, INK, bold=True, limit=685)
    f.text(76, 551, second, 95, INK, bold=True, limit=685)
    return f.to_image().resize((960, 540), Image.Resampling.LANCZOS)


def sheet(scene, shots, folder):
    for i, shot in enumerate(shots):
        pictures = [frame(scene, shots, i, start+.79*(end-start), 800).to_image()
                    for start, end, _ in shot["lines"]]
        out = Image.new("RGB", (1600, 450*math.ceil(len(pictures)/2)))
        for j, picture in enumerate(pictures):
            out.paste(picture, (800*(j%2), 450*(j//2)))
        out.save(folder / f"{shot['key']}.jpg", quality=92)


def main(name, preview=False, sheets=False):
    scene = importlib.import_module(f"{name}.scene")
    script = importlib.import_module(f"{name}.narration").SCRIPT
    assert list(script) == list(scene.SHOTS)
    folder = BUILD / name
    shots = synthesize(script, folder)
    target = BUILD / "preview" if preview else HERE.parent / "explainers"
    still = poster(scene)
    if sheets:
        still.save(folder / "poster.jpg", quality=95)
        sheet(scene, shots, folder)
        return
    width, fps = (960, 15) if preview else (1920, 30)

    def frames():
        i = 0
        for k in range(math.ceil(shots[-1]["end"]*fps)):
            if k/fps >= shots[i]["end"]:
                i += 1
                print(name, shots[i]["key"], flush=True)
            yield frame(scene, shots, i, k/fps, width)

    encode(folder, target / f"{name}.mp4", frames(), shots, width, fps)
    still.save(target / f"{name}.jpg", quality=94, subsampling=0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("names", nargs="+", choices=VIDEOS)
    parser.add_argument("--preview", action="store_true")
    parser.add_argument("--sheets", action="store_true", help="check a frame for every spoken cue")
    args = parser.parse_args()
    for name in args.names:
        main(name, args.preview, args.sheets)
