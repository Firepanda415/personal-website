"""From a Dirichlet heat profile to the implemented oscillator projection."""
from house_style import (
    GOLD, INK, LILAC, LINE, MINT, SKY, SOFT, TAU, clamp, cos, np, sin,
)
from lchs.kernel import C, phi_r, psi_N, squeezed_fock

NAME = "Hybrid LCHS  /  Oscillator + qubits"
TITLE = "Decay from", "rotations"
X = np.linspace(0, 1, 241)
K = np.arange(1, 40, 2)[:, None]
MODES = np.sin(K*np.pi*X)*np.sin(K*np.pi/2)
POS = np.linspace(-9, 9, 361)
PSI = psi_N(POS)
PHI = phi_r(POS)
BASIS = np.cumsum(C[:, None]*squeezed_fock(32, POS), axis=0)


def cover(f):
    x, y = 1180, 440
    for j in range(65):
        a = TAU*j/65
        r = 230+53*cos(a*3)
        f.path([(x+u*r*cos(a+1.44*u), y+u*r*sin(a+1.44*u))
                for u in np.linspace(0, 1, 60)], SKY if j%2 else MINT, 3, .65)
        f.point(x+r*cos(a+1.44), y+r*sin(a+1.44), SKY if j%2 else MINT, 6)
    f.glow(x, y, 115, GOLD, .55)
    f.arrow(x, y, x+187, y, GOLD, 12, head=36)


def heat(t):
    return (np.exp(-K*K*t)*MODES).sum(axis=0)/3.62


def decay(f, b):
    t = .015+1.45*b(.37, 3.6)
    v = heat(t)
    x, y = 112+850*X, 572-315*v
    for j in range(1, 19):
        prev = heat(max(.015, t-.007*j))
        f.path(list(zip(x+2*j, 572-315*prev-3*j)), SKY, 1.8, .28-.012*j)
    f.path([(112, 572), *zip(x, y), (962, 572)], SKY, a=.11, fill=True)
    f.trace(x, y, 1, SKY, dot=False)
    for xx, u in zip(x, v):
        f.rect(xx-2, 600, 4.1, 36, SKY, .22)
        f.rect(xx-2, 600, 4.1, 36, GOLD, u)
    f.glow(537, 618, 134, GOLD, .58*v[120])
    f.text(112, 682, "Cold end", 27, SOFT)
    f.text(962, 682, "Cold end", 27, SOFT, "right")
    f.text(538, 682, "Position along the rod", 29, INK, "center")
    x, y, r = 1270, 422, 155
    a = b(1.72)
    f.circle(x, y, r, LINE, a, 3)
    angle = -b.linear(1.72, 4)*TAU*.82
    f.arrow(x, y, x+r*cos(angle), y+r*sin(angle), MINT, 6, a, 24)
    f.arrow(x, y, x+r*np.linalg.norm(v)/np.linalg.norm(heat(.015)), y, SKY, 6, a, 11)
    f.text(x, 632, "Unitary evolution", 32, MINT, "center", True, a)
    f.text(x, 682, "Heat profile norm", 30, SKY, "center", a=a)


def phase(f, b):
    u = 3*b(.78, 3.95)
    x, y, r = 385, 472, 215
    f.circle(x, y, r, LINE, 1, 2)
    f.line(x-r-36, y, x+r+36, y, LINE)
    f.line(x, y-r-32, x, y+r+32, LINE)
    # Equal-probability midpoints of a standard Cauchy distribution.
    angles = u*np.tan(np.pi*((np.arange(96)+.5)/96-.5))
    for theta in angles:
        px, py = x+r*cos(theta), y-r*sin(theta)
        col = MINT if theta >= 0 else SKY
        f.line(x, y, px, py, col, 1.8, .33)
        f.circle(px, py, 4.5, col, .8)
    avg = np.cos(angles).mean()
    f.line(x, y, x+r*avg, y, GOLD, 8)
    f.point(x+r*avg, y, GOLD, 11)
    f.label(385, 724, "96 sample phases", SOFT, "center")
    f.math(1110, 281, r"integral_RR e^(-i k t) (d k)/(pi (1+k^2)) = e^(-t), quad t >= 0", 42, INK, b(2.42))
    xs = np.linspace(0, 3, 301)
    f.line(830, 641, 1450, 641)
    f.line(830, 381, 830, 641)
    for i in range(4):
        f.text(830+200*i, 674, str(i), 24, SOFT, "center")
    f.text(800, 391, "1", 24, SOFT, "right")
    f.trace(830+200*xs, 641-250*np.exp(-xs), u/3, SKY, 5)
    f.point(830+200*u, 641-250*avg, GOLD, 8)
    f.text(1144, 720, "Time", 26, SOFT, "center")
    f.text(1440, 386, "Sample mean", 29, GOLD, "right", a=b(1.25))
    f.text(1440, 430, "Continuous limit", 29, SKY, "right", a=b(2.45))


def mode(f, b):
    f.math(800, 261, r"A = L+i H, quad L ⪰ 0, quad H = H^dagger, quad U_k(t) = e^(-i t(k L + H))", 45)
    u = b(1.75, 2.76)
    for i in range(25):
        x = 152+54*i
        k = (i-12)*.75
        theta = -k*b.seconds*.28
        f.circle(x, 407, 20, LINE, .8, 1.6)
        f.line(x, 407, x+20*cos(theta), 407+20*sin(theta), MINT, 3)
        f.circle(x+20*cos(theta), 407+20*sin(theta), 3, MINT)
        f.line(x, 448, x, 584, SKY, 1.5, .30*b(.8)*(1-.7*u))
        f.rect(x-12, 566, 24, 24, SKY, b(.9)*(1-u))
    f.text(800, 502, "A register selects a discrete branch", 34, SKY, "center",
           True, b(.9)*(1-b(1.66, 1.92)))
    f.line(138, 585, 1462, 585, SOFT, 2, u)
    f.trace(152+(POS+9)*72, 585-PHI*322, u, GOLD, 4, dot=False)
    f.trace(152+(POS+9)*72, 585-PSI.real*228, u, SKY, 4, dot=False)
    f.trace(152+(POS+9)*72, 585-PSI.imag*228, b(2.75, 3.5), MINT, 3, dot=False)
    f.text(142, 453, "Prepared  /  real", 26, SKY, a=u)
    f.text(142, 486, "Prepared  /  imaginary", 26, MINT, a=u)
    f.text(1452, 462, "Projection", 26, GOLD, "right", a=u)
    f.text(800, 647, "Oscillator position   x = k", 30, SOFT, "center", a=u)
    f.math(800, 702, r"g_N(x) = alpha_(N,r) phi_r^*(x) psi_N(x)", 42, INK, b(3))


def prepare(f, b):
    n = 1+31*b(.2, 2.14)
    j = min(30, int(n)-1)
    psi = BASIS[j]+(n-j-1)*(BASIS[j+1]-BASIS[j])
    f.label(94, 248, "Coefficient magnitudes", SOFT)
    f.line(94, 568, 820, 568)
    for i, c in enumerate(C):
        h = abs(c)*288
        x = 99+22.3*i
        f.rect(x, 568-h, 14, h, SKY if i%2 == 0 else MINT, .13+.87*clamp(n-i))
        if i in (0, 7, 15, 23, 31):
            f.text(x+7, 598, str(i), 24, SOFT, "center")
    f.text(445, 649, f"{round(n)} squeezed Fock terms", 34, INK, "center", True)
    f.label(1190, 248, "Prepared wavefunction", SKY, "center")
    f.line(910, 435, 1480, 435)
    f.trace(910+(POS+9)*31.6, 435-220*psi.real, 1, SKY, 4, dot=False)
    f.trace(910+(POS+9)*31.6, 435-220*psi.imag, 1, MINT, 4, dot=False)
    f.text(1190, 559, "31 pulses + 31 rotations", 30, GOLD, "center", True, b(2)*(1-b(2.78, 2.99)))
    f.text(1190, 615, "Law–Eberly synthesis", 28, SOFT, "center", a=b(2.24)*(1-b(2.78, 2.99)))
    f.text(1190, 568, "Evolve   →   Unsqueeze", 30, SOFT, "center", a=b(3))
    f.math(1190, 650, r'"Keep" quad |0 chevron.r_"osc"', 38, GOLD, b(3.44))


# Table 8. Map errors (digital, hybrid), then input-specific success percentages.
CASES = [
    ("Heat 4 · D", 12.82, .70, 25.48, 10.47), ("Heat 4 · N", 16.48, .56, 24.70, 16.48),
    ("Heat 4 · P", 4.38, .47, 24.33, 15.36), ("Heat 8", 8.14, 1.04, 23.09, 10.86),
    ("Heat 16", 7.92, 1.46, 23.05, 10.63), ("Heat 32", 7.98, 1.46, 23.16, 10.63),
    ("AD 8", 8.10, 1.15, 26.09, 12.10), ("AD 16", 7.94, 1.48, 26.10, 11.86),
    ("AD 32", 7.99, 1.47, 26.21, 11.86), ("Heat 4 × 4", 9.87, 7.40, 2.00, .94),
]


def trade(f, b):
    f.text(93, 246, "Dirichlet heat   /   4 points   /   simulation", 34, SOFT)
    f.label(90, 327, "Ancilla", SOFT)
    f.label(620, 327, "Fixed-scale map error", SOFT)
    f.label(1195, 327, "Success per attempt", SOFT, a=b(2.8))
    for i, (name, col) in enumerate([("9 qubits", LILAC), ("1 oscillator", SKY)]):
        y = 423+i*165
        a = b(i+.7, i+1.52)
        err, prob = CASES[0][1+i], CASES[0][3+i]
        f.text(90, y, name, 48, col, bold=True)
        f.text(90, y+57, ["320 terms   /   ε = 0.1", "32 coefficients"][i], 29, SOFT)
        f.bar(620, y, 321, 27, a*err/14, col)
        f.text(1100, y, f"{err:.2f}%", 37, INK, "right", True, a)
        f.text(1195, y, f"{prob:.2f}%", 44, col, bold=True, a=b(2.9))
        f.text(1195, y+57, f"{100/prob:.2f} tries on average", 28, SOFT, a=b(3.25))
    f.text(90, 709, "Same time and benchmark input   /   Lower map error is better", 26, SOFT)


def scope(f, b):
    f.label(355, 223, "Map error     0 – 18%", SOFT)
    f.label(940, 223, "Success     0 – 30%", SOFT)
    for i, (name, d, h, p, q) in enumerate(CASES):
        y = 274+41*i
        a = b(i*.087, .42+i*.087)
        f.text(92, y, name, 26, INK if i != 9 else GOLD, a=a)
        for x, digital, hybrid, scale in [(355, d, h, 25), (940, p, q, 16)]:
            f.line(x, y, x+450, y, LINE, 1.5, .65)
            f.line(x+hybrid*scale*a, y, x+digital*scale*a, y, SOFT, 3, .7*a)
            f.circle(x+digital*scale*a, y, 7, LILAC, a)
            f.circle(x+hybrid*scale*a, y, 7, SKY, a)
    f.text(640, 643, "7.40%", 26, GOLD, bold=True, a=b(2.45))
    f.text(92, 701, "Digital", 27, LILAC, bold=True)
    f.text(224, 701, "Hybrid", 27, SKY, bold=True)
    f.text(1498, 701, "D / N / P   Dirichlet, Neumann, periodic      AD   Advection–diffusion", 24, SOFT, "right")


SHOTS = {
    "decay": ("Heat fades. A rotation preserves length.", "Illustration  /  1D heat equation", decay),
    "phase": ("A sum of rotations can shrink", "Scalar illustration  /  Cauchy weight", phase),
    "mode": ("One oscillator carries the branch label", "pp. 3, 6   /   Eq. 1, Fig. 1", mode),
    "prepare": ("Building a finite oscillator state", "pp. 8, 23, 27   /   Table 2, Fig. 5, Table 4", prepare),
    "trade": ("Better accuracy costs more attempts", "pp. 32–33   /   Tables 7–8", trade),
    "scope": ("Where the tradeoff holds", "p. 33   /   Table 8   /   Prescribed digital sizing", scope),
}
