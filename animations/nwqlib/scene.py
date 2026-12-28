"""Illustrate the published NWQLib quickstart. The continuous reference uses SciPy."""
from scipy.linalg import expm

from house_style import (
    GOLD, INK, LINE, MINT, SKY, SOFT, TAU, clamp, cos, ease, np, sin,
)

NAME = "NWQLib  /  1.0.6.post1"
TITLE = "What will a", "circuit cost?"
A = np.array([[.4, .15], [.05, .25]])
TIMES = np.linspace(0, .1, 151)
REF = np.stack([expm(-t*A)[:, 0] for t in TIMES])
# Values printed by docs/quickstart.md (commit and section links in SOURCES.md).
AER = np.array([.96006038, -.00513885])
FINE = np.array([.96084571, -.00488956])
ERROR = np.linalg.norm(AER-REF[-1])
FINE_ERROR = np.linalg.norm(FINE-REF[-1])


def slots(f, x, y, count, columns, n, gap, size, tilt=0):
    for j in range(count):
        row, col = divmod(j, columns)
        xx, yy = x + gap*col-tilt*row, y+gap*row
        fill = clamp(n-j)
        f.rect(xx, yy, size, size, LINE, .6)
        if fill:
            f.rect(xx, yy, size, size, MINT if j%columns < columns-2 else SKY,
                   fill*(.95 - .32*row/(count/columns)))


def cover(f):
    for k in range(3):
        y = 583-172*k
        col = [SKY, MINT, GOLD][k]
        f.glow(1200, y, 325, col, .11)
        for row in range(12):
            for j in range(12):
                x, yy = 1210+(j-row)*27, y+(j+row-11)*11
                f.path([(x-23, yy), (x, yy-9), (x+23, yy), (x, yy+9)],
                       col, a=.28+.7*(1+cos(.59*row-.44*j+k))*.5, fill=True)
        for i in [-1, 1]:
            f.point(1210+297*i, y, col, 9)
            if k < 2:
                f.line(1210+297*i, y, 1210+297*i, y-172, col, 3, .5)


def question(f, b):
    # Magnified component axes make a short integration interval visible.
    f.math(367, 315, 'u(0) = vec(1,0)', 59, MINT)
    f.math(367, 472, 'dot(u) = - mat(0.40,0.15;0.05,0.25) u', 45, a=b(.85, 1.4))
    f.math(367, 632, 'u(0.1) = ?', 55, GOLD, b(1.9))
    x, y = 785+(1-REF[:, 0])*16900, 295-REF[:, 1]*68000
    u = b(1.12, 2.97)
    for i in range(6):
        f.line(780, 295+68*i, 1470, 295+68*i, LINE, 1.5, .55)
        f.line(785+135.2*i, 295, 785+135.2*i, 635, LINE, 1.5, .55)
    f.label(785, 242, "Change from the initial vector", SKY)
    f.text(785, 682, "0", 27, SOFT, "center")
    f.text(1461, 682, "0.04", 27, SOFT, "center")
    f.text(745, 635, "0.005", 26, SOFT, "right")
    f.text(1120, 682, "1 − u₁", 30, SKY, "center")
    f.text(729, 457, "−u₂", 30, SKY, "right")
    f.trace(x, y, u, MINT, 6)
    f.point(x[0], y[0], INK)
    f.text(1410, 354, f"t = {.1*u:.3f}", 42, GOLD, "right", True, b(1))


def address(f, b):
    f.text(90, 282, "problem = LinearDynamics(", 38, SKY)
    for i, line in enumerate(["A = [[0.4, 0.15], [0.05, 0.25]],", "initial_state = [1, 0],", "time = 0.1"]):
        f.text(141, 344+55*i, line, 35, INK, a=b(.15*i, .15*i+.3))
    f.text(90, 504, ")", 38, SKY)
    f.text(90, 612, "lchs_plan = plan(problem, method=LCHS())", 34, MINT, bold=True, a=b(1))
    n = 204*b(1.25, 2.65)
    slots(f, 935, 264, 256, 16, n, 25, 19)
    f.label(1134, 222, "Address register", SOFT, "center", b(1))
    f.text(1134, 705, f"{int(n)} branches   /   256 slots", 35, MINT, "center", True, b(1))
    f.text(1380, 349, "8 address", 27, SKY, a=b(3))
    f.text(1380, 393, "+ 1 system", 27, GOLD, a=b(3.35))


def estimate(f, b):
    f.label(90, 254, "Exact width", MINT)
    f.text(90, 352, "9 qubits", 72, INK, bold=True)
    f.text(94, 711, "Schematic of controlled operations", 26, SOFT)
    u = b.linear(.12, 3.88)
    for j in range(9):
        y = 428+j*30
        f.line(96, y, 696, y, MINT if j < 8 else GOLD, 2.6, .67)
        f.point(96+600*u, y, MINT if j < 8 else GOLD, 4)
    for j in range(12):
        x, y = 128+48*j, 428+30*((j*3+2) % 8)
        a = ease((u-j/13)*12)
        f.line(x, y, x, 668, SKY, 2, a)
        f.circle(x, y, 6, SKY, a)
        f.circle(x, 668, 9, SKY, a, 2)
        f.line(x-9, 668, x+9, 668, SKY, 2, a)
    f.label(865, 254, "Estimated CX gates", SKY, a=b(1))
    f.text(865, 350, f"{round(133516*b(1, 1.85)):,}", 85, SKY, bold=True, a=b(1))
    f.text(865, 431, "Before routing and optimization", 34, SOFT, a=b(2))
    f.line(865, 502, 1505, 502, LINE, 2, b(2.9))
    f.label(865, 559, "Total operations", GOLD, a=b(3))
    f.text(865, 633, "Unavailable", 51, INK, bold=True, a=b(3.22))


def check(f, b):
    rows = [("Aer   /   real parts", AER, MINT, 1), ("SciPy   /   matrix exponential", REF[-1], SKY, 2)]
    f.label(860, 224, "Solution space   /   magnified", SOFT)
    f.text(90, 259, "result = solve(lchs_plan)", 36, MINT)
    for i, (label, arr, col, at) in enumerate(rows):
        y = 358+164*i
        f.label(90, y, label, col, a=b(at))
        f.text(90, y+64, f"( {arr[0]:.8f},  −{abs(arr[1]):.8f} )", 42, INK, a=b(at+.1))
    # Use an isotropic scale on this magnified residual plot.
    origin = np.array([1355, 345])
    target = origin+(AER-REF[-1])*[550000, -550000]
    for i in range(6):
        f.line(860+110*i, 284, 860+110*i, 575, LINE, 1, .6)
    for i in range(3):
        f.line(860, 310+i*110, 1410, 310+i*110, LINE, 1, .6)
    f.point(*target, MINT, 11, b(1))
    f.text(target[0], target[1]+52, "Aer", 31, MINT, "center", a=b(1))
    f.point(*origin, SKY, 11, b(2))
    f.text(origin[0], origin[1]-51, "SciPy", 31, SKY, "center", a=b(2))
    f.line(*origin, *(origin+(target-origin)*b(2.85, 3.45)), GOLD, 4, b(2.85))
    f.text(1140, 658, f"L₂ distance   {ERROR:.7f}", 44, GOLD, "center", True, b(3.21))


def refine(f, b):
    for i, (tol, nodes, d, name, col) in enumerate([
            ("0.01", 204, ERROR, "Aer", SKY), ("0.001", 396, FINE_ERROR, "Classical sum", MINT)]):
        y = 298+i*237
        a = b(.15, .9) if i else 1
        f.label(90, y, "approx_tol", SOFT, a=a)
        f.text(90, y+68, tol, 54, col, bold=True, a=a)
        f.label(400, y, f"{nodes} branches   /   {9+i} qubits if built", col, a=a)
        slots(f, 400, y+40, 256*(i+1), 64, nodes*(b(.9, 1.72) if i else 1), 12, 9)
        f.text(1495, y, name, 33, SOFT, "right", a=b(2) if i else 1)
        f.text(1495, y+69, f"{d:.7f}", 45, col, "right", True, b(2.55) if i else 1)
        f.bar(400, y+162, 764, 10, d/ERROR*(b(2.8, 3.6) if i else 1), col, b(2.8) if i else 1)
    f.label(1495, 221, "L₂ distance", INK, "right")


def record(f, b):
    # One continuous line follows the same run through a save and reopen.
    for i, (name, detail, col, at) in enumerate([
            ("Plan", "Chosen construction", SKY, 0), ("Run", "Jobs and observations", GOLD, .46),
            ("Result", "Solution and evidence", MINT, 2)]):
        x = 291+i*509
        f.text(x, 315, name, 59, col, "center", True, b(at, at+.28))
        f.text(x, 555, detail, 31, INK, "center", a=b(at))
        for j in range(7):
            f.line(x-90, 397+13*j, x+90, 397+13*j, col, 4, .24*b(at))
            f.point(x+64*sin(j+2.1*b.seconds), 397+13*j, col, 5, b(at))
        if i < 2:
            u = b(.18, .7) if i == 0 else b(1.86, 2.42)
            f.arrow(x+105, 436, x+105+294*u, 436, SOFT, 3, u)
    x = np.linspace(0, TAU, 150)
    f.trace(800+152*np.sin(x), 435+88*np.cos(x), b(1, 1.9), GOLD, 3, b(1)*(1-b(2)), True)
    f.text(800, 670, "load_run(…)    →    run.resume()", 40, GOLD, "center", a=b(1.08)*(1-b(1.89, 2.08)))
    f.text(800, 670, "result.solution         result.plan", 40, MINT, "center", a=b(2.15))


SHOTS = {
    "question": ("How much work can two numbers hide?", "Quickstart  /  Linear dynamics", question),
    "address": ("Each branch needs an address", "Quickstart  /  Dense SELECT", address),
    "estimate": ("Width tells only part of the story", "Quickstart  /  estimate(plan)", estimate),
    "check": ("How close is the solution?", "Quickstart  /  Check the answer", check),
    "refine": ("A finer sum takes more branches", "Quickstart  /  Change the approximation", refine),
    "record": ("Follow one calculation", "How NWQLib works  /  Plan, Run and Result", record),
}
