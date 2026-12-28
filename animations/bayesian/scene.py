"""Readout mitigation on ibmqx2, with a separate ibm_perth tutorial interlude."""
import json
from pathlib import Path

from house_style import GOLD, INK, LINE, MINT, ROSE, SKY, SOFT, TAU, ease, lerp, np, sin

NAME = "Bayesian inference  /  Readout errors"
TITLE = "Which bit", "was it?"
TUTORIAL = json.loads(Path(__file__).with_name("data.json").read_text())
PAIRS = np.array(TUTORIAL["dots"])
DENSITY = TUTORIAL["density"]
RAW, QISKIT, CONSISTENT, JOINT = .6727, .7097, .9128, .8434


def stream(f, x, xx, y, yy, col, a, t, width):
    u = np.linspace(0, 1, 70)
    f.path(list(zip(x+(xx-x)*u, y+(yy-y)*u*u*(3-2*u))), col, width, .25*a)
    for j in range(7):
        z = (j/7+t*.21)%1
        f.point(lerp(x, xx, z), lerp(y, yy, ease(z)), col, 7, a*min(1, 25*z, 25*(1-z)))


def cover(f):
    for x in (949, 1472):
        for i, col in enumerate((MINT, ROSE)):
            y = 240+i*365
            f.glow(x, y, 130, col, .3)
            f.text(x, y, str(i), 123, col, "center", True)
    for i, col in enumerate((MINT, ROSE)):
        for j in range(2):
            stream(f, 1007, 1412, 240+i*365, 240+j*365, col, 1, i*.42+j, 18 if i == j else 5)


def search(f, b):
    u = b(.81, 1.8)
    f.text(114, 277, "Grover search", 48, INK, bold=True)
    f.text(114, 348, "Ideal output", 31, SOFT, a=1-ease(2*u))
    f.text(114, 348, "ibmqx2   /   hour 0", 31, SOFT, a=ease(2*u-1))
    f.text(109, 480, f"{100*lerp(1, RAW, u):.2f}%", 101, MINT, bold=True)
    f.text(114, 587, "Probability of reading 11", 34, MINT)
    # Area encodes probability. A cell is one percentage point, not one shot.
    for i in range(100):
        x, y = 888+i%10*44, 256+i//10*44
        p = 100*lerp(1, RAW, u)
        f.rect(x, y, 33, 33, ROSE)
        f.rect(x, y, max(0, min(1, p-i))*33, 33, MINT)
    f.text(1108, 725, "11", 30, MINT, "right", True)
    f.text(1146, 725, "Other outcomes", 27, ROSE)
    f.text(114, 682, "How much is readout error?", 29, ROSE, a=b(2.54))


def bias(f, b):
    # Two hypothetical rates. Pair differences determine the shift, not the sum.
    m0, m1 = .06*b(0, .5), .18*b(.49, 1.29)
    m0 += .08*b(3, 3.68)
    m1 += .08*b(3, 3.68)
    for i, color in enumerate((MINT, ROSE)):
        y = 338+i*233
        stream(f, 202, 790, y, y, color, 1, b.seconds, 16)
        stream(f, 202, 790, y, 909-y, color, b(i*.49), b.seconds+i*.48, 7)
        for x in (144, 841):
            f.text(x, y, str(i), 64, color, "center", True)
    f.label(144, 236, "State", SOFT, "center")
    f.label(841, 236, "Readout", SOFT, "center")
    f.text(475, 282, f"m₀    0 → 1     {m0:.0%}", 32, MINT, "center", True)
    f.text(475, 637, f"m₁    1 → 0     {m1:.0%}", 32, ROSE, "center", True)
    f.text(1206, 265, "Equal input probabilities", 31, SOFT, "center")
    f.math(1206, 365, 'P("read" 0) = (1-m_0 + m_1)/2', 37, INK, b(1.55))
    f.text(1206, 476, f"{50*(1-m0+m1):.0f}%", 82, GOLD, "center", True, b(1.85))
    f.text(1206, 565, "reported as zero", 32, GOLD, "center", a=b(1.85))
    f.text(800, 709, "Both rates rise together. The difference stays fixed.", 32, INK, "center", a=b(2.94))


def infer(f, b):
    f.label(101, 237, "ibm_perth   /   Tutorial qubit 1", ROSE)
    f.label(927, 237, "Density of predicted and observed P(0)", SOFT)
    for i in range(5):
        x, y = 174+i*122, 627-i*84
        f.line(174, y, 662, y, LINE, 1)
        f.line(x, 291, x, 627, LINE, 1)
        f.text(x, 658, f"{i*10}%", 23, SOFT, "center")
        f.text(148, y, f"{i*10}%", 23, SOFT, "right")
    f.text(419, 704, "0 → 1 error", 27, MINT, "center")
    f.text(393, 274, "1 → 0 error", 26, ROSE, "center")
    reveal = b(.38, 1.54)
    keep = b(2.89, 4)
    for j, (m0, m1, accepted) in enumerate(PAIRS):
        a = ease(2*reveal-j/len(PAIRS))
        f.circle(174+1220*m0, 627-840*m1, 4.2, MINT if accepted and keep > .05 else SKY,
                 .7*a*(1-keep if not accepted else 1))
    grid = np.array(TUTORIAL["grid"])
    x = 894+(grid-.3)*1470
    for i in range(5):
        f.text(894+147*i, 661, f"{.3+i*.1:.1f}", 25, SOFT, "center")
    f.line(894, 627, 1482, 627)
    f.text(1188, 711, "Probability of zero", 27, SOFT, "center")
    for i, (key, name, col, at) in enumerate([
            ("prior", "Prior", SKY, 1.12), ("data", "Data", GOLD, 1.99), ("kept", "Kept", MINT, 3.69)]):
        f.trace(x, 627-11.65*np.array(DENSITY[key]), b(at, at+.83), col, 4, .95, False)
        f.text(980+i*207, 282, name, 28, col, "center", True, b(at))
    for j, (m0, m1, _) in enumerate(PAIRS[:9]):
        v = b(1.13+.07*j, 1.77+.07*j)
        xx = 894+1470*(.5*(1-m0+m1)-.3)
        f.point(lerp(174+1220*m0, xx, v), lerp(627-840*m1, 627, v)-140*sin(v*TAU/2),
                INK, 5, sin(v*TAU/2))


def matrix(f, x, y, values, size, col, u):
    n = len(values)
    for i, row in enumerate(values):
        for j, p in enumerate(row):
            a = ease(u*2-(i*n+j)/(n*n))
            xx, yy = x+(j-(n-1)/2)*size, y+(i-(n-1)/2)*size*.77
            f.rect(xx-size*.48, yy-size*.364, size*.96, size*.728, col, (.08+.31*p)*a)
            f.text(xx, yy, f"{p:.4f}", 26, INK, "center", True, a)


def filter_rates(f, b):
    f.label(94, 243, "ibmqx2   /   128 batches × 1,024 shots", ROSE)
    # Columns are true states 0, 1. Rows are reports 0, 1.
    q1 = np.array([[.9354, .0991], [.0646, .9009]])
    q2 = np.array([[.9537, .1816], [.0463, .8184]])
    for i, (q, col) in enumerate([(q1, MINT), (q2, SKY)]):
        x = 231+397*i
        f.text(x, 352, f"Qubit {i+1}", 31, col, "center", True)
        matrix(f, x, 467, q, 117, col, b(.51+i*.35, 1.44+i*.34))
    f.math(431, 467, '⊗', 45, INK, b(1.8))
    f.arrow(791, 467, 897, 467, SOFT, 3, b(1.98))
    matrix(f, 1227, 456, np.kron(q1, q2), 111, GOLD, b(1.89, 2.89))
    f.label(1225, 242, "Combined readout matrix", GOLD, "center", b(1.99))
    f.text(428, 600, "Columns are true states. Rows are reports.", 26, SOFT, "center", a=b(1.23))
    f.math(800, 704, r'min_(p >= 0, sum p_i = 1) norm(M p - p_"observed")_2', 38, INK, b(2.9))


def result(f, b):
    f.label(96, 242, "Estimated probability of 11   /   Hour 0", SOFT)
    f.line(1339, 275, 1339, 616, SOFT, 2)
    f.text(1339, 240, "Ideal   100%", 28, INK, "center")
    for i, (label, value, col) in enumerate([
            ("Raw", RAW, SOFT), ("Qiskit", QISKIT, SKY), ("Consistent Bayesian", CONSISTENT, MINT)]):
        y = 330+i*117
        f.text(90, y, label, 33, col, bold=True)
        a = b(i-.17, i+.68)
        f.bar(489, y, 850, 37, value*a, col)
        f.text(1523, y, f"{value:.2%}", 37, col, "right", True, a)
    f.text(800, 696, "The raw Grover data stay the same.", 35, INK, "center", a=b(2.93))


def gates(f, b):
    f.label(92, 245, "Repeated X gates   /   Model illustration", SOFT)
    n = round(200*b(.4, 2.35))
    for j in range(200):
        x, y = 110+34*(j%20), 321+26*(j//20)
        f.circle(x, y, 7, (MINT if j%2 else SKY) if j < n else LINE)
    f.text(424, 618, f"{n} of 200 flips", 40, INK, "center", True)
    f.text(424, 691, f"Ideal bit after {n} gates    {n%2}", 30, SOFT, "center")
    f.text(1190, 274, "Gate error only   /   0.5% per flip", 29, SKY, "center", a=1-b(2.71, 2.98))
    # Independent X errors. The parity of the number of errors determines correctness.
    x = np.arange(201)
    a = 1-b(2.71, 2.98)
    f.trace(911+2.75*x, 667-638*.5*(1-.99**x), n/200, SKY, 5, a)
    f.text(1190, 381, f"{.5*(1-.99**n):.1%} wrong parity", 40, SKY, "center", True, a)
    f.label(1182, 293, "Same Grover search   /   P(11)", ROSE, "center", b(3))
    for i, (name, prob, col) in enumerate([("Hadamard calibration", CONSISTENT, MINT),
                                           ("200-X calibration", JOINT, GOLD)]):
        y = 388+158*i
        u = b(3.04+i*.38, 3.62+i*.38)
        f.text(895, y, name, 30, INK, a=u)
        f.bar(895, y+65, 424, 26, u*prob, col, u)
        f.text(1499, y+65, f"{prob:.2%}", 35, col, "right", True, u)


SHOTS = {
    "search": ("Why did the search miss its target?", "ibmqx2   /   Table 3", search),
    "bias": ("Two mistakes can hide each other", "Eqs. 1–2   /   Illustrative rates", bias),
    "infer": ("Which error rates explain the data?", "Eq. 12, Algorithm 1   /   Tutorial data", infer),
    "filter": ("Turn error rates into a filter", "ibmqx2   /   Eqs. 2–3, Fig. 4, Table 1", filter_rates),
    "result": ("Correct the estimate after the experiment", "ibmqx2   /   Table 3   /   Posterior mean", result),
    "gates": ("A different test reveals different errors", "ibmqx2   /   Fig. 14, Tables 3 and 7", gates),
}
