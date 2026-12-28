"""Published PRR data. All percentages below use magnitudes of correlation energies."""
from house_style import GOLD, INK, LINE, MINT, SKY, SOFT, TAU, cos, ease, lerp, sin
from molecules import benzene as ring

NAME = "Downfolding  /  Coupled cluster"
TITLE = "What six", "orbitals keep"
BENZENE = (.031, 1.010, 1.027)
PORPHYRIN = (.033, 3.433, 3.503)


def cover(f):
    f.glow(1193, 450, 370, SKY, .25)
    for i in range(264):
        r, a = 349-12*(i%4), TAU*i/264
        f.circle(1193+r*cos(a), 450+.92*r*sin(a), 4, GOLD, .85-.16*(i%4))
    ring(f, 1193, 450, 153, 0)


def benzene(f, b):
    ring(f, 413, 465, 135, b.seconds)
    f.label(408, 716, "Benzene   /   cc-pVTZ", SKY, "center")
    u, v = b(.72, 1.62), b(1.77, 2.74)
    for i in range(264):
        row, col = divmod(i, 22)
        selected = row == 5 and 8 <= col <= 13
        x, y = 829+31*col, 260+29*row
        a = ease(u*2-i/264)
        if selected:
            x = lerp(x, 902+102*(col-8), v)
            y = lerp(y, 435, v)
            f.glow(x, y, 36, GOLD, v*.53)
            f.circle(x, y, 7+14*v, GOLD, a)
            for s in (-1, 1):
                f.line(x, y+21, x+s*17, y+86, SOFT, 2, v)
                f.circle(x+s*17, y+90, 9, MINT, v)
        else:
            f.circle(x, y, 6.7, SKY, a*(1-.96*ease(1.65*v)))
    f.text(1157, 649, "264 spatial orbitals", 44, SKY, "center", True, u*(1-ease(2*v)))
    v = ease(2*v-1)
    f.text(1157, 310, "6 active orbitals", 46, GOLD, "center", True, v)
    f.text(1157, 610, "12 qubits", 46, MINT, "center", True, v)
    f.text(1157, 666, "Two spin orbitals per spatial orbital", 27, SOFT, "center", a=v)


def bare(f, b):
    # An energy ladder referenced to the frozen-core RHF value.
    ring(f, 338, 449, 111, b.seconds+4)
    f.label(338, 709, "Benzene", SOFT, "center")
    f.label(687, 235, "Energy relative to Hartree–Fock", SOFT)
    y = 318
    f.line(682, y, 1464, y, SOFT, 2)
    f.text(1464, y-32, "0", 27, SOFT, "right")
    for i, (name, d, col) in enumerate([("Full CCSD(T)", 1.027, SKY), ("Bare (6e, 6o)", .031, GOLD)]):
        x = 861+i*416
        a = b(.83+i, 1.71+i)
        yy = y+275*d*a
        f.line(x, y, x, yy, col, 3, a)
        f.line(x-171, yy, x+171, yy, col, 6, a)
        f.point(x, yy, col, 8, a)
        f.text(x, yy+45, name, 31, SOFT, "center", a=a)
        f.text(x, yy+94, f"−{d:.3f} hartree", 35, col, "center", True, a)
    f.text(1277, 543, "3.0%", 64, GOLD, "center", True, b(2.52))
    f.text(1277, 601, "of the reference", 27, SOFT, "center", a=b(2.52))


def transform(f, b):
    # The six gold nodes denote spatial orbitals, not six many-body basis vectors.
    v = b(2.34, 3.38)
    center = 452+625*v
    r = 110+54*v
    active = [(center+r*cos(i*TAU/6), 453+r*sin(i*TAU/6)) for i in range(6)]
    for i in range(72):
        angle = i*TAU/72+.045*b.seconds
        xx, yy = 452+326*cos(angle), 453+204*sin(angle)
        f.circle(xx, yy, 5, SKY, (1-v)*.8)
        if i%3 == 0:
            x, y = active[(i//3)%6]
            u = (b.seconds*.37+i/31)%1
            a = b(.56, 1.36)*(1-v)
            f.line(xx, yy, x, y, SKY, 1.5, a*.37)
            f.point(lerp(xx, x, u), lerp(yy, y, u), SKY, 5, a)
    for i, (x, y) in enumerate(active):
        for j in range(i):
            f.line(x, y, *active[j], GOLD, 3, .21+.55*b(1.25, 2.55))
    for x, y in active:
        f.glow(x, y, 58, GOLD, .33)
        f.sphere(x, y, 21, GOLD)
    before, after = 1-b(2.21, 2.61), b(3.01, 3.4)
    f.text(1160, 339, "External amplitudes", 44, SKY, "center", True, before)
    f.text(1160, 405, "Classical CCSD", 32, SOFT, "center", a=before)
    f.math(1160, 507, 'e^(-sigma_"ext") H e^(sigma_"ext")', 55, INK, b(1.21)*before)
    f.text(388, 342, "Project after transforming", 39, GOLD, "center", True, after)
    f.math(388, 444, 'H_"eff" = P_A e^(-sigma_"ext") H e^(sigma_"ext") P_A', 43, INK, after, 643)
    f.math(388, 535, 'P_A = P + Q_"int"', 39, SOFT, after)
    f.text(800, 709, "DUCC(3) approximation   /   Retain one- and two-body interactions", 29,
           SOFT, "center", a=b(3.06))


def device(f, b):
    f.label(90, 247, "Benzene   /   qubit-ADAPT-VQE", SKY)
    f.text(90, 317, "Pauli measurement groups", 34, INK)
    for j in range(116):
        i, k = divmod(j, 15)
        a = ease(2*b(.55, 1.81)-j/39)
        f.circle(106+k*33, 395+i*31, 10, LINE)
        if j < 39:
            f.circle(106+k*33, 395+i*31, 10, SKY, a)
    f.text(90, 684, "39 of 116 measured", 36, SKY, bold=True, a=b(1.16))
    f.label(753, 247, "Energy above CCSD(T)   /   millihartree", SOFT)
    # Energy differences from Table V. Whiskers show one reported standard error.
    for j in range(4):
        x = 770+203*j
        f.line(x, 306, x, 609, LINE, 1.5)
        f.text(x, 652, str(j*20), 25, SOFT, "center")
    for j, (label, gap, se, col) in enumerate([
            ("H1-1", 45.2, 8.8, SKY), ("H1-1 + zero-noise extrapolation", 17.1, 7.2, GOLD)]):
        y = 395+j*157
        a = b(1.2+j*1.22, 2.05+j*1.22)
        x, d = 770+gap*10.15, se*10.15
        f.text(780, y-61, label, 30, col, a=a)
        f.line(x-d, y, x+d, y, col, 3, a)
        for dx in (-d, d):
            f.line(x+dx, y-11, x+dx, y+11, col, 3, a)
        f.point(x, y, col, 10, a)
        f.text(x+d+23, y, f"{gap}", 38, col, bold=True, a=a)
    f.text(763, 710, "Whiskers show ±1 standard error", 26, SOFT, a=b(2.6))


def porphyrin(f, b):
    f.label(90, 247, "Free-base porphyrin   /   cc-pVDZ", SKY)
    f.text(90, 323, "406 orbitals", 57, INK, bold=True)
    f.label(90, 420, "Noise factor", SOFT)
    f.label(710, 420, "Total RZZ gates", SOFT, "right")
    for j, n in enumerate((1121, 2655, 4189)):
        y = 485+80*j
        a = b(.78+.29*j, 1.3+.29*j)
        f.text(90, y, f"{2*j+1}×", 34, SKY, bold=True, a=a)
        f.bar(185, y, 391, 25, a*n/4189, SKY)
        f.text(710, y, f"{n:,}", 32, INK, "right", a=a)
    f.text(875, 311, "59 groups  ×  3 settings  ×  1,024", 34, SOFT, a=b(1.32))
    f.text(875, 402, f"{round(181248*b(1.95, 2.75)):,} shots", 60, INK, bold=True, a=b(1.95))
    f.label(875, 553, "H1-1 + ZNE   /   Above CCSD(T)", GOLD, a=b(2.97))
    f.text(875, 634, "70.2 ± 0.8 millihartree", 46, GOLD, bold=True, a=b(3.18))
    f.text(875, 703, "Uncertainty is one standard error.", 25, SOFT, a=b(3.26))


def recover(f, b):
    f.label(88, 237, "Correlation energy recovered relative to full CCSD(T)", SOFT)
    for j, (name, basis, data) in enumerate([("Benzene", "cc-pVTZ", BENZENE),
                                            ("Free-base porphyrin", "cc-pVDZ", PORPHYRIN)]):
        y = 369+228*j
        f.text(90, y-18, name, 36, INK, bold=True)
        f.text(90, y+29, basis, 29, SOFT)
        for i, (label, col) in enumerate([("Bare CCSD(T)", SKY), ("H1-1 + ZNE", GOLD)]):
            yy = y-42+i*86
            value = data[i]/data[2]
            a = b(.32+i*.6+j*1.46, .96+i*.67+j*1.46)
            f.text(724, yy, label, 30, col, "right")
            f.bar(767, yy, 573, 34, value*a, col)
            f.text(1516, yy, f"{value*100:.2f}%", 38, col, "right", True, a)
    f.text(800, 717, "Both active spaces contain 6 electrons in 6 orbitals.", 31, INK, "center", a=b(3))


SHOTS = {
    "benzene": ("What gets left out of six orbitals?", "Phys. Rev. Research   /   p. 6, Table II", benzene),
    "bare": ("A small space misses most of the correlation", "p. 6   /   Table III", bare),
    "transform": ("Bring the outside interactions in", "pp. 3, 9   /   Eqs. 1, A4", transform),
    "device": ("How close did the hardware get?", "pp. 6–8   /   Table V, Fig. 4", device),
    "porphyrin": ("What did extrapolation cost?", "pp. 5–8   /   Tables I, II, V", porphyrin),
    "recover": ("The same six orbitals tell a different story", "p. 6   /   Ratios from Table III", recover),
}
