"""Drawing kit for the paint-by-numbers pictures.

Everything is drawn with flat colours from RAMPS, each running from light (0)
to dark (3), and outlined in ink so every tone becomes its own shape to paint.
"""

import itertools
import math
from random import Random

WIDTH, HEIGHT = 1000, 1200
INK = "#2b2540"
WHITE = "#ffffff"

RAMPS = {
    "red": ["#ffb3a7", "#f2675c", "#cf3340", "#8f1f38"],
    "pink": ["#ffdbe4", "#fba6bd", "#e8658f", "#ae3a6b"],
    "orange": ["#ffd9ad", "#ffab5e", "#ee7b2c", "#b34f1f"],
    "gold": ["#fff0b0", "#ffd650", "#eeab25", "#b0741d"],
    "lime": ["#e6f2ae", "#bcdc62", "#8bb83f", "#5b8530"],
    "green": ["#c5e8bd", "#7cc47a", "#439457", "#256143"],
    "teal": ["#c0ece4", "#6fcabf", "#2f9a98", "#1d6673"],
    "sky": ["#dff4fc", "#a8dcf4", "#66b8e4", "#3a85bd"],
    "blue": ["#c6d8f8", "#83a8ec", "#4a71cf", "#2c458f"],
    "violet": ["#e8dafa", "#bf9fe9", "#8d64c8", "#573a8c"],
    "brown": ["#f0d8b8", "#cf9f6d", "#9c663e", "#643d2b"],
    "stone": ["#f0ede6", "#cfcbc6", "#98969e", "#5d5f70"],
    "cream": ["#fffaea", "#fdecc8", "#f2d29a", "#d5a968"],
    "night": ["#8d97d6", "#5b64ae", "#39407f", "#262a57"],
}

_clips = itertools.count()


def tone(name: str) -> str:
    """'red2' is the third tone of the red ramp."""
    if name == "ink":
        return INK
    if name == "white":
        return WHITE
    return RAMPS[name[:-1]][int(name[-1])]


def darker(name: str, by: int = 1) -> str:
    return name[:-1] + str(max(0, min(3, int(name[-1]) + by)))


# --------------------------------------------------------------- geometry


def place(points, x=0.0, y=0.0, scale=1.0, turn=0.0, squash=1.0):
    """Scale, turn and move points. squash flattens them afterwards, as if seen at a slant."""
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    return [(x + scale * (px * c - py * s), y + scale * (px * s + py * c) * squash) for px, py in points]


def n(value: float) -> str:
    return f"{value:.1f}".rstrip("0").rstrip(".")


def smooth(points, closed=True, tight=6.0) -> str:
    """A curve through every point."""
    count = len(points)
    d = f"M{n(points[0][0])} {n(points[0][1])}"
    for i in range(count if closed else count - 1):
        a, b = points[i], points[(i + 1) % count]
        before = points[i - 1] if closed or i else a
        after = points[(i + 2) % count] if closed or i + 2 < count else b
        d += (
            f"C{n(a[0] + (b[0] - before[0]) / tight)} {n(a[1] + (b[1] - before[1]) / tight)}"
            f" {n(b[0] - (after[0] - a[0]) / tight)} {n(b[1] - (after[1] - a[1]) / tight)}"
            f" {n(b[0])} {n(b[1])}"
        )
    return d + ("z" if closed else "")


def poly(points) -> str:
    return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in points) + "z"


def ring(x, y, rx, ry=None) -> str:
    ry = rx if ry is None else ry
    return f"M{n(x - rx)} {n(y)}a{n(rx)} {n(ry)} 0 1 1 {n(2 * rx)} 0a{n(rx)} {n(ry)} 0 1 1 {n(-2 * rx)} 0z"


def rect(x, y, w, h, r=0) -> str:
    if not r:
        return f"M{n(x)} {n(y)}h{n(w)}v{n(h)}h{n(-w)}z"
    a = f"a{r} {r} 0 0 1 "
    return (
        f"M{n(x + r)} {n(y)}h{n(w - 2 * r)}{a}{r} {r}v{n(h - 2 * r)}{a}{-r} {r}"
        f"h{n(-(w - 2 * r))}{a}{-r} {-r}v{n(-(h - 2 * r))}{a}{r} {-r}z"
    )


# ---------------------------------------------------------------- drawing


def fill(colour, d, line=4.0) -> str:
    edge = f' stroke="{INK}" stroke-width="{line}"' if line else ""
    return f'<path fill="{tone(colour)}"{edge} d="{d}"/>'


def ink(d, line=3.0) -> str:
    return f'<path fill="none" stroke="{INK}" stroke-width="{line}" d="{d}"/>'


def dot(x, y, r) -> str:
    return f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{INK}"/>'


def glint(x, y, r) -> str:
    return f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{WHITE}"/>'


def inside(d, art, line=4.0) -> str:
    """Art cut off at the edge of a shape, with the edge drawn on top."""
    name = f"c{next(_clips)}"
    return f'<clipPath id="{name}"><path d="{d}"/></clipPath><g clip-path="url(#{name})">{art}</g>' + ink(d, line)


def move(art, x=0.0, y=0.0, turn=0.0, flip=False) -> str:
    mirror = " scale(-1 1)" if flip else ""
    return f'<g transform="translate({n(x)} {n(y)}) rotate({n(turn)}){mirror}">{art}</g>'


def lit(colour, d, dx=-10, dy=-8, shade=None, line=4.0) -> str:
    """A shape with a darker edge on the side away from the light."""
    body = fill(shade or darker(colour), d, 0)
    return inside(d, body + move(fill(colour, d, 2.5), dx, dy), line)


# ----------------------------------------------------------------- plants


def leaf(x, y, long, wide, turn, colour="green1", bend=0.12, veins=0) -> str:
    """A leaf from its stalk at x, y. Each side of the middle is a different tone."""
    spine = [(0, 0), (0.35, -bend), (0.7, -bend * 0.8), (1, 0)]
    top = [(0.3, -bend - wide), (0.65, -bend - wide * 0.75)]
    low = [(0.65, -bend + wide * 0.75), (0.3, -bend + wide)]
    line = place(spine, x, y, long, turn)
    whole = smooth([line[0]] + place(top, x, y, long, turn) + [line[3]] + place(low, x, y, long, turn), True, 5)
    half = smooth(line + place([(1.1, 0.8), (0.5, 1.2), (-0.1, 0.8)], x, y, long, turn), True, 7)
    lines = ""
    for i in range(veins):
        at = 0.25 + 0.5 * i / max(1, veins - 1)
        for side in (-1, 1):
            a, b = place([(at, -bend), (at + 0.14, -bend + side * wide * 0.8)], x, y, long, turn)
            lines += ink(f"M{n(a[0])} {n(a[1])}L{n(b[0])} {n(b[1])}", 2.5)
    return inside(whole, fill(colour, whole, 0) + fill(darker(colour), half, 3) + lines, 4)


def stem(points, wide=11, colour="green2") -> str:
    d = smooth(points, False)
    return (
        f'<path fill="none" stroke="{INK}" stroke-width="{wide + 7}" d="{d}"/>'
        f'<path fill="none" stroke="{tone(colour)}" stroke-width="{wide}" d="{d}"/>'
    )


def lily(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    order = [(i, 1) for i in (1, 3, 5)] + [(i, 0) for i in (0, 2, 4)]
    for i, back in order:
        angle = turn + i * 60 + rng.uniform(-6, 6)
        size = r * (0.93 if back else 1) * rng.uniform(0.94, 1.05)
        wide = 0.2 if back else 0.27
        shape = [(0.02, 0), (0.3, -wide * 0.8), (0.62, -wide), (0.88, -wide * 0.45), (1.02, 0.05), (0.84, wide * 0.6), (0.6, wide), (0.3, wide * 0.75)]
        petal = smooth(place(shape, x, y, size, angle, 0.86))
        stripe = smooth(place([(0, 0), (0.35, -0.055), (0.8, 0), (0.35, 0.075)], x, y, size, angle, 0.86), True, 5)
        curl = smooth(place([(0.74, wide * 0.9), (0.88, wide * 0.1), (1.05, -0.04), (1.2, 0.4)], x, y, size, angle, 0.86))
        base = ramp + ("2" if back else "1")
        art += inside(
            petal,
            fill(base, petal, 0)
            + fill(darker(base), stripe, 3)
            + fill(ramp + ("1" if back else "0"), curl, 3)
            + "".join(dot(*p, r * 0.014) for p in place([(0.3, -0.13), (0.42, -0.14), (0.36, 0.15), (0.48, 0.14)], x, y, size, angle, 0.86)),
        )
    for i in range(6):
        angle = turn + 25 + i * 57
        a, b, c = place([(0, 0), (0.22, -0.06), (0.42, 0)], x, y, r, angle, 0.8)
        art += stem([a, b, c], 3, "lime0")
        art += fill("orange3", smooth(place([(-0.09, 0), (0, -0.045), (0.09, 0), (0, 0.045)], *c, r, angle + 80), True, 5), 3)
    return art + fill("lime1", ring(x, y, r * 0.075), 3)


def rose(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    layers = [(6, 0.6, 0.52, "2"), (5, 0.45, 0.46, "1"), (5, 0.3, 0.38, "2"), (4, 0.17, 0.28, "1")]
    for level, (count, out, size, shade) in enumerate(layers):
        for i in range(count):
            angle = turn + level * 31 + i * 360 / count + rng.uniform(-7, 7)
            petal = smooth(
                place(
                    [(-size * 0.7, 0), (-size * 0.35, -size * 0.85), (size * 0.45, -size * 0.8), (size * 0.78, -size * 0.2),
                     (size * 0.7, size * 0.35), (size * 0.4, size * 0.85), (-size * 0.35, size * 0.8)],
                    *place([(out, 0)], x, y, r, angle)[0], r, angle,
                )
            )
            back = math.cos(math.radians(angle)) * 6, math.sin(math.radians(angle)) * 6
            if level < 2:
                art += lit(ramp + shade, petal, -back[0] * r / 70, -back[1] * r / 70, darker(ramp + shade, -1), 4)
            else:
                art += fill(ramp + shade, petal, 3.5)
    heart = smooth(place([(-0.17, 0.02), (-0.06, -0.17), (0.13, -0.12), (0.17, 0.08), (0, 0.17)], x, y, r, turn))
    swirl = place([(0.13, -0.02), (0.02, -0.09), (-0.09, 0.0), (0, 0.09), (0.05, 0.01)], x, y, r, turn)
    return art + fill(ramp + "3", heart, 3.5) + ink(smooth(swirl, False), 3)


def pointed(count, x, y, near, far, wide, turn, colours, squash=1.0, line=3.5) -> str:
    """A ring of pointed petals."""
    art = ""
    for i in range(count):
        angle = turn + i * 360 / count
        shape = [(near, 0), (near + (far - near) * 0.45, -wide), (far, 0), (near + (far - near) * 0.45, wide)]
        art += fill(colours[i % len(colours)], smooth(place(shape, x, y, 1, angle, squash), True, 5), line)
    return art


def sunflower(x, y, r, turn, ramp, rng: Random) -> str:
    art = pointed(13, x, y, r * 0.3, r, r * 0.15, turn, [ramp + "2"])
    art += pointed(13, x, y, r * 0.3, r * 0.9, r * 0.13, turn + 14, [ramp + "1"])
    art += fill("brown3", ring(x, y, r * 0.43)) + fill("brown2", ring(x, y, r * 0.31), 3)
    lattice = "".join(
        ink(f"M{n(x - r)} {n(y + k * r * 0.13 - s * r)}L{n(x + r)} {n(y + k * r * 0.13 + s * r)}", 2.5) for k in range(-4, 5) for s in (-1, 1)
    )
    middle = ring(x, y, r * 0.18)
    return art + inside(middle, fill("orange2", middle, 0) + lattice, 3)


def dahlia(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    for level, (count, far, wide, shade) in enumerate(
        [(12, 1, 0.19, "2"), (11, 0.78, 0.16, "1"), (9, 0.56, 0.14, "2"), (7, 0.36, 0.11, "0")]
    ):
        art += pointed(count, x, y, r * 0.04, r * far, r * wide, turn + level * 17, [ramp + shade])
    return art + fill("gold1", ring(x, y, r * 0.11), 3)


def daisy(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    for i in range(11):
        angle = turn + i * 360 / 11
        shape = [(0.15, 0), (0.55, -0.17), (0.94, -0.12), (0.97, 0.1), (0.55, 0.17)]
        art += fill(ramp + ("1" if i % 3 == 1 else "0"), smooth(place(shape, x, y, r, angle)), 3.5)
    middle = ring(x, y, r * 0.3)
    return art + lit("gold1", middle, -r * 0.06, -r * 0.06, line=3.5)


def poppy(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    for angle, base in ((turn + 90, "2"), (turn - 90, "2"), (turn, "1"), (turn + 180, "1")):
        shape = [(0, 0), (0.2, -0.55), (0.62, -0.78), (0.95, -0.42), (0.9, 0), (0.98, 0.4), (0.6, 0.76), (0.2, 0.55)]
        petal = smooth(place(shape, x, y, r, angle + rng.uniform(-8, 8), 0.92))
        core = smooth(place([(0, 0), (0.18, -0.3), (0.42, -0.16), (0.36, 0), (0.42, 0.16), (0.18, 0.3)], x, y, r, angle, 0.92))
        folds = "".join(
            ink(smooth(place([(0.48, k), (0.62, k * 1.3), (0.82, k * 1.4)], x, y, r, angle, 0.92), False), 2.5) for k in (-0.26, 0.05, 0.3)
        )
        art += inside(petal, fill(ramp + base, petal, 0) + fill(ramp + "3", core, 3) + folds)
    for i in range(12):
        a, b = place([(0.15, 0), (0.31, 0)], x, y, r, i * 30)
        art += ink(f"M{n(a[0])} {n(a[1])}L{n(b[0])} {n(b[1])}", 3) + dot(*b, r * 0.03)
    return art + fill("lime1", ring(x, y, r * 0.15), 3.5) + pointed(6, x, y, 0, r * 0.12, r * 0.02, 0, ["lime2"], line=2)


def tulip(x, y, r, turn, ramp, rng: Random) -> str:
    """Stands on x, y and opens towards turn, where -90 is straight up."""
    def part(colour, points):
        return fill(colour, smooth(place(points, x, y, r, turn), True, 5.5))

    return (
        part(ramp + "3", [(0.1, 0), (0.7, -0.24), (1.25, -0.2), (0.9, 0), (1.25, 0.2), (0.7, 0.24)])
        + part(ramp + "1", [(0, 0), (0.12, -0.42), (0.7, -0.56), (1.32, -0.42), (0.95, -0.12), (0.4, 0.02)])
        + part(ramp + "1", [(0, 0), (0.12, 0.42), (0.7, 0.56), (1.32, 0.42), (0.95, 0.12), (0.4, -0.02)])
        + part(ramp + "2", [(0, 0), (0.2, -0.3), (0.7, -0.3), (1.15, 0), (0.7, 0.3), (0.2, 0.3)])
        + part(ramp + "0", [(0.25, 0), (0.6, -0.1), (0.95, 0), (0.6, 0.1)])
    )


def blossom(x, y, r, turn, ramp, rng: Random) -> str:
    art = ""
    for i in range(5):
        shape = [(0.05, 0), (0.35, -0.36), (0.78, -0.36), (0.93, -0.06), (0.86, 0.02), (0.93, 0.1), (0.78, 0.38), (0.35, 0.36)]
        art += fill(ramp + ("1" if i % 2 else "0"), smooth(place(shape, x, y, r, turn + i * 72)), 3.5)
    art += pointed(5, x, y, 0, r * 0.45, r * 0.09, turn + 36, [ramp + "2"], line=2.5)
    return art + fill("gold1", ring(x, y, r * 0.17), 3)


def bud(x, y, r, turn, ramp) -> str:
    body = smooth(place([(0, 0), (0.3, -0.3), (0.8, -0.24), (1.15, 0), (0.8, 0.24), (0.3, 0.3)], x, y, r, turn))
    side = smooth(place([(0, 0), (0.45, -0.02), (1.15, 0), (0.9, 0.5), (0.2, 0.5)], x, y, r, turn))
    cup = smooth(place([(-0.08, 0), (0.05, -0.26), (0.5, -0.3), (0.3, 0), (0.5, 0.3), (0.05, 0.26)], x, y, r, turn), True, 5)
    return inside(body, fill(ramp + "1", body, 0) + fill(ramp + "2", side, 3)) + fill("green2", cup, 3.5)


def lavender(x, y, tall, lean, ramp="violet") -> str:
    top = x + lean, y - tall
    art = stem([(x, y), (x + lean * 0.3, y - tall * 0.5), top], 6)
    for i in range(6):
        k = 0.52 + i * 0.095
        cx, cy = x + lean * k * k, y - tall * k
        size = tall * (0.085 - i * 0.006)
        for side in (-1, 1):
            art += fill(ramp + ("2" if side > 0 else "1"), ring(cx + side * size * 0.62, cy, size * 0.75, size * 0.62), 3)
    return art + fill(ramp + "1", ring(top[0], top[1] - tall * 0.04, tall * 0.045, tall * 0.055), 3)


def monstera(x, y, size, turn, colour="green1") -> str:
    edge = [(0, 0), (0.05, -0.3), (0.3, -0.52), (0.42, -0.3), (0.5, -0.56), (0.7, -0.5), (0.66, -0.22), (0.85, -0.38), (0.98, -0.2),
            (1.12, 0), (0.98, 0.2), (0.85, 0.38), (0.66, 0.22), (0.7, 0.5), (0.5, 0.56), (0.42, 0.3), (0.3, 0.52), (0.05, 0.3)]
    whole = smooth(place(edge, x, y, size, turn), True, 8)
    half = poly(place([(0, 0), (1.2, 0), (1.2, 0.8), (-0.2, 0.8)], x, y, size, turn))
    ribs = "".join(
        ink(poly(place([(a, 0), (a + 0.16, s * 0.34)], x, y, size, turn))[:-1], 2.5) for a in (0.12, 0.42, 0.7) for s in (-1, 1)
    )
    return inside(whole, fill(colour, whole, 0) + fill(darker(colour), half, 3) + ribs)


def palm_leaf(x, y, long, turn, colour="green2", pairs=7) -> str:
    art = ""
    for i in range(pairs):
        k = 0.2 + 0.75 * i / pairs
        size = long * 0.46 * math.sin(math.pi * (0.25 + 0.68 * i / pairs))
        px, py = place([(k, 0)], x, y, long, turn)[0]
        for side in (-1, 1):
            shape = [(0, 0), (0.45, -0.11), (1, 0), (0.45, 0.11)]
            shade = colour if side < 0 else darker(colour)
            art += fill(shade, smooth(place(shape, px, py, size, turn + side * (62 - 30 * i / pairs)), True, 5), 3)
    a, b = place([(0, 0), (1, 0)], x, y, long, turn)
    return art + ink(poly([a, b])[:-1], 6)


FLOWERS = {"lily": lily, "rose": rose, "sunflower": sunflower, "dahlia": dahlia, "daisy": daisy, "poppy": poppy, "blossom": blossom}


# ----------------------------------------------------------------- things


def planks(x, y, w, h, count, colour, upright=False, rng=None) -> str:
    """Boards in two tones with a little grain."""
    rng = rng or Random(7)
    art = ""
    for i in range(count):
        base = colour if i % 2 else darker(colour, -1)
        if upright:
            bx, by, bw, bh = x + i * w / count, y, w / count, h
        else:
            bx, by, bw, bh = x, y + i * h / count, w, h / count
        art += fill(base, rect(bx, by, bw, bh), 3.5)
        for _ in range(3):
            if upright:
                gx, gy = bx + bw * rng.uniform(0.25, 0.75), by + bh * rng.uniform(0.05, 0.8)
                art += ink(f"M{n(gx)} {n(gy)}q6 {n(bh * 0.05)} 0 {n(bh * 0.1)}", 2)
            else:
                gx, gy = bx + bw * rng.uniform(0.05, 0.8), by + bh * rng.uniform(0.3, 0.7)
                art += ink(f"M{n(gx)} {n(gy)}q{n(bw * 0.05)} -6 {n(bw * 0.1)} 0", 2)
    return art


def gingham(x, y, w, h, size, ramp) -> str:
    art = fill(ramp + "0", rect(x, y, w, h), 0)
    for row in range(int(h / size) + 1):
        for column in range(int(w / size) + 1):
            if row % 2 == 0 and column % 2 == 0:
                shade = "2"
            elif row % 2 or column % 2:
                shade = "1" if row % 2 != column % 2 else "0"
            art += fill(ramp + shade, rect(x + column * size, y + row * size, size, size), 2.5)
    return art


def book(x, y, w, h, colour, band="gold1") -> str:
    """A book lying flat, seen from its spine."""
    spine = rect(x, y, w, h, 7)
    return (
        fill(colour, spine)
        + fill(band, rect(x + w * 0.1, y, w * 0.07, h), 3)
        + fill(band, rect(x + w * 0.83, y, w * 0.07, h), 3)
        + ink(f"M{n(x + w * 0.32)} {n(y + h * 0.5)}h{n(w * 0.36)}", 3)
    )


def cup(x, y, w, ramp, drink="brown2") -> str:
    """Teacup with its saucer standing on y."""
    h = w * 0.62
    saucer = ring(x, y - w * 0.06, w * 0.78, w * 0.16)
    bowl = f"M{n(x - w / 2)} {n(y - h)}Q{n(x - w * 0.46)} {n(y - w * 0.08)} {n(x - w * 0.18)} {n(y - w * 0.08)}H{n(x + w * 0.18)}Q{n(x + w * 0.46)} {n(y - w * 0.08)} {n(x + w / 2)} {n(y - h)}z"
    band = rect(x - w, y - h * 0.74, w * 2, h * 0.26)
    handle = f"M{n(x + w * 0.46)} {n(y - h * 0.86)}q{n(w * 0.38)} {n(-w * 0.03)} {n(w * 0.3)} {n(w * 0.22)}q{n(-w * 0.08)} {n(w * 0.17)} {n(-w * 0.42)} {n(w * 0.15)}"
    return (
        lit(ramp + "0", saucer, 0, -w * 0.05)
        + ink(handle, w * 0.15 + 4)
        + f'<path fill="none" stroke="{tone(ramp + "1")}" stroke-width="{n(w * 0.15 - 4)}" d="{handle}"/>'
        + inside(bowl, fill(ramp + "0", bowl, 0) + fill(ramp + "2", band, 3) + fill(ramp + "1", rect(x + w * 0.22, y - h, w, h), 3))
        + fill("cream0", ring(x, y - h, w / 2, w * 0.13))
        + fill(drink, ring(x, y - h + 2, w * 0.4, w * 0.085), 3)
    )


def fruit(x, y, r, colour, rng: Random) -> str:
    return (
        lit(colour, ring(x, y, r, r * 0.95), -r * 0.16, -r * 0.14)
        + leaf(x, y - r * 0.85, r * 0.9, 0.24, rng.choice([-35, -150]), "green1")
        + ink(f"M{n(x)} {n(y - r * 0.82)}q{n(r * 0.05)} {n(-r * 0.2)} {n(-r * 0.08)} {n(-r * 0.32)}", 6)
        + glint(x - r * 0.42, y - r * 0.38, r * 0.09)
    )


def lemon(x, y, r, turn=0) -> str:
    body = smooth(place([(-1.25, 0), (-0.85, -0.5), (0, -0.8), (0.85, -0.5), (1.25, 0), (0.85, 0.5), (0, 0.8), (-0.85, 0.5)], x, y, r, turn))
    return lit("gold1", body, -r * 0.1, -r * 0.18) + "".join(dot(*p, 2.5) for p in place([(-0.4, -0.2), (-0.1, 0.1), (0.3, -0.25)], x, y, r, turn))


def lemon_slice(x, y, r) -> str:
    art = fill("gold1", ring(x, y, r)) + fill("cream0", ring(x, y, r * 0.85), 3)
    for i in range(6):
        art += fill("gold0", smooth(place([(0.1, 0), (0.62, -0.3), (0.76, 0), (0.62, 0.3)], x, y, r, i * 60 + 15), True, 7), 3)
    return art


def strawberry(x, y, r, turn=0) -> str:
    body = smooth(place([(0, -0.7), (0.75, -0.6), (0.85, 0.05), (0, 1.1), (-0.85, 0.05), (-0.75, -0.6)], x, y, r, turn))
    seeds = "".join(dot(*p, r * 0.055) for p in place([(-0.35, -0.1), (0.2, -0.15), (-0.1, 0.25), (0.3, 0.3), (0, 0.65)], x, y, r, turn))
    top = place([(0, -0.7)], x, y, r, turn)[0]
    return lit("red2", body, -r * 0.18, -r * 0.05, "red3") + seeds + pointed(5, *top, 0, r * 0.62, r * 0.13, turn + 90 - 72, ["green1", "green2"], 0.75, 3)


def terracotta(x, y, w, colour="orange2") -> str:
    """Plant pot standing on y."""
    h = w * 0.86
    body = poly([(x - w * 0.42, y - h), (x + w * 0.42, y - h), (x + w * 0.3, y), (x - w * 0.3, y)])
    rim = rect(x - w / 2, y - h * 1.08, w, h * 0.27, 6)
    side = rect(x + w * 0.14, y - h * 1.2, w, h * 1.4)
    paint = lambda d, base: inside(d, fill(base, d, 0) + fill(darker(base), side, 3))
    return paint(body, colour) + paint(rim, colour)


def butterfly(x, y, r, turn, ramp, spots="gold1") -> str:
    art = ""
    for side in (-1, 1):
        tip = lambda pts: place([(px * side, py) for px, py in pts], x, y, r, turn)
        upper = smooth(tip([(0.04, -0.05), (0.3, -0.6), (0.85, -0.85), (1.05, -0.6), (0.85, -0.1), (0.4, 0.06)]))
        lower = smooth(tip([(0.04, 0.02), (0.45, 0.06), (0.78, 0.25), (0.72, 0.68), (0.4, 0.75), (0.15, 0.4)]))
        for wing, inner, spot in (
            (lower, [(0.1, 0.1), (0.42, 0.15), (0.6, 0.32), (0.55, 0.52), (0.38, 0.55), (0.2, 0.33)], (0.47, 0.35)),
            (upper, [(0.12, -0.12), (0.34, -0.5), (0.72, -0.68), (0.85, -0.52), (0.7, -0.17), (0.4, -0.05)], (0.62, -0.42)),
        ):
            art += fill(ramp + "3", wing) + fill(ramp + "1", smooth(tip(inner)), 3) + fill(spots, ring(*tip([spot])[0], r * 0.105), 3)
            root = tip([(0.06, -0.02)])[0]
            art += ink(poly([root, tip([(spot[0] * 0.8, spot[1] * 0.8)])[0]])[:-1], 2.5)
    head = place([(0, -0.38)], x, y, r, turn)[0]
    for side in (-1, 1):
        art += ink(smooth(place([(0, -0.38), (side * 0.12, -0.68), (side * 0.3, -0.82)], x, y, r, turn), False), 3.5)
    body = smooth(place([(0, -0.35), (0.07, -0.1), (0.05, 0.4), (0, 0.55), (-0.05, 0.4), (-0.07, -0.1)], x, y, r, turn))
    return art + f'<path fill="{INK}" d="{body}"/>' + dot(*head, r * 0.075)


def cloud(x, y, w, colour="sky0", shade="sky1") -> str:
    bumps = [(-0.5, 0), (-0.52, -0.16), (-0.36, -0.24), (-0.26, -0.4), (-0.02, -0.46), (0.16, -0.32), (0.34, -0.33), (0.44, -0.16), (0.56, -0.08), (0.52, 0.02)]
    return lit(colour, smooth(place(bumps, x, y, w), True, 5), -w * 0.02, -w * 0.07, shade)


def picture_svg(art: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" '
        f'stroke-linejoin="round" stroke-linecap="round">{art}</svg>'
    )
