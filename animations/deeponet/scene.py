"""Quantum DeepONet. The integral and four-amplitude examples are analytic illustrations."""
from house_style import GOLD, INK, PAPER, LINE, MINT, ROSE, SKY, SOFT, TAU, cos, ease, np, sin

NAME = "Quantum DeepONet  /  Neural operators"
TITLE = "Learning", "a whole curve"
X = np.linspace(0, 1, 401)


def functions(u):
    v = np.sin(TAU*X)+u*np.sin(TAU*1.5*X)
    area = (1-np.cos(TAU*X))/TAU+u*(1-np.cos(1.5*TAU*X))/(1.5*TAU)
    return v, area


def cover(f):
    for i in range(32):
        u = i/31
        v, _ = functions(2*u-1)
        x, y = 876+578*X+56*u, 578-332*u-103*v
        f.path(list(zip(x, y)), MINT if i < 16 else SKY, 3, .35+abs(.5-u))
        if not i%4:
            j = 48+i*10
            f.point(x[j], y[j], GOLD, 9)


def area(f, b):
    u = b(0, 1.9)*(1-.38*b(1.96, 2.88))+.38*b(2.9, 3.95)
    v, total = functions(.91*b(1.9, 2.89))
    x = 459+1010*X
    top, bottom = 363-81*v, 670-375*total
    f.math(232, 329, "v(x)", 57, MINT)
    f.math(233, 583, "integral_0^x v(s) d s", 46, SKY)
    for y in (363, 670):
        f.line(459, y, 1469, y, SOFT, 1.6, .65)
        f.text(440, y, "0", 23, SOFT, "right")
        f.text(1498, y, "1", 23, SOFT)
    for i in range(0, int(u*400), 2):
        f.rect(x[i], 363, 4, top[i]-363, MINT if v[i] >= 0 else ROSE, .62)
    j = int(u*400)
    f.path(list(zip(x, top)), MINT, 4)
    f.path(list(zip(x, bottom)), SKY, 2, .22)
    f.trace(x, bottom, u, SKY, 5)
    f.line(x[j], 205, x[j], 679, GOLD, 2.4)
    f.point(x[j], top[j], GOLD, 9)
    f.point(x[j], bottom[j], GOLD, 9)
    f.text(970, 718, "Position along the input", 28, SOFT, "center")


def operator(f, b):
    v, _ = functions(.68)
    f.line(90, 348, 484, 348, LINE)
    f.path(list(zip(90+394*X, 348-74*v)), MINT, 4)
    for i in range(11):
        f.point(90+i*39.4, 348-74*v[i*40], MINT, 6, b(.8+i*.04))
    f.line(90, 568, 484, 568, SOFT, 3)
    x = 90+394*(.18+.65*b(1.5, 3.93))
    f.point(x, 568, GOLD, 10)
    f.text(x, 618, "x", 37, GOLD, "center")
    # Schematic connectivity, not trained weights.
    for j, (y, name, color) in enumerate([(340, "Branch", MINT), (568, "Trunk", GOLD)]):
        u = b(.57+j, 1.74+j)
        f.text(738, y-106, name, 34, color, "center", True)
        for k in range(2):
            for i in range(4):
                for m in range(4):
                    p, q = (605+133*k, y+(i-1.5)*43), (738+133*k, y+(m-1.5)*43)
                    f.line(*p, *q, color, 2, .22)
                    v0 = ease(u*2-k)
                    f.circle(p[0]+133*v0, p[1]+(q[1]-p[1])*v0, 3.5, color, sin(TAU*v0/2))
        for k in range(3):
            for i in range(4):
                f.circle(605+133*k, y+(i-1.5)*43, 10, color, .22+.78*ease(3*u-k))
        f.arrow(491, y, 569, y, color, 3, u)
        f.line(890, y, 1080, 455, color, 3, b(2.73))
    f.math(1285, 367, 'sum_j b_j (v) t_j (x) + b_0', 41, INK, b(2.91), 424)
    f.text(1285, 455, "Prediction at x", 36, SKY, "center", True, b(3.37))
    f.text(800, 713, "One set of sensor values can serve many query locations.", 32, SOFT, "center", a=b(2.68))


# Six nearest-neighbor rotations, following the four-wire pyramid of Figure 1.
GATES = [(0, 0, .75), (1, 1, -.98), (2, 0, -.55), (2, 2, 1.16), (3, 1, -.87), (4, 0, .53)]
INPUT = np.array([.2, -.45, .47, .73])
INPUT /= np.linalg.norm(INPUT)


def amplitudes(progress):
    vec = INPUT.copy()
    for column, i, theta in GATES:
        t = theta*ease(progress-column)
        a, b = vec[i:i+2]
        vec[i:i+2] = cos(t)*a+sin(t)*b, cos(t)*b-sin(t)*a
    return vec


def rotate(f, b):
    z = 5*b.linear(1.36, 3.87)
    f.label(93, 245, "Unary basis", SOFT)
    f.label(663, 245, "Beam splitter gates", MINT, "center")
    f.label(1305, 245, "Signed amplitude", SOFT, "center")
    for i, value in enumerate(amplitudes(z)):
        y = 328+100*i
        f.text(90, y, "0"*i+"1"+"0"*(3-i), 39, INK, bold=True)
        f.line(230, y, 1050, y, SOFT, 2)
        f.line(1100, y, 1500, y, LINE, 1)
        f.rect(1300, y-16, value*200, 32, MINT if value >= 0 else ROSE)
        f.line(1300, y-36, 1300, y+36, SOFT, 2)
    f.line(304+133*z, 283, 304+133*z, 674, GOLD, 2.6)
    for j, (column, i, theta) in enumerate(GATES):
        x, y = 370+133*column, 328+100*i
        a = ease(z-column)
        f.line(x, y, x, y+100, MINT, 7, .25+.75*a)
        for yy in (y, y+100):
            f.circle(x, yy, 14, MINT, .5+.5*a)
            f.point(x, yy, GOLD, 9, sin(a*TAU/2))
        f.text(x+25, y+49, "θ"+"₁₂₃₄₅₆"[j], 28, INK)
    f.text(90, 718, "Illustrative angles   /   The vector keeps unit length", 29, SOFT)
    for i, tick in enumerate(("−1", "0", "+1")):
        f.text(1100+i*200, 718, tick, 29, SOFT, "center")


def readout(f, b):
    values = amplitudes(5)
    f.label(96, 256, "Position", SOFT)
    f.label(353, 256, "Probability without reference", SOFT, a=1-b(.73, 1))
    for j, col in enumerate((MINT, ROSE)):
        f.text(350+j*490, 257, f"Ancilla {j}   /   joint probability", 28, col, bold=True, a=b(1))
    f.label(1465, 256, "Sign", SOFT, "right", b(1.98))
    for i, v in enumerate(values):
        y = 340+82*i
        f.text(142, y, str(i+1), 37, INK, "center")
        f.bar(350, y, 815, 33, v*v, SKY, 1-b(.73, 1))
        for j, col in enumerate((MINT, ROSE)):
            p = (v+(-1)**j*.5)**2/4
            f.bar(350+j*490, y, 387, 33, p/.6*b(1+.16*i, 1.7+.16*i), col, b(1))
        f.text(1440, y, "+" if v > 0 else "−", 54, MINT if v > 0 else ROSE, "center", True, b(2+.14*i))
    f.math(800, 697, r'P(0,e_j) - P(1,e_j) = y_j / sqrt(4)', 41, INK, b(2.17)*(1-b(2.82, 3.05)))
    f.text(800, 697, "Classical step   →   add bias and apply activation", 36, GOLD, "center", True, b(3.12))


def tests(f, b):
    f.label(90, 237, "Relative L₂ test error", SOFT)
    f.text(1495, 237, "Ideal quantum simulation", 29, MINT, "right", True)
    f.text(1495, 281, "Classical DeepONet", 27, GOLD, "right", a=b(1.76))
    for i, (name, q, classical) in enumerate([
            ("Antiderivative   ℓ = 1.0", .49, None), ("Antiderivative   ℓ = 0.5", .84, None),
            ("Advection", 2.25, 1.91), ("Burgers’ equation", 1.38, 1.05)]):
        y = 338+i*105
        f.text(90, y, name, 32, INK)
        for j, (val, col) in enumerate([(q, MINT), (classical, GOLD)]):
            if val is None:
                continue
            a = b(.32+.28*i+.97*j, .95+.28*i+.97*j)
            yy = y-15+j*38
            f.rect(545, yy-11, 346*val*a, 22, col)
            f.text(569+346*val, yy, f"{val:.2f}%", 28, col, bold=True, a=a)


def noise(f, b):
    f.label(97, 246, "Sampling error   /   relative scale", SKY)
    f.math(411, 323, 'N_"shots"^(-1/2)', 45)
    x = np.linspace(1, 4, 180)
    f.line(184, 642, 674, 642, LINE)
    for i, tick in enumerate(["1", "½"]):
        f.text(152, 403+194*i, tick, 30, SOFT, "right")
        f.line(184, 403+194*i, 674, 403+194*i, LINE)
    f.trace(184+160*(x-1), 791-388/np.sqrt(x), b(.17, 1.88), SKY, 5)
    f.text(184, 691, "N shots", 28, SOFT)
    f.text(674, 691, "4N shots", 28, SOFT, "right")
    f.label(906, 246, "Gate noise   /   illustrative shots", GOLD)
    for j, (word, state) in enumerate([("0100", "Keep"), ("0110", "Discard"), ("0000", "Discard"), ("1000", "Keep")]):
        y = 343+82*j
        good = state == "Keep"
        col = MINT if good else ROSE
        for i, bit in enumerate(word):
            v = b(1.94+.17*j)
            f.circle(922+i*66, y, 21, col, (.22 if bit == "0" else .86)*v)
            f.text(922+i*66, y, bit, 28, INK if bit == "0" else PAPER, "center", True, v)
        f.text(1220, y, state, 34, col, bold=True, a=b(2.8+.12*j))
    f.text(906, 684, "A valid pattern can still be wrong.", 31, GOLD, a=b(3.3))


SHOTS = {
    "area": ("One function goes in. Another comes out.", "p. 13   /   §3.2   /   Analytic example", area),
    "operator": ("What is the input, and where do we look?", "pp. 8–9   /   Fig. 3   /   Schematic", operator),
    "rotate": ("A layer built from rotations", "pp. 4–5, 9   /   Fig. 1, §2.4", rotate),
    "readout": ("How do we recover a negative sign?", "pp. 6–7   /   Eq. 1, §2.2", readout),
    "tests": ("How well does it generalize?", "p. 12   /   Table 3", tests),
    "noise": ("More shots fix only part of the error", "pp. 16, 20–22   /   Eq. 6, Fig. 8", noise),
}
