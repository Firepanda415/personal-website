"""Digitize the two curves used in the film from the DOE manuscript for the journal article.

Usage: python qflow/extract_data.py path/to/17290001.pdf
The raster coordinates are specific to the embedded plots in that PDF. Medians trace
the middle of the ink in a column. Skip empty columns of dashed curves.
"""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image


def ink(im, rgb, xs, ys):
    y, x = np.where((im[ys, xs] == rgb).all(axis=2))
    cols = np.unique(x)
    return cols+xs.start, np.array([np.median(y[x == i]) for i in cols])+ys.start


def extract(pdf):
    folder = Path(__file__).resolve().parents[1] / "build"
    folder.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=folder) as tmp:
        prefix = Path(tmp) / "plot"
        subprocess.run(["pdfimages", "-f", "6", "-l", "8", "-png", pdf, prefix], check=True)
        water, hf = (np.asarray(Image.open(f"{prefix}-{j:03}.png")) for j in [0, 4])
    assert water.shape == (3000, 3000, 3) and hf.shape == (2321, 3984, 3)
    # Figure 3. Grid intersections (0, -76.05) and (12000, -76.30).
    x, y = ink(water, (31, 119, 180), slice(537, 970), slice(115, 1220))
    n = (x-536.5)/2178*12000
    e = -76.05-(y-111.5)/1004*.25
    assert n[-1] > 2300 and abs(e[-1]+76.310) < .002
    data = {"water": [n.round(1).tolist(), e.round(5).tolist()]}
    # Figure 5. Exclude the legend at upper left. Sample at 0.02 Å for display.
    r = np.arange(.90, 2.501, .02)
    data["distance"] = r.round(2).tolist()
    for key, color in [("ccsd", (42, 120, 214)), ("weighted", (27, 175, 122)), ("mean", (235, 104, 52))]:
        x, y = ink(hf, color, slice(585, 3796), slice(37, 900))
        use = (x > 1020) | (y > 305)
        rr = 1+(x[use]-880.5)*1.5/2914
        energy = -100.10-(y[use]-106.5)/662*.2
        assert rr.min() < .90 and rr.max() > 2.48 and np.diff(rr).max() < .1
        data[key] = np.interp(r, rr, energy).round(5).tolist()
    for key, last in [("weighted", -100.0887), ("mean", -100.2078)]:
        assert abs(data[key][-1]-last) < .002
    Path(__file__).with_name("data.json").write_text(json.dumps(data, indent=1)+"\n")


if __name__ == "__main__":
    extract(sys.argv[1])
