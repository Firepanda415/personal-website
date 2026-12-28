"""Two-rotation example, adaptive screening and the H6 simulation data."""
import json
from pathlib import Path

from house_style import GOLD, INK, PAPER, LILAC, LINE, MINT, SKY, SOFT, TAU, cos, ease, np, sin

NAME = "ADAPT-GCiM  /  Quantum chemistry"
TITLE = "Keep the", "angles fixed"
DATA = json.loads(Path(__file__).with_name("data.json").read_text())
LABELS = ["Reference", "Rotation A", "Rotation B", "A then B"]
COLORS = [SKY, MINT, GOLD, LILAC]


def cover(f):
    x, y = 1180, 470
    for j in range(15):
        a = -2.72+j*.172
        f.path([(x, y), (x+335*cos(a), y+335*sin(a)), (x+250*cos(a+.64), y+250*sin(a+.64))],
               LILAC, a=.12, fill=True)
        f.arrow(x, y, x+335*cos(a), y+335*sin(a), LILAC, 4, .32+.045*j, 23)
    for i in range(6):
        xx, yy = 928+101*i, 688-26*i
        f.glow(xx, yy, 99, MINT, .23)
        f.sphere(xx, yy, 37, MINT)


def stretch(f, b):
    sep = 48+171*b(0, 1)
    for i in range(6):
        x = 800+(i-2.5)*sep
        f.glow(x, 314, 109, LILAC, .4)
        f.sphere(x, 314, 31, LILAC)
    f.text(800, 424, "H₆    /    5 Å spacing", 30, SOFT, "center", a=b(.54))
    for i in range(6):
        x, y = 252+i*219, 587
        a = b(.94+i*.145, 1.26+i*.145)
        t = -TAU*.21+sin(b.seconds*(1+.18*i)+i)*1.67
        if i:
            f.line(x-153, y, x-66, y, LINE, 2, a)
        f.circle(x, y, 66, SKY, .75*a, 2)
        f.line(x, y, x+65*cos(t), y+65*sin(t), SKY, 4, a)
        f.point(x+65*cos(t), y+65*sin(t), SKY, 8, a)
    f.text(800, 711, "ADAPT-VQE revisits the circuit angles", 32, SKY, "center", a=b(1.55))


def span(f, b):
    # Columns are products of independent rotations on two disjoint orbital pairs.
    f.label(90, 238, "Two electrons   /   Four spin orbitals", SOFT)
    f.math(419, 322, r'A = G_(1,3), quad B = G_(2,4)', 42)
    f.text(419, 427, "One circuit", 38, SKY, "center", True, b(.82))
    f.math(419, 509, r'B(theta_2) A(theta_1) |phi_0 chevron.r', 44, INK, b(.93))
    f.text(419, 625, "2 adjustable angles", 35, SOFT, "center", a=b(1.3))
    f.label(1155, 238, "Four generating states", LILAC, "center", b(1.72))
    for i, (name, col) in enumerate(zip(LABELS, COLORS)):
        y = 315+i*92
        a = b(1.81+.22*i, 2.18+.22*i)
        f.text(848, y, name, 31, col, bold=True, a=a)
        f.line(1054, y, 1380, y, SOFT, 3, a)
        for j in range(2):
            x = 1135+j*157
            if i & (1 << j):
                f.rect(x-31, y-31, 62, 62, COLORS[j+1], a)
                f.text(x, y, "AB"[j], 33, PAPER, "center", True, a)
        f.circle(1380, y, 7, col, a)
        f.math(1468, y, f"f_{i}", 38, col, b(2.97+.11*i))
    f.math(1160, 703, r'|psi chevron.r prop sum_j f_j |psi_j chevron.r', 39, LILAC, b(3.33))


def solve(f, b):
    f.label(800, 222, "Pairs of generating states   /   matrix structure", SOFT, "center")
    for k, (x, title, col, expr) in enumerate([
            (267, "Hamiltonian", MINT, r'H_(i j) = chevron.l psi_i | H | psi_j chevron.r'),
            (953, "Overlap", GOLD, r'S_(i j) = chevron.l psi_i | psi_j chevron.r')]):
        f.text(x+137, 283, title, 36, col, "center", True)
        for i in range(4):
            f.circle(x+i*72+31, 334, 8, COLORS[i])
            f.circle(x-27, 396+i*63, 8, COLORS[i])
            for j in range(4):
                xx, yy = x+j*72, 369+i*63
                u = b(.68+k+(4*i+j)*.051, .86+k+(4*i+j)*.051)
                f.rect(xx, yy, 62, 53, LINE, .34)
                f.rect(xx, yy, 62, 53, col, .34*u)
                f.text(xx+31, yy+26, ("H" if k == 0 else "S")+"₀₁₂₃"[i]+"₀₁₂₃"[j],
                       26, INK, "center", a=u)
        f.math(x+145, 654, expr, 34)
    f.math(800, 710, "H f = E S f", 47, LILAC, b(2.87))


def select(f, b):
    f.label(345, 247, "All products", SOFT, "center")
    f.math(345, 329, "2^K", 58, SKY)
    for i in range(8):
        for j in range(8):
            a = b(.011*(8*i+j), .2+.011*(8*i+j))
            f.circle(212+38*j, 412+33*i, 9, SKY, a*(1-.72*b(.9)))
    f.text(345, 700, "6 rotations   →   64 choices", 30, SKY, "center")
    f.label(1101, 247, "Rank candidates by gradient magnitude", SOFT, "center", b(.87))
    for j, value in enumerate([.34, .61, .26, .41, .98, .71, .45, .25]):
        x = 829+j*78
        a = b(.91+j*.055, 1.4+j*.055)
        f.rect(x, 454, 47, -149*value*a, GOLD if j == 4 else LINE)
    f.text(1355, 316, "Pick", 28, GOLD, a=b(1.7))
    f.arrow(1334, 316, 1205, 316, GOLD, 3, b(1.7))
    for i, s in enumerate(["Reference", "Product so far"]):
        y = 538+i*77
        a = b(1.89+i*.4)
        f.text(1005, y, s, 29, SOFT, "right", a=a)
        f.arrow(1033, y, 1164, y, GOLD, 3, a)
        f.text(1201, y, "Fixed rotation", 29, GOLD, a=a)
    f.text(1114, 702, "At most 2 new states per step", 33, LILAC, "center", True, b(2.8))


def race(f, b):
    f.label(184, 231, "Absolute energy error   /   hartree", SOFT)
    f.label(1505, 231, "H₆   /   5 Å   /   STO-3G", INK, "right")
    for i in range(5):
        y = 289+87*i
        f.line(184, y, 1108, y, LINE, 1.6)
        if i <= 1:
            f.text(151, y, ("1", "0.01")[i], 25, SOFT, "right")
        else:
            f.math(124, y, f"10^(-{2*i})", 27, SOFT)
    for i in [1, 20, 40, 60, 84]:
        f.text(184+11*i, 678, str(i), 25, SOFT, "center")
    f.text(659, 718, "Adaptive step", 27, SOFT, "center")
    # Compare the two Table 3 stopping points, not the ends of the archives.
    stop = 1+29*b(.38, 1.9)+7*b(1.91, 2.6)+47*b(2.96, 3.79)
    for j, (key, name, col, n, error) in enumerate([
            ("adapt_gcim", "ADAPT-GCiM", LILAC, 37, "9.57 times 10^(-8)"),
            ("adapt_vqe", "ADAPT-VQE", SKY, 84, "1.15 times 10^(-6)")]):
        a = np.array(DATA[key][:n])
        f.trace(184+11*np.arange(1, n+1), 289-43.5*np.log10(a), (stop-1)/(n-1), col, 5)
        y = 328+196*j
        f.text(1172, y, name, 38, col, bold=True)
        f.text(1172, y+58, f"{int(min(stop, n))} steps", 33, INK)
        f.math(1280, y+119, error, 34, col, ease((stop-n+1)))


def limits(f, b):
    for i, (case, steps, rounds) in enumerate([("Lithium hydride", (56, 27), (0, 439)),
                                               ("H₆ at 5 Å", (37, 84), (0, 11313))]):
        y = 255+i*247
        f.text(90, y, case, 36, INK, bold=True)
        f.label(472, y, "Adaptive steps", SOFT)
        f.label(1491, y, "Optimization rounds", SOFT, "right", b(1.82))
        for j, (name, col) in enumerate([("ADAPT-GCiM", LILAC), ("ADAPT-VQE", SKY)]):
            yy = y+74+74*j
            f.text(90, yy, name, 31, col)
            f.bar(472, yy, 572, 26, steps[j]/84*b(.26+i*1.1, 1.43+i*.59), col)
            f.text(1134, yy, str(steps[j]), 37, col, "right", True, b(.89+i*.69))
            u = b(1.87+i*.3, 2.35+i*.59)
            f.text(1491, yy, f"{round(u*rounds[j]):,}", 40, col, "right", True, u)
    f.text(800, 724, "Simulation counts   /   Each growing basis requires more matrix elements.",
           28, SOFT, "center", a=b(2.94))


SHOTS = {
    "stretch": ("Why keep optimizing the same angles?", "pp. 4–5   /   Figs. 3–4", stretch),
    "span": ("Use the same rotations four ways", "pp. 2–3   /   Fig. 1, Eqs. 1–2", span),
    "solve": ("The weights come from two matrices", "p. 4   /   Fig. 3", solve),
    "select": ("Which states should enter the basis?", "pp. 3–4   /   Figs. 2–3   /   Schematic", select),
    "race": ("A sudden drop for stretched hydrogen", "pp. 5–6   /   Fig. 4, Table 3", race),
    "limits": ("Count both loops", "p. 6   /   Table 3", limits),
}
