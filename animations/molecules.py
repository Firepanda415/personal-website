"""Rigid ball-and-stick models in bond-length units. Used as molecular identifiers."""
from math import sqrt
from house_style import INK, ROSE, SKY, SOFT, TAU, cos, np, sin

CARBON = SKY
HYDROGEN = INK
OXYGEN = ROSE


def model(f, x, y, size, atoms, bonds, yaw, pitch):
    c, s = cos(yaw), sin(yaw)
    p, q = cos(pitch), sin(pitch)
    points = []
    for (u, v, w), element in atoms:
        xx, yy = c*u-s*v, s*u+c*v
        depth = q*yy+p*w
        scale = size/(1-.057*depth)
        radius = (.119 if element == HYDROGEN else .202)*scale
        points.append((x+xx*scale, y+(p*yy-q*w)*scale, depth, radius, element))
    # Depth-sort short bond segments alongside the atoms, so a rotating chain can occlude itself.
    items = []
    for i, j in bonds:
        a, b = np.array(points[i][:3]), np.array(points[j][:3])
        length = np.linalg.norm(b[:2]-a[:2])
        # Meet each silhouette inside its rim. Ends stay hidden even when the bond
        # points towards the viewer and its midpoint sorts in front of an atom.
        if length <= points[i][3]+points[j][3]:
            continue
        direction = (b-a)/length
        a += direction*(points[i][3]-.018*size)
        b -= direction*(points[j][3]-.018*size)
        for t in range(12):
            u, v = a+(b-a)*(t/12), a+(b-a)*((t+1)/12)
            items.append(((u[2]+v[2])/2, (u, v)))
    items.extend((pt[2], pt) for pt in points)
    for _, item in sorted(items, key=lambda m: m[0]):
        if len(item) == 2:
            a, b = item
            f.line(*a[:2], *b[:2], SOFT, .078*size)
        else:
            px, py, _, r, element = item
            f.sphere(px, py, r, element)


def benzene(f, x, y, size, t):
    atoms = [((r*cos(i*TAU/6), r*sin(i*TAU/6), 0), col)
             for r, col in [(1, CARBON), (1.78, HYDROGEN)] for i in range(6)]
    bonds = [(i, (i+1)%6) for i in range(6)] + [(i, i+6) for i in range(6)]
    model(f, x, y, size, atoms, bonds, .28+t*.115, .72+.26*sin(t*.62))


def water(f, x, y, size, t):
    a = 104.5*TAU/720
    atoms = [((0, 0, 0), OXYGEN)] + [((s*sin(a), cos(a), 0), HYDROGEN) for s in (-1, 1)]
    model(f, x, y, size, atoms, [(0, 1), (0, 2)], .22*sin(t*.46), .4+.45*sin(t*.4))


def propane(f, x, y, size, t):
    # Ideal tetrahedra, staggered about the two C–C bonds.
    a, b = sqrt(2/3), sqrt(1/3)
    atoms = [((0, 0, 0), CARBON)]
    bonds = []
    for s in (-1, 1):
        u = np.array([s*a, -b, 0])
        i = len(atoms)
        bonds.append((0, i))
        atoms.append((u, CARBON))
        for j in range(3):
            angle = j*TAU/3
            v = cos(angle)*np.array([s*b, a, 0])+sin(angle)*np.array([0, 0, 1])
            bonds.append((i, len(atoms)))
            atoms.append((u+.71*(u/3+sqrt(8/9)*v), HYDROGEN))
        bonds.append((0, len(atoms)))
        atoms.append(((0, .71*b, s*.71*a), HYDROGEN))
    model(f, x, y, size, atoms, bonds, 1.18+.098*cos(t*.46), .87+.09*sin(t*.56))
