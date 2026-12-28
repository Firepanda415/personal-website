"""Drawing primitives in a 1600 × 900 coordinate system, scaled for 1080p output."""
from contextlib import contextmanager
from functools import lru_cache
from math import atan2, cos, pi, sin
from pathlib import Path
import subprocess
import sys

import cairo
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build" / "films"
# Site paper, ink, muted text, wash and accent. The plot palette uses
# darker pigments for labels and lower opacity for fills on light paper.
PAPER = "#f6f5f1"
INK = "#242b2d"
SOFT = "#5b6262"
WASH = "#ecece5"
LINE = "#aeb6af"
ROSE = "#793e4b"
MINT = "#286961"
SKY = "#43658b"
GOLD = "#936126"
LILAC = "#82405b"
TAU = 2*pi


def clamp(t):
    return min(1., max(0., t))


def ease(t):
    t = clamp(t)
    return t*t*(3-2*t)


def lerp(a, b, u):
    return a+(b-a)*u


@lru_cache(None)
def rgb(col):
    return tuple(v/255 for v in bytes.fromhex(col[1:]))


@lru_cache(160)
def font(size, bold):
    face = "SemiBold" if bold else "Regular"
    return ImageFont.truetype(str(HERE / "fonts" / f"IBMPlexSans-{face}.ttf"), round(size*1.2))


@lru_cache(600)
def glyphs(s, size, bold):
    face = font(size, bold)
    l, top, r, b = face.getbbox(s, anchor="lm")
    w, h = r-l+6, b-top+6
    w += -w % 4
    mask = Image.new("L", (w, h))
    ImageDraw.Draw(mask).text((3-l, 3-top), s, font=face, anchor="lm", fill=255)
    surface = cairo.ImageSurface.create_for_data(bytearray(mask.tobytes()), cairo.FORMAT_A8, w, h, w)
    return surface, (r-l)/1.2, (top-3)/1.2


@lru_cache(None)
def formula(source, col):
    # Page size follows the formula. No LaTeX installation or external fonts.
    src = f'''#set page(width: auto, height: auto, margin: 2pt, fill: none)
#set text(size: 28pt, fill: rgb("{col}"))
$ {source} $'''
    cmd = [Path(sys.executable).with_name("typst"), "compile", "--format", "png",
           "--ppi", "240", "-", "-"]
    from io import BytesIO
    output = subprocess.run(cmd, input=src.encode(), stdout=subprocess.PIPE, check=True)
    return cairo.ImageSurface.create_from_png(BytesIO(output.stdout))


class Frame:
    def __init__(self, width, paper=PAPER):
        self.surface = cairo.ImageSurface(cairo.FORMAT_RGB24, width, width*9//16)
        self.c = c = cairo.Context(self.surface)
        c.set_source_rgb(*rgb(paper))
        c.paint()
        c.scale(width/1600, width/1600)
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.set_line_join(cairo.LINE_JOIN_ROUND)

    @contextmanager
    def layer(self, x=0, y=0, scale=1, opacity=1):
        c = self.c
        c.save()
        c.translate(x, y)
        c.scale(scale, scale)
        if opacity < 1:
            c.push_group()
        yield
        if opacity < 1:
            c.pop_group_to_source()
            c.paint_with_alpha(clamp(opacity))
        c.restore()

    def color(self, col, a):
        self.c.set_source_rgba(*rgb(col), clamp(a))

    def text(self, x, y, s, size=32, col=INK, align="left", bold=False, a=1, limit=None):
        if a <= 0 or not s:
            return
        mask, w, top = glyphs(str(s), size, bold)
        scale = min(1, limit/w) if limit else 1
        x -= w*scale*{"left": 0, "center": .5, "right": 1}[align]
        c = self.c
        self.color(col, a)
        c.save()
        c.translate(x-2.5*scale, y+top*scale)
        c.scale(scale/1.2, scale/1.2)
        c.mask_surface(mask)
        c.restore()

    def label(self, x, y, s, col=SOFT, align="left", a=1):
        self.text(x, y, s, 25, col, align, True, a)

    def math(self, x, y, src, size=45, col=INK, a=1, limit=1400):
        if a <= 0:
            return
        surf = formula(src, col)
        w, h = surf.get_width(), surf.get_height()
        scale = min(size/(28*240/72), limit/w)
        with self.layer(x-w*scale/2, y-h*scale/2, scale):
            self.c.set_source_surface(surf)
            self.c.paint_with_alpha(clamp(a))

    def path(self, points, col=LINE, width=2, a=1, fill=False):
        if a <= 0 or len(points) < 2:
            return
        c = self.c
        self.color(col, a)
        c.move_to(*points[0])
        line_to = c.line_to
        for pt in points[1:]:
            line_to(*pt)
        if fill:
            c.close_path()
            c.fill()
        else:
            c.set_line_width(width)
            c.stroke()

    def line(self, x, y, xx, yy, col=LINE, width=2, a=1):
        self.path([(x, y), (xx, yy)], col, width, a)

    def arrow(self, x, y, xx, yy, col=INK, width=4, a=1, head=16):
        theta = atan2(yy-y, xx-x)
        self.line(x, y, xx, yy, col, width, a)
        self.path([(xx-head*cos(theta+t), yy-head*sin(theta+t)) for t in (-.54, 0, .54)]
                  + [(xx, yy)], col, a=a, fill=True)

    def rect(self, x, y, w, h, col, a=1):
        self.color(col, a)
        self.c.rectangle(x, y, w, h)
        self.c.fill()

    def circle(self, x, y, r, col, a=1, width=0):
        if a <= 0 or r <= 0:
            return
        c = self.c
        self.color(col, a)
        c.arc(x, y, r, 0, TAU)
        if width:
            c.set_line_width(width)
            c.stroke()
        else:
            c.fill()

    def glow(self, x, y, r, col, a=.5):
        if a <= 0 or r <= 0:
            return
        g = cairo.RadialGradient(x, y, 0, x, y, r)
        for stop, strength in [(0, 1), (.3, .5), (1, 0)]:
            g.add_color_stop_rgba(stop, *rgb(col), a*strength*.28)
        self.c.set_source(g)
        self.c.rectangle(x-r, y-r, 2*r, 2*r)
        self.c.fill()

    def point(self, x, y, col, r=7, a=1):
        self.circle(x, y, 1.75*r, col, .13*a)
        self.circle(x, y, r, col, a)
        self.circle(x, y, r*.4, PAPER, a)

    def sphere(self, x, y, r, col, a=1):
        g = cairo.RadialGradient(x-r*.34, y-r*.45, 0, x, y, r)
        for t, opacity in [(0, .07), (.55, .42), (1, .84)]:
            g.add_color_stop_rgba(t, *rgb(col), a*opacity)
        self.circle(x, y, r, PAPER, a)
        self.c.set_source(g)
        self.c.arc(x, y, r, 0, TAU)
        self.c.fill()
        self.circle(x, y, r, col, a*.95, 1.9)

    def trace(self, xs, ys, u, col, width=5, a=1, dot=True):
        """Draw a growing polyline, interpolating only between adjacent observations."""
        if a <= 0 or u <= 0:
            return
        z = clamp(u)*(len(xs)-1)
        i = min(int(z), len(xs)-2)
        x = lerp(xs[i], xs[i+1], z-i)
        y = lerp(ys[i], ys[i+1], z-i)
        points = list(zip(xs[:i+1], ys[:i+1])) + [(x, y)]
        self.path(points, col, width*2, .055*a)
        self.path(points, col, width, a)
        if dot:
            self.point(x, y, col, 8, a)

    def bar(self, x, y, width, h, value, col, a=1):
        self.rect(x, y-h/2, width, h, LINE, .37*a)
        self.rect(x, y-h/2, width*value, h, col, a*.86)

    def to_image(self):
        s = self.surface
        return Image.frombytes("RGB", (s.get_width(), s.get_height()), s.get_data(), "raw", "BGRX")


class Beat:
    """A continuous clock in sentence units. Integer i is cue i's first voiced frame."""
    def __init__(self, shot, t):
        self.seconds = t-shot["start"]
        starts = [start for start, _, _ in shot["lines"]] + [shot["lines"][-1][1]]
        self.t = np.interp(t, starts, range(len(starts)))

    def __call__(self, start, end=None):
        return ease(self.linear(start, end))

    def linear(self, start, end=None):
        return clamp((self.t-start)/(.35 if end is None else end-start))
