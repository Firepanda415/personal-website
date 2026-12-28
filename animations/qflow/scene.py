"""Parallel QFlow. Page numbers follow the manuscript deposited as OSTI 17290001."""
from itertools import combinations
import json
import random
from pathlib import Path

from house_style import GOLD, INK, LINE, MINT, ROSE, SKY, SOFT, TAU, cos, ease, lerp, np, sin
from molecules import propane as chain, water as h2o

NAME = "Parallel QFlow  /  Quantum chemistry"
TITLE = "12 qubits", "at a time"
DATA = json.loads(Path(__file__).with_name("data.json").read_text())


def orbitals(f, x, y, r, t, u=0):
    for i in range(57):
        a = i*TAU/57+t*.085
        xx, yy = x+r*cos(a), y+r*.85*sin(a)
        pick = i in (0, 1, 2, 15, 27, 45)
        color = GOLD if i < 4 else MINT
        f.line(xx, yy, x+.92*r*cos(a), y+.92*r*.85*sin(a), color, 4, 1 if pick else 1-.85*u)
        if pick:
            f.glow(xx, yy, 28, color, .52*u)
            f.circle(xx, yy, 8*u, color)


def cover(f):
    f.glow(1191, 412, 375, MINT, .17)
    orbitals(f, 1191, 412, 321, 3)
    h2o(f, 1191, 366, 241, 4)


def water(f, b):
    h2o(f, 426, 396, 192, b.seconds)
    orbitals(f, 426, 448, 290, b.seconds, b(1.8, 2.8))
    f.label(426, 727, "Water   /   cc-pVTZ   /   Oxygen 1s frozen", SOFT, "center")
    f.text(866, 245, "4 occupied", 36, GOLD, bold=True)
    f.text(1090, 245, " + 53 virtual orbitals", 35, MINT)
    for i in range(57):
        xx, yy = 893+i%19*31, 317+i//19*40
        col = GOLD if i < 4 else MINT
        f.line(xx, yy-8, xx, yy+8, col, 2, b(.85))
        for s in (-1, 1):
            f.circle(xx, yy+8*s, 5, col, ease(2*b(.68, 1.6)-i/57))
    f.text(865, 470, "114 qubits", 51, INK, bold=True, a=b(1.15))
    f.arrow(985, 522, 985, 575, SOFT, 3, b(2))
    for i in range(12):
        f.point(881+(i//2)*46+(i%2)*16, 619, GOLD if i < 6 else MINT, 6, b(2.12))
    f.text(864, 691, "12 per active space", 46, MINT, bold=True, a=b(2.24))


def coverage():
    """A complete, small run of Figure 1 before sorting by orbital energy."""
    rng = random.Random(4)
    pairs = [list(combinations(range(n), 2)) for n in (4, 5)]
    seen, steps = set(), []
    while len(seen) < 60:
        o, v = [rng.sample(range(n), 3) for n in (4, 5)]
        cells = {(i, j) for i, p in enumerate(pairs[0]) for j, q in enumerate(pairs[1])
                 if set(p) <= set(o) and set(q) <= set(v)}
        if cells-seen:
            steps.append((o, v, seen, cells-seen))
            seen = seen | cells
    return steps


STEPS = coverage()


def cover_pairs(f, b):
    z = b.linear(1.88, 3.9)*len(STEPS)
    index = min(int(z), len(STEPS)-1)
    occ, vir, seen, new = STEPS[index]
    f.label(96, 244, "Small example   /   4 occupied, 5 virtual", SOFT)
    for y, n, chosen, col in [(568, 4, occ, GOLD), (344, 5, vir, MINT)]:
        for i in range(n):
            x = 128+i*129
            a = 1 if i in chosen else 1-.85*b(.83)
            f.line(x-43, y, x+43, y, col, 6, a)
            if n == 4:
                f.circle(x-13, y-23, 10, col, a)
                f.circle(x+13, y-23, 10, col, a*b(.93) if i in occ[:2] else a)
    rise = b(.04, .8)
    for i, j in zip(occ[:2], vir[:2]):
        a = 1-b(.87)
        x = lerp(141+129*i, 128+129*j, rise)
        f.point(x, 545-224*rise, INK, 10, a)
    f.text(352, 665, "3 occupied + 3 virtual", 33, INK, "center", True, b(1.1))
    f.label(1180, 244, "Virtual pairs", MINT, "center")
    f.label(1180, 638, "Rows are occupied pairs", GOLD, "center")
    for i in range(6):
        for j in range(10):
            x, y = 926+j*53, 290+i*51
            f.rect(x, y, 42, 40, LINE, .48)
            if (i, j) in seen:
                f.rect(x, y, 42, 40, SKY, .77)
            if (i, j) in new:
                f.rect(x, y, 42, 40, MINT, b(1.2)*(.48+.52*ease(2*(z-index))))
    f.text(1180, 694, f"{len(seen|new)} of 60 covered", 36, INK, "center", True, b(1.35))


def pool(f, b):
    f.label(800, 234, "One cycle   /   Schematic", SOFT, "center")
    symbols = ("A", "B", "C")
    colors = (GOLD, MINT, SKY)
    for j, x in enumerate((310, 800, 1290)):
        c = colors[j]
        f.text(x, 305, f"Space {symbols[j]}", 40, c, "center", True)
        for i in range(6):
            xx = x+(i-2.5)*45
            f.circle(xx, 374, 14, c if i >= 2 else INK, .87)
        f.text(x, 427, "DUCC   →   VQE", 30, SOFT, "center", a=b(1.81))
        # Separate downward updates from upward reads.
        for k in range(5):
            xx = x-92+k*45
            f.line(xx, 477, xx, 600, LINE, 2)
            read = b(1.86+j*.24, 2.48+j*.24)
            send = b(2.76+j*.27, 3.33+j*.27)
            f.point(xx, 600-123*read, SOFT, 5, sin(read*TAU/2))
            f.point(xx, 477+123*send, c, 7, sin(send*TAU/2))
            f.rect(xx-16, 602, 32, 32, c, .15+.85*send)
    for j, x in enumerate((800, 1290)):
        u = b(.3+j*.2, 1.5+j*.22)
        for k in range(2):
            xx = x-112.5+45*k
            f.line(xx, 374, 197.5+45*k, 374, INK, 2, sin(u*TAU/2)*.58)
            f.point(lerp(xx, 197.5+45*k, u), 374, GOLD, 9, b(.25))
    f.line(159, 659, 1441, 659, LINE, 2)
    f.text(800, 707, "Shared amplitudes   /   one owner per update", 33, INK, "center")
    f.point(258+1090*b(3.16, 3.9), 659, GOLD, 9, b(3.15))


def profile(f, b):
    n, energy = np.array(DATA["water"])
    f.label(173, 238, "Water   /   Energy in hartree", SOFT)
    x, y = 178+n*.36, 304+1170*(-76.05-energy)
    for i in range(6):
        yy = 304+58.5*i
        f.line(178, yy, 1037, yy, LINE, 1.5, .7)
        f.text(153, yy, f"−{76.05+.05*i:.2f}", 23, SOFT, "right")
    for i in (0, 500, 1000, 1500, 2000, 2387):
        f.text(178+i*.36, 670, f"{i:,}", 23, SOFT, "center")
    f.text(609, 717, "Active space in cycle 1", 28, SOFT, "center")
    f.rect(178, 288, 140*.36, 339, GOLD, .16*b(.4))
    u = .059*b(.32, 1.54)+.941*b(1.61, 3.61)
    f.trace(x, y, u, MINT, 4)
    f.line(178, 625.17, 1037, 625.17, SKY, 2.5)
    f.text(1140, 625, "CCSD reference", 31, SKY)
    f.text(1140, 337, "140 in parallel", 36, GOLD, bold=True, a=b(.77)*(1-b(2.6)))
    f.text(1140, 399, "Empty initial pool", 28, SOFT, a=b(1.1)*(1-b(2.6)))
    f.text(1140, 357, "≈95%", 69, MINT, bold=True, a=b(3.21))
    f.text(1140, 437, "of CCSD correlation", 31, INK, a=b(3.21))


def scale(f, b):
    f.label(87, 256, "Basis", SOFT)
    f.label(395, 256, "Active spaces per cycle", SOFT)
    f.label(1497, 256, "CCSD correlation", MINT, "right")
    for j, (basis, n, pct) in enumerate([("cc-pVDZ", 292, 96.8), ("aug-cc-pVDZ", 1089, 97.1),
                                          ("cc-pVTZ", 2387, 97.1), ("aug-cc-pVTZ", 6412, 97.2),
                                          ("cc-pVQZ", 10319, 97.2)]):
        y = 334+j*79
        a = b(.1+j*.24, .86+j*.24)
        f.text(87, y, basis, 32, INK)
        f.bar(395, y, 695, 24, a*n/10319, SKY)
        f.text(1236, y, f"{n:,}", 35, SKY, "right", True, a)
        f.text(1497, y, f"{pct:.1f}%", 35, MINT, "right", True, b(2.86+.08*j))
    f.text(87, 718, "Water   /   12 simulated qubits per solve   /   Mean of cycle 5", 29, SOFT, a=b(1.9))


def propane(f, b):
    chain(f, 316, 469, 165, b.seconds)
    f.label(387, 705, "Propane   /   cc-pVDZ", SOFT, "center")
    for i, (n, label, col) in enumerate([("56,860", "active spaces per cycle", SKY),
                                        ("1.17 million", "unique parameters", GOLD),
                                        ("95%", "of CCSD correlation by cycle 3", MINT)]):
        u = b(i, i+.65)
        f.text(835, 291+155*i+32*(1-u), n, 65, col, bold=True, a=u)
        f.text(835, 352+155*i, label, 31, SOFT, a=u)
    f.text(835, 717, "164 parent qubits   →   12 per solve", 33, INK, bold=True, a=b(3))


def stretch(f, b):
    # Plot digitized upper-panel curves. Both means coincide near equilibrium.
    x = 205+(np.array(DATA["distance"])-.9)*487.5
    u = b(.37, 2.77)
    f.label(205, 232, "Energy in hartree   /   HF", SOFT)
    for i in range(5):
        y = 298+75*i
        f.text(178, y, f"−{100.1+i*.05:.2f}", 23, SOFT, "right")
        f.line(205, y, 985, y, LINE, 1)
    for i in range(5):
        f.text(205+i*195, 684, f"{.9+.4*i:.1f}", 25, SOFT, "center")
    f.text(596, 724, "Bond length (Å)", 26, SOFT, "center")
    for j, (k, label, col) in enumerate([("ccsd", "CCSD", SKY), ("mean", "Simple mean", ROSE),
                                        ("weighted", "Weighted mean", MINT)]):
        v = b(3, 4.47) if j == 2 else u
        f.trace(x, 298-(np.array(DATA[k])+100.1)*1500, v, col, 4)
        f.text(1104, 355+j*58, label, 34, col, bold=True, a=b(3) if j == 2 else 1)
    f.sphere(1125, 259, 24, INK)
    f.line(1148, 259, 1198+184*u, 259, SOFT, 4)
    f.sphere(1225+184*u, 259, 43, MINT)
    a = b(1.04)*(1-b(2.93))
    f.text(1104, 510, "Stretched HF   /   2.50 Å", 26, SOFT, a=a)
    f.text(1104, 572, "Both HOMO and LUMO", 29, MINT, bold=True, a=a)
    f.text(1104, 611, "Higher group, fewer spaces", 26, INK, a=a)
    f.text(1104, 667, "One or both omitted", 29, ROSE, bold=True, a=a)
    f.text(1104, 706, "Lower group, more spaces", 26, INK, a=a)
    f.math(1304, 596, r'p_i prop exp(-15 (norm(T_"ext"(i)))/(norm(T)))',
           34, INK, b(3.34), 455)
    f.text(1302, 704, "Five cycles per geometry", 27, SOFT, "center", a=b(3.67))


SHOTS = {
    "water": ("How can twelve qubits cover water?", "pp. 4–5   /   Table 1", water),
    "cover": ("Choose spaces that add coverage", "p. 3   /   Fig. 1   /   Illustrative run", cover_pairs),
    "pool": ("Overlapping spaces share what they learn", "pp. 2, 4–5   /   Eqs. 5–8", pool),
    "profile": ("The first cycle fills the pool", "pp. 5–6   /   Trace of Fig. 3", profile),
    "scale": ("More orbitals mean more solves", "p. 5   /   Table 1", scale),
    "propane": ("What does a narrow circuit cost?", "p. 7   /   Fig. 4", propane),
    "stretch": ("When an average misses the physics", "pp. 7–9   /   Trace of Fig. 5, Eqs. 9–12", stretch),
}
