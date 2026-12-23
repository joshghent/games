"""Scenes for paint by numbers: gardens, animals, harbours, tea tables and so on."""

import math
from random import Random

from art_bouquets import wallpaper, window
from art_kit import (
    FLOWERS, INK, blossom, book, bud, butterfly, cloud, cup, daisy, darker, dot, fill, fruit, gingham, glint, ink, inside,
    leaf, lily, lit, monstera, n, palm_leaf, place, planks, pointed, poly, rect, ring, rose,
    smooth, stem, strawberry, terracotta, tone, tulip,
)


def rope(d, wide, colour, edge=7) -> str:
    """A thick outlined line, for branches, handles and tails."""
    return (
        f'<path fill="none" stroke="{INK}" stroke-width="{wide + edge}" d="{d}"/>'
        f'<path fill="none" stroke="{tone(colour)}" stroke-width="{wide}" d="{d}"/>'
    )


def eye(x, y, r, iris="gold1") -> str:
    return fill(iris, ring(x, y, r), 4) + dot(x, y, r * 0.62) + glint(x - r * 0.22, y - r * 0.25, r * 0.22)


def sky(top, *bands) -> str:
    """Soft wavy bands of sky from the top down."""
    art = fill(top, rect(-20, -20, 1040, 1240), 0)
    for i, (colour, y) in enumerate(bands):
        lift = 36 if i % 2 else -36
        art += fill(colour, smooth([(-40, y), (240, y + lift), (520, y - lift * 0.6), (780, y + lift), (1040, y), (1040, 1260), (-40, 1260)], True, 8), 3)
    return art


def hill(colour, points, line=4) -> str:
    return fill(colour, smooth([(-60, points[0]), *[(1000 * (i + 1) / len(points), y) for i, y in enumerate(points[1:])], (1060, points[-1]), (1060, 1280), (-60, 1280)], True, 7), line)


def tree(x, y, size, colour="green1") -> str:
    crown = [(-0.5, 0.1), (-0.56, -0.25), (-0.3, -0.55), (0.02, -0.68), (0.36, -0.52), (0.56, -0.2), (0.48, 0.12), (0.15, 0.24), (-0.2, 0.24)]
    art = lit("brown2", poly([(x - size * 0.07, y), (x - size * 0.045, y - size * 0.6), (x + size * 0.045, y - size * 0.6), (x + size * 0.07, y)]), -size * 0.04, 0)
    art += lit(colour, smooth(place(crown, x, y - size * 0.75, size)), -size * 0.1, -size * 0.09)
    for dx, dy in ((-0.2, -0.95), (0.12, -1.1), (-0.05, -0.75)):
        art += ink(smooth([(x + size * dx, y + size * dy), (x + size * (dx + 0.05), y + size * (dy - 0.05)), (x + size * (dx + 0.11), y + size * (dy - 0.02)), (x + size * (dx + 0.17), y + size * (dy - 0.05)), (x + size * (dx + 0.22), y + size * (dy + 0.02))], False), 3)
    return art


# ---------------------------------------------------------------- garden


def lilies(seed, ramp, back):
    rng = Random(seed)
    art = fill(back + "0", rect(-20, -20, 1040, 1240), 0)
    art += fill(back + "1", ring(500, 520, 455), 3.5) + fill(back + "0", ring(500, 520, 400), 3)
    for points in ([(300, 700), (330, 950), (390, 1230)], [(500, 480), (505, 900), (470, 1230)], [(705, 720), (650, 960), (560, 1230)], [(860, 330), (800, 760), (600, 1230)], [(130, 350), (190, 760), (400, 1230)]):
        art += stem(points, 20)
    for x, y, long, turn, colour in (
        (470, 1190, 430, -160, "green1"), (500, 1200, 430, -18, "green1"), (440, 1080, 330, -200, "lime2"), (560, 1090, 340, 14, "lime2"),
        (420, 1010, 300, -140, "green2"), (590, 1010, 300, -42, "green2"), (190, 640, 210, -190, "green1"), (815, 640, 210, 8, "green1"),
        (480, 160, 0, 0, "green1"),
    ):
        if long:
            art += leaf(x, y, long, 0.13, turn, colour, 0.08, 3)
    art += bud(130, 350, 190, -100, ramp) + bud(860, 330, 200, -78, ramp)
    art += lily(500, 330, 285, -92, ramp, rng) + lily(715, 740, 262, -30, ramp, rng) + lily(285, 720, 268, -152, ramp, rng)
    return art


def potting(seed, ramp, hat):
    rng = Random(seed)
    art = sky("sky1", ("sky0", 330)) + cloud(520, 130, 230) + hill("green0", [470, 420, 480, 400]) + hill("lime1", [560, 520, 560, 500])
    for i in range(7):
        art += fill("cream1", poly([(60 + i * 150, 760), (60 + i * 150, 470), (110 + i * 150, 420), (160 + i * 150, 470), (160 + i * 150, 760)]))
    # vine with tomatoes up the left
    art += rope("M75 800Q120 500 60 260T110 -30", 14, "brown2")
    for y, side in ((60, 1), (150, -1), (240, 1), (330, -1), (430, 1), (530, -1), (620, 1)):
        art += leaf(80, y, 150, 0.32, -20 if side > 0 else 200, "green1" if side > 0 else "lime2", 0.05, 2)
    for x, y in ((140, 110), (60, 210), (170, 330), (70, 420), (165, 510)):
        art += lit("red1" if y == 210 else "red2", ring(x, y, 38), -7, -6) + pointed(5, x, y - 30, 0, 24, 6, 20, ["green1"], 0.7, 2.5)
    art += planks(-20, 720, 1040, 520, 5, "brown1", rng=rng)
    # straw hat on the fence
    brim = smooth(place([(-1, 0), (-0.7, -0.42), (0, -0.55), (0.7, -0.42), (1, 0), (0.7, 0.42), (0, 0.55), (-0.7, 0.42)], 800, 385, 190, -14))
    crown = smooth(place([(-0.5, 0.12), (-0.46, -0.38), (0, -0.56), (0.46, -0.38), (0.5, 0.12), (0, 0.26)], 800, 353, 190, -14))
    band = smooth(place([(-0.6, -0.02), (0, 0.14), (0.6, -0.02), (0.6, 0.18), (0, 0.4), (-0.6, 0.18)], 800, 353, 190, -14), True, 8)
    art += lit("gold1", brim, -12, -10) + "".join(ink(smooth(place([(-0.86, k), (0, 0.42 + k * 0.4), (0.86, k)], 800, 385, 190, -14), False), 2.5) for k in (0.02, 0.14))
    art += inside(crown, fill("gold0", crown, 0) + fill(hat + "2", band, 3.5) + ink(smooth(place([(-0.4, -0.25), (0, -0.36), (0.4, -0.25)], 800, 353, 190, -14), False), 2.5))
    art += daisy(720, 415, 50, 10, "cream", rng)
    # crate of pots
    plants = [(330, 735, 150), (490, 725, 160), (645, 738, 145)]
    for i, (x, y, w) in enumerate(plants):
        for k in (-2, -1, 0, 1, 2):
            art += leaf(x, y - 110, 150 - abs(k) * 12, 0.18, -90 + k * 32, "green1" if k % 2 else "lime2")
        if i == 1:
            art += "".join(stem([(x, y - 120), (x + dx * 0.4, y - 220), (x + dx, y - 270 - r)], 8) + FLOWERS[hat_flower](x + dx, y - 270 - r, 68, r, ramp, rng) for dx, r, hat_flower in ((-75, 10, "daisy"), (70, 5, "daisy"), (0, 95, "daisy")))
        else:
            art += "".join(stem([(x, y - 120), (x + dx, y - 240)], 8) + tulip(x + dx, y - 225, 74, -90 + dx * 0.3, ramp if i else "gold", rng) for dx in (-42, 44))
        art += terracotta(x, y + 45, w)
    art += planks(215, 745, 560, 200, 3, "cream2", rng=rng) + fill("brown2", rect(205, 735, 44, 222)) + fill("brown2", rect(742, 735, 44, 222))
    art += "".join(dot(x, y, 5) for x in (227, 764) for y in (775, 845, 915))
    label = rect(400, 790, 190, 105, 8)
    art += fill("cream0", label) + leaf(500, 875, 66, 0.3, -90, "green1") + leaf(496, 872, 52, 0.28, -150, "green1") + leaf(504, 872, 52, 0.28, -30, "green1")
    # watering can
    can = poly([(800, 830), (950, 830), (965, 1030), (785, 1030)])
    art += rope(smooth([(815, 850), (840, 700), (930, 710), (945, 850)], False), 18, "teal1") + fill("teal1", poly([(800, 960), (690, 820), (706, 800), (800, 890)]))
    art += fill("teal2", poly([(668, 838), (716, 778), (735, 796), (690, 855)]))
    art += inside(can, fill("teal1", can, 0) + fill("teal2", rect(905, 820, 100, 240), 3) + fill("teal0", rect(780, 880, 200, 24), 3) + fill("teal0", rect(780, 985, 200, 20), 3))
    art += fill("teal0", ring(875, 830, 76, 18))
    # seed packets, glove, trowel and strawberries at the front
    for x, y, turn, colour, flower in ((95, 900, -10, "sky", "daisy"), (225, 985, 9, "pink", "poppy")):
        packet = place([(-0.5, -0.72), (0.5, -0.72), (0.5, 0.72), (-0.5, 0.72)], x, y, 140, turn)
        top = place([(-0.5, -0.72), (0.5, -0.72), (0.5, -0.45), (-0.5, -0.45)], x, y, 140, turn)
        spot = place([(0, 0.12)], x, y, 140, turn)[0]
        art += fill(colour + "1", poly(packet)) + fill(colour + "2", poly(top)) + fill("cream0", ring(*spot, 54), 3) + FLOWERS[flower](*spot, 44, turn, "cream" if flower == "daisy" else "red", rng)
    glove = [(-0.42, 0.95), (-0.46, 0.35), (-0.95, 0.05), (-0.9, -0.2), (-0.45, 0.0), (-0.5, -0.75), (-0.28, -0.8), (-0.18, -0.2), (-0.12, -0.98), (0.1, -0.98),
             (0.12, -0.2), (0.28, -0.85), (0.48, -0.78), (0.38, -0.05), (0.62, -0.5), (0.78, -0.38), (0.5, 0.35), (0.42, 0.95)]
    art += lit("blue1", smooth(place(glove, 420, 1075, 128, -24), True, 7), -9, -6)
    art += fill("blue2", poly(place([(-0.52, 0.72), (0.52, 0.72), (0.52, 1.0), (-0.52, 1.0)], 420, 1075, 128, -24)))
    blade = place([(0, -1), (0.32, -0.5), (0.26, 0.1), (0, 0.2), (-0.26, 0.1), (-0.32, -0.5)], 640, 1070, 105, 68)
    art += lit("stone1", smooth(blade, True, 7), -7, -5) + fill("orange2", poly(place([(-0.1, 0.35), (0.1, 0.35), (0.15, 1.15), (-0.15, 1.15)], 640, 1070, 105, 68))) + rope(poly(place([(0, 0.12), (0, 0.4)], 640, 1070, 105, 68))[:-1], 8, "stone2")
    art += strawberry(820, 1110, 48, -20) + strawberry(910, 1140, 46, 24) + strawberry(100, 1130, 48, 14)
    return art


def cottage(seed, ramp, roof):
    rng = Random(seed)
    art = sky("sky1", ("sky0", 380)) + fill("gold0", ring(170, 160, 72)) + cloud(420, 170, 240) + cloud(850, 120, 220) + hill("green0", [560, 470, 560, 440]) + hill("lime1", [640, 600, 620, 560])
    art += tree(110, 730, 330, "green1") + tree(905, 740, 390, "green2")
    wall = rect(280, 470, 470, 330)
    art += fill("cream1", wall) + fill("cream2", rect(690, 470, 60, 330), 3)
    for x, y in ((300, 520), (420, 500), (640, 520), (300, 760), (560, 780), (640, 745)):
        art += fill("cream2", rect(x, y, 44, 20, 6), 2.5)
    art += fill("stone1", rect(600, 215, 74, 130)) + fill("stone2", rect(588, 200, 98, 30))
    top = poly([(225, 490), (335, 285), (695, 285), (805, 490)])
    tiles = fill(roof + "2", top, 0)
    for row in range(4):
        y = 285 + row * 52
        for i in range(11):
            tiles += fill(roof + ("2" if (i + row) % 3 else "1"), rect(205 + i * 60 + (30 if row % 2 else 0), y - 16, 60, 70, 26), 3)
    art += inside(top, tiles, 5)
    door = "M470 800V640a50 50 0 0 1 100 0V800z"
    art += inside(door, fill(ramp + "2", door, 0) + ink("M503 580V800M537 580V800", 3) + fill("gold0", ring(520, 640, 24), 3), 5) + dot(553, 715, 7) + fill("stone1", rect(445, 796, 150, 22))
    for x in (320, 620):
        art += fill("brown2", rect(x - 8, 572, 106, 116)) + fill("sky0", rect(x, 580, 90, 100), 3) + fill("gold0", rect(x, 580, 45, 50), 3) + fill("gold0", rect(x + 45, 630, 45, 50), 3)
        art += fill(ramp + "2", rect(x - 38, 572, 28, 116)) + fill(ramp + "2", rect(x + 100, 572, 28, 116))
        art += "".join(daisy(x + dx, 696, 25, dx, ramp, rng) for dx in (-6, 45, 96)) + fill("brown1", rect(x - 20, 708, 130, 30))
    art += "".join(leaf(x, y, 58, 0.3, t, "green1") for x, y, t in ((455, 800, -100), (440, 740, -60), (455, 690, -110), (440, 630, -60), (470, 585, -30), (530, 566, 0), (585, 600, 60), (598, 660, 100), (590, 720, 70)))
    art += "".join(blossom(x, y, 27, x, ramp, rng) for x, y in ((445, 765), (450, 705), (446, 645), (470, 590), (520, 560), (575, 582), (594, 640), (592, 700)))
    art += hill("green1", [830, 800, 805, 790])
    path = smooth([(462, 815), (578, 815), (600, 900), (700, 1010), (820, 1230), (330, 1230), (410, 1020), (470, 900)], True, 7)
    stones = fill("cream1", path, 0)
    for y, count, w in ((850, 2, 50), (905, 2, 66), (965, 3, 74), (1040, 3, 96), (1125, 4, 104)):
        for i in range(count):
            stones += lit("stone1" if (i + count) % 2 else "cream2", ring(530 + (i - (count - 1) / 2) * w * 1.25 + (y - 850) * 0.12, y, w * 0.5, w * 0.3), -4, -5, line=3)
    art += inside(path, stones)
    for side in (0, 1):
        posts = range(-10, 350, 72) if not side else range(690, 1010, 72)
        art += fill("cream0", rect(-20 if not side else 680, 885, 380 if not side else 340, 22), 3.5)
        art += "".join(fill("cream0", poly([(x, 960), (x, 850), (x + 21, 822), (x + 42, 850), (x + 42, 960)]), 3.5) for x in posts)
    front = [(60, 1010, "daisy", "cream"), (185, 1050, "poppy", ramp), (315, 985, "daisy", "gold"), (85, 1130, "dahlia", "violet"), (260, 1150, "daisy", "cream"),
             (760, 1000, "daisy", "gold"), (935, 1000, "poppy", ramp), (880, 1110, "daisy", "cream"), (965, 1160, "dahlia", "violet")]
    for x, y, _, _ in front:
        art += stem([(x, y), (x + 6, y + 120)], 9) + leaf(x, y + 95, 85, 0.22, -150, "lime2") + leaf(x, y + 95, 85, 0.22, -30, "green1")
    return art + "".join(FLOWERS[f](x, y, 66, x, r, rng) for x, y, f, r in front)


def butterflies(seed, ramp, flower, flower_ramp, back):
    rng = Random(seed)
    art = sky(back + "0", (back + "1", 420), (back + "0", 780))
    for i, (x, turn) in enumerate(((40, -75), (180, -100), (330, -84), (640, -98), (800, -80), (960, -105))):
        art += leaf(x, 1240, 470 + (i % 3) * 60, 0.12, turn, ("green1", "lime2", "green2")[i % 3], 0.06, 3)
    spots = [(190, 890, 175), (500, 1010, 205), (815, 880, 180), (30, 1110, 130), (985, 1110, 130)]
    art += "".join(stem([(x, y), (x + (500 - x) * 0.1, 1240)], 13) for x, y, _ in spots)
    art += "".join(FLOWERS[flower](x, y, r, x, flower_ramp if i % 2 else (flower_ramp if flower == "sunflower" else ramp), rng) for i, (x, y, r) in enumerate(spots))
    return art + butterfly(900, 610, 92, 24, flower_ramp, "cream0") + butterfly(120, 130, 88, -28, "teal" if ramp != "teal" else "orange", "cream0") + butterfly(490, 480, 340, -9, ramp)


def kois(seed, ramp, other):
    Random(seed)
    art = fill("teal1", rect(-20, -20, 1040, 1240), 0)
    for x, y, r in ((230, 250, 330), (800, 760, 380), (120, 1080, 280)):
        for k, shade in ((1, "teal0"), (0.72, "teal1"), (0.45, "teal0")):
            art += fill(shade, ring(x, y, r * k, r * k * 0.82), 3)

    def koi(x, y, size, turn, base, patch):
        at = lambda pts: place(pts, x, y, size, turn)
        body = smooth(at([(-1, 0), (-0.86, -0.17), (-0.5, -0.27), (0, -0.25), (0.5, -0.12), (0.8, -0.04), (0.8, 0.04), (0.5, 0.12), (0, 0.25), (-0.5, 0.27), (-0.86, 0.17)]))
        fins = fill(base + "1", smooth(at([(-0.45, -0.2), (-0.35, -0.62), (0.02, -0.5), (-0.1, -0.2)]))) + fill(base + "1", smooth(at([(-0.45, 0.2), (-0.35, 0.62), (0.02, 0.5), (-0.1, 0.2)])))
        tail = fill(base + "1", smooth(at([(0.7, 0), (1.0, -0.36), (1.4, -0.42), (1.18, -0.05), (1.45, 0.3), (1.02, 0.3)])))
        lines = "".join(ink(poly(at([a, b]))[:-1], 2.5) for a, b in (((0.8, 0), (1.25, -0.28)), ((0.82, 0.02), (1.25, 0.2)), ((-0.35, -0.3), (-0.2, -0.5)), ((-0.35, 0.3), (-0.2, 0.5))))
        marks = fill(patch, smooth(at([(-0.95, -0.2), (-0.6, -0.4), (-0.42, -0.05), (-0.6, 0.12), (-0.8, 0.05)])), 3) + fill(patch, smooth(at([(-0.2, -0.4), (0.2, -0.3), (0.16, 0.06), (-0.12, 0.12), (-0.3, -0.05)])), 3) + fill(patch, smooth(at([(0.38, -0.02), (0.6, -0.2), (0.72, 0.1), (0.5, 0.2)])), 3) + fill(patch, smooth(at([(-0.35, 0.14), (-0.1, 0.18), (0.0, 0.4), (-0.35, 0.4)])), 3)
        scales = "".join(ink(smooth(at([(a, b - 0.05), (a + 0.06, b), (a, b + 0.05)]), False), 2.5) for a, b in ((-0.3, 0), (-0.05, 0.16), (0.25, 0.05), (0.28, -0.08), (0.1, 0.2)))
        return fins + tail + lines + inside(body, fill(base + "0", body, 0) + marks + scales, 5) + "".join(dot(*p, size * 0.028) for p in at([(-0.82, -0.13), (-0.82, 0.13)]))

    def pad(x, y, r, turn, colour):
        edge = place([(0, 0)] + [(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in range(18, 343, 27)], x, y, r, turn)
        d = f"M{n(edge[0][0])} {n(edge[0][1])}L" + smooth(edge[1:], False)[1:] + "z"
        inner = smooth(place([(math.cos(math.radians(a)) * 0.68, math.sin(math.radians(a)) * 0.68) for a in range(0, 360, 40)], x, y, r, turn))
        veins = "".join(ink(poly([(x, y), place([(0.92, 0)], x, y, r, turn + a)[0]])[:-1], 2.5) for a in range(50, 340, 48))
        return inside(d, fill(darker(colour), d, 0) + fill(colour, inner, 3) + veins)

    art += koi(420, 330, 270, 28, "cream", other + "2") + koi(590, 690, 300, 158, ramp, ramp + "2") + koi(330, 960, 240, -18, "cream", ramp + "2")
    for spec in ((130, 120, 150, 30, "green1"), (870, 170, 175, 160, "lime2"), (930, 430, 120, 100, "green1"), (100, 600, 140, 10, "lime2"), (850, 1050, 190, 220, "green1"), (600, 1130, 120, 280, "lime2"), (60, 1150, 130, 300, "green1")):
        art += pad(*spec)
    for x, y, r in ((860, 150, 120), (850, 1030, 135), (100, 580, 88)):
        art += pointed(9, x, y, 0, r, r * 0.2, 0, ["pink2"], 0.8) + pointed(8, x, y - r * 0.08, 0, r * 0.76, r * 0.18, 20, ["pink1"], 0.8) + pointed(6, x, y - r * 0.14, 0, r * 0.48, r * 0.14, 0, ["pink0"], 0.8) + fill("gold1", ring(x, y - r * 0.14, r * 0.14), 3)
    return art


BIRDS = {
    "kingfisher": ("blue2", "sky2", "orange1", "blue3", 1.0),
    "robin": ("brown1", "brown2", "orange2", "brown3", 0.42),
    "bluetit": ("sky2", "blue2", "gold1", "blue3", 0.4),
    "cardinal": ("red2", "red3", "red1", "gold2", 0.5),
    "goldfinch": ("gold1", "stone3", "cream1", "orange1", 0.4),
}


def bird(x, y, size, kind) -> str:
    """Perched and facing left, feet at x, y."""
    back, wing, chest, tip, beak = BIRDS[kind]
    at = lambda pts: place(pts, x, y, size)
    tail = fill(wing, smooth(at([(0.42, -0.32), (1.1, 0.35), (1.0, 0.48), (0.86, 0.46), (0.3, -0.12)]), True, 7)) + ink(smooth(at([(0.45, -0.2), (0.75, 0.15), (0.96, 0.42)]), False), 3)
    body = smooth(at([(-0.62, -1.0), (-0.45, -1.28), (-0.12, -1.34), (0.16, -1.16), (0.26, -0.88), (0.5, -0.55), (0.5, -0.2), (0.22, 0.02), (-0.14, 0.04), (-0.46, -0.16), (-0.58, -0.5), (-0.5, -0.8)]))
    front = smooth(at([(-0.9, -0.92), (-0.4, -0.98), (-0.2, -0.86), (-0.1, -0.55), (0.02, -0.25), (0.2, 0.2), (-0.8, 0.2)]))
    belly = smooth(at([(-0.45, -0.3), (-0.1, -0.35), (0.12, -0.1), (0.3, 0.2), (-0.5, 0.2)]))
    cheek = smooth(at([(-0.42, -0.98), (-0.2, -1.06), (0.02, -0.94), (0.0, -0.8), (-0.24, -0.8)]))
    marks = fill(back, body, 0) + fill(chest, front, 3) + fill("cream0", belly, 3) + fill("cream0", cheek, 3)
    if kind in ("bluetit", "goldfinch", "cardinal"):
        marks += fill(wing, smooth(at([(-0.75, -0.96), (-0.36, -0.99), (-0.02, -1.04), (0.1, -0.97), (-0.3, -0.9), (-0.7, -0.88)])), 3)
    legs = "".join(rope(poly(at([(a, -0.02), (a - 0.03, 0.12)]))[:-1], 6, "orange2") for a in (-0.08, 0.1))
    bill = fill("stone3" if kind != "cardinal" else "orange1", smooth(at([(-0.54, -1.09), (-0.6 - beak * 0.55, -1.02), (-0.54, -0.96)]), True, 14))
    feathers = smooth(at([(-0.08, -0.86), (0.18, -0.84), (0.42, -0.56), (0.72, -0.02), (0.42, -0.14), (0.1, -0.3), (-0.1, -0.56)]))
    plumes = fill(wing, feathers, 0) + fill(back, smooth(at([(-0.2, -0.9), (0.2, -0.95), (0.34, -0.66), (0.1, -0.52), (-0.2, -0.56)])), 3)
    for i in range(3):
        plumes += fill((tip, wing, tip)[i], smooth(at([(0.05 + i * 0.13, -0.5 + i * 0.05), (0.2 + i * 0.13, -0.5 + i * 0.05), (0.42 + i * 0.12, -0.1 + i * 0.04), (0.3 + i * 0.12, -0.1 + i * 0.04)])), 3)
    crest = fill(back, smooth(at([(-0.38, -1.24), (-0.06, -1.66), (0.12, -1.6), (0.06, -1.18)]), True, 8)) if kind == "cardinal" else ""
    return tail + legs + crest + bill + inside(body, marks, 5) + inside(feathers, plumes, 4) + eye(*at([(-0.32, -1.08)])[0], size * 0.062, "cream0")


def perched(seed, kind, ramp, back):
    rng = Random(seed)
    art = sky(back + "0", (back + "1", 300), (back + "0", 640), (back + "1", 980)) + fill("cream0", ring(700, 330, 230), 3.5) + fill("gold0", ring(700, 330, 180), 3)
    branch = smooth([(-40, 1010), (230, 900), (480, 880), (760, 800), (1050, 640)], False)
    twigs = [smooth([(200, 910), (240, 700), (160, 480), (190, 260)], False), smooth([(740, 800), (820, 960), (800, 1130)], False), smooth([(560, 860), (520, 1000), (560, 1120)], False), smooth([(870, 750), (900, 560), (850, 420)], False), smooth([(180, 560), (90, 440), (60, 300)], False)]
    art += "".join(rope(t, 16, "brown2") for t in twigs) + rope(branch, 40, "brown2") + ink(smooth([(20, 992), (240, 900), (420, 880)], False), 3) + ink(smooth([(600, 852), (780, 790), (930, 712)], False), 3)
    for x, y, t in ((230, 740, 10), (180, 520, 200), (165, 420, -20), (190, 270, -90), (820, 960, 160), (805, 1060, 20), (520, 1000, 190), (555, 1100, 30), (895, 600, 10), (870, 480, 200), (60, 330, -110), (100, 890, -100), (350, 880, 70), (960, 690, 60)):
        art += leaf(x, y, 125, 0.22, t, "green1" if x % 3 else "lime2", 0.08, 2)
    art += bird(520, 845, 380, kind)
    for x, y, r in ((130, 690, 84), (235, 370, 92), (70, 470, 62), (300, 1000, 92), (110, 1090, 100), (850, 1130, 82), (700, 1010, 78), (945, 870, 84), (850, 400, 76), (560, 1140, 58), (930, 560, 60)):
        art += blossom(x, y, r, rng.uniform(0, 72), ramp, rng)
    return art + bud(200, 235, 70, -80, ramp) + bud(830, 300, 62, -110, ramp)


# ---------------------------------------------------------------- places


def harbour(seed, sails, evening=False):
    rng = Random(seed)
    if evening:
        art = sky("violet1", ("pink1", 180), ("orange0", 340)) + fill("gold0", ring(760, 300, 95))
    else:
        art = sky("sky1", ("sky0", 330)) + fill("gold0", ring(790, 150, 78)) + cloud(250, 150, 250) + cloud(610, 230, 200)
    art += hill("green1", [430, 330, 360, 420, 330]) + hill("green2", [520, 440, 470, 400])
    colours = ["pink", "gold", "sky", "red", "cream", "teal", "orange"]
    rng.shuffle(colours)
    x = -10
    for i, ramp in enumerate(colours):
        w, h = 122 + (i * 37) % 40, 250 + (i * 71) % 120
        y = 720 - h
        art += fill(ramp + "1", rect(x, y, w, h)) + fill(ramp + "2", rect(x + w - 22, y, 22, h), 3)
        art += fill(("brown2", "red2", "blue3")[i % 3], poly([(x - 8, y), (x + w * 0.22, y - 74), (x + w * 0.78, y - 74), (x + w + 8, y)])) + fill("brown3", rect(x + w * 0.62, y - 108, 24, 54), 3)
        for row in range(int((h - 100) // 78)):
            for k in (0.12, 0.5):
                art += fill("gold0" if (row + i) % 2 else "sky0", rect(x + w * k, y + 22 + row * 78, w * 0.24, 48), 3) + ink(f"M{n(x + w * (k + 0.12))} {n(y + 22 + row * 78)}v48", 2.5)
        art += fill(ramp + "3", rect(x + w * 0.1, 640, w * 0.3, 82, 3), 3) + fill("cream0", poly([(x + w * 0.44, 640), (x + w * 0.84, 640), (x + w * 0.9, 668), (x + w * 0.4, 668)]), 3) + fill("sky0", rect(x + w * 0.46, 668, w * 0.36, 52), 3)
        x += w
    art += fill("stone1", rect(-20, 720, 1040, 56)) + "".join(ink(f"M{k * 90 - 20} 720v28M{k * 90 + 24} 748v28", 2.5) for k in range(12)) + ink("M-20 748H1020", 2.5)
    art += fill("teal1", rect(-20, 776, 1040, 460))
    for i, (cx, cy, w) in enumerate(((160, 830, 260), (640, 820, 300), (900, 900, 260), (90, 960, 240), (480, 1160, 420), (880, 1130, 320), (120, 1130, 260), (560, 930, 200))):
        art += fill("teal0" if i % 2 else "teal2", smooth([(cx - w / 2, cy), (cx - w / 6, cy - 17), (cx + w / 6, cy - 9), (cx + w / 2, cy), (cx + w / 6, cy + 15), (cx - w / 6, cy + 10)]), 3)

    def boat(x, y, s, hull, sail):
        h = poly([(x - 1.0 * s, y - 0.3 * s), (x + 1.08 * s, y - 0.36 * s), (x + 0.78 * s, y + 0.12 * s), (x - 0.72 * s, y + 0.12 * s)])
        art = rope(f"M{n(x)} {n(y - 0.3 * s)}V{n(y - 2.35 * s)}", 9, "brown2")
        main = poly([(x + 0.07 * s, y - 2.25 * s), (x + 0.98 * s, y - 0.56 * s), (x + 0.07 * s, y - 0.5 * s)])
        jib = poly([(x - 0.07 * s, y - 2.0 * s), (x - 0.86 * s, y - 0.52 * s), (x - 0.07 * s, y - 0.5 * s)])
        stripes = lambda d, a, b: inside(d, "".join(fill(a if i % 2 else b, rect(x - 2 * s, y - 2.4 * s + i * 0.4 * s, 4 * s, 0.4 * s), 3) for i in range(6)))
        art += stripes(main, sail + "2", "cream0") + stripes(jib, sail + "1", "cream1")
        art += fill(sail + "2", poly([(x, y - 2.35 * s), (x + 0.32 * s, y - 2.25 * s), (x, y - 2.14 * s)]), 3)
        return art + inside(h, fill(hull + "2", h, 0) + fill("cream0", rect(x - 2 * s, y - 0.4 * s, 4 * s, 0.2 * s), 3) + fill(hull + "3", rect(x - 2 * s, y - 0.02 * s, 4 * s, 0.4 * s), 3), 5) + "".join(fill("gold0", ring(x + k * s, y - 0.09 * s, 0.055 * s), 2.5) for k in (-0.35, 0, 0.35))

    art += boat(270, 1010, 155, "blue", sails[0]) + boat(735, 1085, 185, "red", sails[1])
    for gx, gy in ((130, 330), (420, 290), (880, 380)):
        art += fill("cream0", smooth([(gx - 52, gy - 16), (gx - 20, gy - 22), (gx, gy), (gx + 20, gy - 22), (gx + 52, gy - 16), (gx + 16, gy + 4), (gx, gy + 16), (gx - 16, gy + 4)], True, 8), 3)
    buoy = ring(480, 1100, 44)
    return art + inside(buoy, fill("red2", buoy, 0) + fill("cream0", rect(420, 1084, 130, 28), 3)) + fill("teal0", ring(480, 1140, 66, 13), 3)


def balloons(seed, first, fields):
    Random(seed)
    art = sky("sky1", ("sky0", 260), ("gold0", 520)) + cloud(170, 330, 230) + cloud(860, 420, 220) + cloud(610, 90, 180)
    art += hill("blue1", [690, 600, 660, 560, 680]) + hill("green1", [740, 690, 730, 680])
    left = [(-60, 780), (510, 745), (430, 1260), (-60, 1260)]
    right = [(510, 745), (1060, 790), (1060, 1260), (430, 1260)]
    for zone, focus, spread in ((left, (505, 745), range(-6, 3)), (right, (520, 745), range(-2, 8))):
        d = poly(zone)
        rows = fill("lime1", d, 0)
        for k in spread:
            a, b = focus[0] + k * 150, focus[0] + (k + 0.52) * 150
            rows += fill(fields + ("2" if k % 2 else "1"), poly([(focus[0] + k * 40, 740), (focus[0] + k * 40 + 21, 740), (b + (b - 500) * 0.9, 1260), (a + (a - 500) * 0.9, 1260)]), 3)
        art += inside(d, rows)
    art += tree(120, 800, 130, "green2") + tree(215, 790, 100, "green1") + tree(890, 805, 140, "green2") + tree(790, 790, 95, "green1")
    art += fill("cream1", rect(560, 712, 92, 66)) + fill("red2", poly([(546, 716), (582, 670), (630, 670), (666, 716)])) + fill("brown2", rect(596, 740, 22, 38), 3)

    def balloon(x, y, r, a, b, c):
        skin = smooth([(x, y - r), (x + r * 0.72, y - r * 0.68), (x + r * 0.96, y), (x + r * 0.68, y + r * 0.62), (x + r * 0.24, y + r * 1.18), (x - r * 0.24, y + r * 1.18), (x - r * 0.68, y + r * 0.62), (x - r * 0.96, y), (x - r * 0.72, y - r * 0.68)])
        gores = fill(a, skin, 0)
        for i, (k, colour) in enumerate(((0.99, a), (0.68, b), (0.34, c))):
            gores += fill(colour, smooth([(x, y - r), (x + r * k * 0.74, y - r * 0.68), (x + r * k, y), (x + r * k * 0.7, y + r * 0.62), (x + r * k * 0.24, y + r * 1.2), (x - r * k * 0.24, y + r * 1.2), (x - r * k * 0.7, y + r * 0.62), (x - r * k, y), (x - r * k * 0.74, y - r * 0.68)]), 3)
        belt = smooth([(x - r * 1.1, y - r * 0.12), (x, y + r * 0.06), (x + r * 1.1, y - r * 0.12), (x + r * 1.1, y + r * 0.14), (x, y + r * 0.34), (x - r * 1.1, y + r * 0.14)], True, 9)
        gores += fill("cream0", belt, 3) + "".join(pointed(4, x + k * r * 0.36, y + r * (0.17 - abs(k) * 0.045), 0, r * 0.12, r * 0.035, 45, [a], line=2.5) if r > 150 else "" for k in (-2, -1, 0, 1, 2))
        ropes = "".join(ink(f"M{n(x + s * r * 0.2)} {n(y + r * 1.14)}L{n(x + s * r * 0.15)} {n(y + r * 1.48)}", 3.5) for s in (-1, 1))
        car = rect(x - r * 0.19, y + r * 1.46, r * 0.38, r * 0.29, 6)
        return ropes + inside(skin, gores, 5) + inside(car, fill("brown1", car, 0) + fill("brown2", rect(x - r, y + r * 1.62, 2 * r, r * 0.07), 3)) + fill("brown2", rect(x - r * 0.23, y + r * 1.42, r * 0.46, r * 0.08, 4), 3)

    others = [r for r in ("teal", "violet", "orange", "blue", "pink") if r != first]
    return art + balloon(830, 200, 105, others[0] + "2", "cream1", others[0] + "1") + balloon(150, 560, 82, others[1] + "2", others[1] + "0", others[1] + "1") + balloon(440, 330, 245, first + "2", "gold1", first + "1")


def winter(seed, ramp):
    rng = Random(seed)
    art = sky("night2", ("night1", 280), ("night0", 520))
    art += fill("gold0", ring(790, 170, 82)) + fill("gold1", ring(765, 150, 18), 2.5) + fill("gold1", ring(815, 195, 23), 2.5)
    for x, y, r in ((130, 120, 26), (330, 70, 20), (540, 150, 26), (640, 60, 18), (930, 330, 22), (60, 330, 20), (420, 260, 18)):
        art += pointed(4, x, y, 0, r, r * 0.3, 0, ["gold0"], line=2.5)
    art += hill("sky1", [560, 430, 540, 400, 520]) + hill("sky0", [640, 590, 630, 560])

    def pine(x, y, s):
        art = fill("brown3", rect(x - s * 0.06, y - s * 0.1, s * 0.12, s * 0.16), 3)
        for i, (w, top, low) in enumerate(((0.44, 0.62, 0.05), (0.35, 0.86, 0.36), (0.25, 1.1, 0.68))):
            d = poly([(x, y - s * top), (x + s * w, y - s * low), (x + s * w * 0.45, y - s * (low + 0.045)), (x, y - s * (low - 0.03)), (x - s * w * 0.45, y - s * (low + 0.045)), (x - s * w, y - s * low)])
            snow = smooth([(x, y - s * (top + 0.03)), (x + s * w * 0.62, y - s * (low + 0.2)), (x + s * w * 0.28, y - s * (low + 0.24)), (x, y - s * (low + 0.17)), (x - s * w * 0.3, y - s * (low + 0.25)), (x - s * w * 0.62, y - s * (low + 0.2))], True, 8)
            art += inside(d, fill("green3", d, 0) + fill("green2", rect(x - s, y - s * 2, s * 0.98, s * 3), 3)) + fill("cream0", snow, 3)
        return art

    art += pine(80, 700, 300) + pine(930, 690, 330) + pine(520, 610, 200)

    def house(x, y, w, h, wall):
        art = fill(wall + "2", rect(x, y - h, w, h)) + fill(wall + "3", rect(x + w * 0.86, y - h, w * 0.14, h), 3)
        art += fill("stone2", rect(x + w * 0.68, y - h - w * 0.5, w * 0.14, w * 0.3)) + fill("cream0", rect(x + w * 0.65, y - h - w * 0.55, w * 0.2, w * 0.08, 5), 3)
        roof = smooth([(x - w * 0.1, y - h + 12), (x + w * 0.5, y - h - w * 0.5), (x + w * 1.1, y - h + 12), (x + w * 0.88, y - h + 22), (x + w * 0.7, y - h + 2), (x + w * 0.5, y - h + 22), (x + w * 0.28, y - h + 2), (x + w * 0.1, y - h + 24)], True, 14)
        art += lit("cream0", roof, -10, -12, "sky1")
        door = rect(x + w * 0.38, y - h * 0.46, w * 0.22, h * 0.46, 4)
        art += fill("brown2", door) + fill("green2", ring(x + w * 0.49, y - h * 0.3, w * 0.075), 3) + fill("red2", ring(x + w * 0.49, y - h * 0.3, w * 0.034), 2.5)
        for k in (0.08, 0.64):
            wx, wy, ww = x + w * k, y - h * 0.66, w * 0.2
            art += fill("gold1", rect(wx, wy, ww, ww * 1.2), 3.5) + ink(f"M{n(wx + ww / 2)} {n(wy)}v{n(ww * 1.2)}M{n(wx)} {n(wy + ww * 0.6)}h{n(ww)}", 3) + fill("cream0", rect(wx - 6, wy + ww * 1.2 - 3, ww + 12, 14, 6), 3)
        return art + fill("gold1", ring(x + w * 0.5, y - h * 0.98, w * 0.07), 3)

    art += house(210, 760, 210, 170, "blue") + house(610, 740, 220, 180, "teal") + fill("sky0", smooth([(-60, 780), (300, 740), (700, 770), (1060, 720), (1060, 1260), (-60, 1260)], True, 7))
    art += house(360, 910, 280, 220, ramp)
    art += fill("cream0", smooth([(-60, 900), (280, 930), (640, 880), (1060, 930), (1060, 1260), (-60, 1260)], True, 7)) + fill("sky1", smooth([(480, 905), (560, 905), (600, 1000), (520, 1090), (640, 1230), (380, 1230), (400, 1090), (500, 1000)], True, 7), 3)
    art += pine(870, 1060, 330) + pine(110, 1010, 260)
    # snowman
    art += lit("cream0", ring(720, 1090, 92, 84), -12, -10, "sky1") + lit("cream0", ring(720, 970, 64, 60), -9, -8, "sky1")
    art += fill(ramp + "2", smooth([(660, 1005), (720, 1030), (782, 1005), (780, 1036), (720, 1058), (662, 1036)], True, 8)) + fill(ramp + "1", poly([(745, 1035), (785, 1030), (795, 1120), (757, 1124)]))
    art += dot(700, 955, 7) + dot(740, 955, 7) + fill("orange2", poly([(720, 968), (672, 980), (720, 984)]), 3) + ink("M700 998q20 14 40 0", 3.5) + dot(720, 1085, 6) + dot(720, 1118, 6)
    art += fill("night2", rect(676, 910, 88, 18, 6)) + fill("night2", rect(690, 846, 60, 68, 6)) + fill(ramp + "2", rect(690, 890, 60, 20), 3)
    # presents
    for x, y, w, c, r in ((180, 1100, 130, "red", "gold1"), (300, 1130, 100, "green", "red1"), (235, 1040, 86, "blue", "cream0")):
        art += fill(c + "2", rect(x - w / 2, y - w * 0.7, w, w * 0.7)) + fill(r, rect(x - w * 0.09, y - w * 0.7, w * 0.18, w * 0.7), 3) + "".join(fill(r, smooth(place([(0, 0), (0.6, -0.4), (1, -0.1), (0.6, 0.15)], x, y - w * 0.7, w * 0.36, a)), 3) for a in (-20, -115))
    return art + "".join(glint(rng.uniform(20, 980), rng.uniform(20, 760), rng.uniform(4, 8)) for _ in range(34))


def mushrooms(seed, ramp, creature):
    rng = Random(seed)
    art = fill("green0", rect(-20, -20, 1040, 1240), 0) + fill("lime0", ring(520, 380, 360, 420), 3) + fill("cream0", ring(530, 340, 210, 260), 3)
    for x, w, c in ((40, 120, "brown2"), (215, 74, "brown1"), (330, 46, "brown1"), (720, 54, "brown1"), (835, 90, "brown2"), (965, 130, "brown2")):
        trunk = poly([(x - w * 0.4, -20), (x + w * 0.4, -20), (x + w * 0.6, 900), (x - w * 0.6, 900)])
        art += inside(trunk, fill(c, trunk, 0) + fill(darker(c), poly([(x + w * 0.14, -20), (x + w, -20), (x + w, 900), (x + w * 0.24, 900)]), 3) + "".join(ink(f"M{n(x - w * 0.2)} {y}q14 40 0 80", 2.5) for y in range(60, 800, 190)))
    for x, y, t in ((-20, 70, 20), (90, 20, 50), (240, -10, 80), (400, -10, 105), (620, -10, 75), (780, -10, 100), (930, 20, 130), (1020, 90, 160), (1020, 230, 175), (-20, 220, 5)):
        art += leaf(x, y, 200, 0.24, t, ("orange1", "gold1", "lime1")[(x + y) % 3], 0.08, 3)
    art += hill("green1", [790, 740, 770, 740]) + hill("green2", [900, 860, 880, 850])
    for x, s, t in ((60, 1, -70), (150, 1, -95), (940, 1, -110), (860, 1, -85)):
        art += palm_leaf(x, 1010, 330, t, "green1", 8)

    def mushroom(x, y, s, cap):
        stalk = smooth([(x - s * 0.17, y - s * 0.75), (x - s * 0.16, y - s * 0.35), (x - s * 0.25, y), (x + s * 0.25, y), (x + s * 0.16, y - s * 0.35), (x + s * 0.17, y - s * 0.75)], True, 7)
        dome = smooth([(x - s * 0.62, y - s * 0.68), (x - s * 0.44, y - s * 1.1), (x, y - s * 1.3), (x + s * 0.44, y - s * 1.1), (x + s * 0.62, y - s * 0.68), (x, y - s * 0.6)], True, 6)
        gill = ring(x, y - s * 0.68, s * 0.5, s * 0.115)
        spots = "".join(fill("cream0", ring(x + dx * s, y - dy * s, r * s, r * s * 0.85), 3) for dx, dy, r in ((-0.3, 0.92, 0.1), (0.02, 1.1, 0.12), (0.32, 0.95, 0.09), (0.06, 0.82, 0.075), (-0.14, 0.76, 0.05)))
        art = lit("cream1", stalk, -s * 0.08, 0) + lit(cap + "2", dome, -s * 0.07, -s * 0.06) + inside(dome, spots)
        art += fill("cream2", gill) + "".join(ink(f"M{n(x)} {n(y - s * 0.78)}L{n(x + k * s * 0.1)} {n(y - s * 0.575)}", 2.5) for k in range(-4, 5))
        skirt = smooth([(x - s * 0.2, y - s * 0.5), (x, y - s * 0.54), (x + s * 0.2, y - s * 0.5), (x + s * 0.26, y - s * 0.39), (x, y - s * 0.35), (x - s * 0.26, y - s * 0.39)], True, 8)
        return art + fill("cream0", skirt, 3.5)

    art += mushroom(690, 1040, 330, ramp) + mushroom(880, 1100, 200, ramp) + mushroom(490, 1110, 190, "orange" if ramp != "orange" else "red")
    if creature == "hedgehog":
        x, y = 265, 1060
        art += pointed(25, x, y - 95, 70, 175, 22, 180, ["brown3", "brown2"]) + lit("brown2", ring(x, y - 85, 122, 104), -14, -10)
        art += "".join(ink(f"M{n(x + dx)} {n(y + dy)}l12 -24", 3.5) for dx, dy in ((-50, -110), (0, -140), (50, -110), (-20, -80), (35, -70), (80, -80), (-70, -60)))
        face = smooth([(x - 60, y - 118), (x + 10, y - 60), (x + 5, y + 6), (x - 90, y + 14), (x - 190, y - 22), (x - 184, y - 44)], True, 7)
        art += fill("cream1", face) + dot(x - 186, y - 34, 15) + dot(x - 82, y - 52, 12) + glint(x - 86, y - 57, 4) + fill("brown1", ring(x - 28, y - 84, 22), 3.5) + ink(smooth([(x - 168, y - 8), (x - 140, y + 0), (x - 116, y - 12)], False), 3.5)
        art += "".join(fill("cream2", ring(x + dx, y + 16, 30, 16), 3.5) for dx in (-64, 56))
    else:
        x, y = 260, 1085
        shell = ring(x + 30, y - 120, 135)
        art += lit("cream2", smooth([(x - 190, y - 60), (x - 175, y - 190), (x - 130, y - 200), (x - 108, y - 60), (x - 40, y - 20), (x + 200, y - 6), (x + 225, y + 14), (x - 130, y + 14)], True, 7), -8, -8)
        art += "".join(rope(poly([(x - 155, y - 190), (x - 155 + dx, y - 268)])[:-1], 7, "cream2") + dot(x - 155 + dx, y - 272, 12) for dx in (-34, 26)) + dot(x - 158, y - 140, 9) + ink(f"M{x - 186} {y - 96}q18 12 36 0", 3.5)
        art += fill(ramp + "2", shell, 5) + "".join(fill(c, ring(x + 30 - k * 0.12, y - 120 + k * 0.1, 135 - k), 3.5) for k, c in ((34, "gold1"), (62, ramp + "1"), (90, "gold2"), (113, ramp + "3")))
    for fx, fy in ((90, 1130), (400, 1160), (600, 1150), (780, 1165), (960, 1150)):
        art += stem([(fx, fy), (fx, fy + 80)], 7) + daisy(fx, fy, 44, fx, "violet" if fx % 200 else "cream", rng)
    return art


# --------------------------------------------------------------- indoors


def cat_window(seed, coat, curtain):
    rng = Random(seed)
    art = window(rng, curtain) + planks(-20, 800, 1040, 90, 1, "cream2", rng=rng) + fill("cream2", rect(-20, 880, 1040, 340), 0)
    for i in range(5):
        art += fill("cream1", rect(10 + i * 200, 915, 178, 270, 4), 3.5) + fill("cream2", rect(34 + i * 200, 940, 130, 230, 4), 3)
    cushion = smooth([(170, 830), (260, 772), (500, 790), (760, 772), (850, 830), (820, 900), (760, 918), (500, 905), (250, 918), (195, 900)], True, 7)
    stripes = fill(curtain + "1", cushion, 0) + "".join(fill(("gold1", curtain + "2")[i % 2], rect(180 + i * 92, 740, 40, 200), 3) for i in range(8))
    art += inside(cushion, stripes, 5)
    # the cat, curled up and awake
    tail = smooth([(690, 800), (830, 760), (850, 650), (780, 600)], False)
    art += rope(tail, 52, coat + "1") + rope(smooth([(842, 690), (838, 640), (780, 600)], False), 52, coat + "2", 0) + ink(smooth([(862, 712), (842, 700), (818, 708)], False), 3)
    body = smooth([(300, 830), (290, 660), (400, 540), (560, 520), (710, 600), (760, 740), (720, 835), (500, 850)], True, 6.5)
    coat_art = fill(coat + "1", body, 0) + fill("cream0", smooth([(300, 700), (400, 650), (440, 760), (400, 870), (280, 870)]), 3)
    for i in range(5):
        x = 500 + i * 58
        coat_art += fill(coat + "2", smooth([(x, 490), (x + 30, 500), (x + 40, 600 + i * 8), (x + 26, 670 + i * 8), (x + 10, 590 + i * 8)], True, 7), 3)
    art += inside(body, coat_art, 5) + lit(coat + "1", smooth([(590, 840), (600, 740), (690, 715), (745, 770), (735, 846)], True, 6), -9, -9)
    for x in (330, 420):
        art += lit("cream0", smooth([(x, 846), (x - 6, 800), (x + 50, 790), (x + 88, 812), (x + 84, 848)], True, 6), -6, -6, "cream2")
    head = smooth([(250, 520), (262, 430), (345, 385), (440, 398), (500, 470), (490, 570), (410, 635), (320, 630), (262, 585)], True, 6.2)
    for pts, inner in (([(262, 460), (240, 310), (262, 300), (365, 392)], [(276, 420), (264, 344), (325, 392)]), ([(400, 390), (492, 296), (512, 306), (502, 480)], [(436, 392), (488, 338), (488, 430)])):
        art += fill(coat + "1", smooth(pts, True, 10)) + fill("pink1", poly(inner), 3)
    face = fill(coat + "1", head, 0) + "".join(fill(coat + "2", smooth(p, True, 7), 3) for p in ([(352, 370), (376, 370), (372, 440), (362, 452)], [(310, 380), (330, 376), (340, 428), (330, 436)], [(398, 380), (418, 384), (396, 440), (388, 430)], [(230, 520), (290, 530), (286, 546), (236, 548)], [(520, 520), (450, 540), (456, 556), (520, 552)]))
    face += fill("cream0", smooth([(310, 570), (340, 530), (366, 560), (396, 530), (430, 570), (420, 640), (320, 640)], True, 7), 3)
    art += inside(head, face, 5)
    for x in (312, 424):
        d = smooth([(x - 30, 506), (x, 484), (x + 30, 506), (x, 524)], True, 6)
        art += inside(d, fill("lime1", d, 0) + f'<ellipse cx="{x}" cy="504" rx="8" ry="20" fill="{INK}"/>' + glint(x - 8, 496, 5))
    art += fill("pink2", smooth([(352, 552), (382, 552), (367, 572)], True, 9), 3) + ink("M367 572v14M367 586q-16 16 -32 2M367 586q16 16 32 2", 3.5) + ink("M300 580l-90 -14M300 594l-88 12M436 580l90 -14M436 594l88 12", 2.5)
    # plants and books on the sill
    for k in range(7):
        art += leaf(905, 700, 190 - abs(k - 3) * 16, 0.17, -160 + k * 23, "green1" if k % 2 else "lime2", 0.06, 2)
    art += terracotta(905, 832, 140, "blue1") + book(20, 850, 190, 34, "red2") + book(34, 818, 160, 34, "teal2") + fruit(110, 780, 42, "orange1", rng)
    rug = ring(500, 1230, 470, 120)
    art += fill(curtain + "2", rug) + fill("gold1", ring(500, 1235, 390, 92), 3) + fill(curtain + "1", ring(500, 1240, 300, 62), 3)
    yarn = ring(215, 1090, 76)
    art += rope(smooth([(270, 1140), (380, 1155), (420, 1110), (520, 1150)], False), 6, "pink2") + inside(yarn, fill("pink2", yarn, 0) + fill("pink1", smooth([(120, 1050), (215, 1040), (300, 1100), (290, 1040), (200, 990)], True, 6), 3) + "".join(ink(smooth([(140, 1090 + k), (215, 1060 + k), (292, 1100 + k)], False), 3) for k in (0, 26, 52)), 5)
    return art


def tea_table(seed, ramp, cloth):
    rng = Random(seed)
    art = wallpaper(rng, {"blue": "sky", "pink": "pink", "green": "green", "violet": "violet"}.get(cloth, "cream"))
    art += inside(rect(-20, 760, 1040, 460), gingham(-20, 760, 1040, 460, 116, cloth), 5) + fill(cloth + "2", rect(-20, 744, 1040, 22))
    # cake stand with cakes
    art += fill("cream1", poly([(690, 760), (730, 760), (750, 900), (670, 900)])) + fill("cream1", ring(710, 905, 100, 26)) + lit("cream0", ring(710, 745, 215, 46), 0, -12)
    for x, y, icing in ((590, 700, "pink1"), (710, 712, "teal1"), (830, 700, "violet1"), (650, 596, "gold1"), (772, 596, "pink1")):
        case = poly([(x - 48, y - 40), (x + 48, y - 40), (x + 36, y + 24), (x - 36, y + 24)])
        art += inside(case, fill("orange0", case, 0) + "".join(fill("orange1", poly([(x - 40 + k * 24, y - 50), (x - 28 + k * 24, y - 50), (x - 24 + k * 19, y + 30), (x - 32 + k * 19, y + 30)]), 2.5) for k in range(4)), 4)
        art += lit(icing, smooth([(x - 58, y - 34), (x - 50, y - 70), (x - 18, y - 84), (x + 4, y - 108), (x + 22, y - 82), (x + 52, y - 68), (x + 58, y - 34), (x, y - 26)], True, 6), -7, -6) + fill("red2", ring(x + 3, y - 108, 17), 3)
    # teapot
    x, y = 290, 850
    pot = smooth([(x - 175, y - 120), (x - 130, y - 232), (x, y - 268), (x + 130, y - 232), (x + 175, y - 120), (x + 120, y - 16), (x, y), (x - 120, y - 16)], True, 6.2)
    art += rope(smooth([(x - 148, y - 210), (x - 262, y - 220), (x - 262, y - 90), (x - 150, y - 70)], False), 28, ramp + "1")
    art += fill(ramp + "1", smooth([(x + 140, y - 60), (x + 222, y - 130), (x + 236, y - 246), (x + 276, y - 246), (x + 268, y - 110), (x + 160, y + 0)], True, 7))
    deco = fill(ramp + "1", pot, 0) + fill(ramp + "2", smooth([(x + 90, y - 300), (x + 230, y - 260), (x + 230, y + 30), (x + 40, y + 30), (x + 118, y - 110)], True, 6), 3) + fill("cream0", smooth([(x - 220, y - 210), (x, y - 190), (x + 220, y - 210), (x + 220, y - 186), (x, y - 164), (x - 220, y - 186)], True, 9), 3)
    deco += leaf(x - 50, y - 70, 80, 0.26, 160, "green1") + leaf(x - 20, y - 80, 95, 0.24, 20, "green1") + rose(x - 34, y - 92, 62, 0, "pink" if ramp != "pink" else "red", rng)
    lid = smooth([(x - 98, y - 236), (x - 60, y - 292), (x, y - 306), (x + 60, y - 292), (x + 98, y - 236), (x, y - 222)], True, 6.4)
    art += inside(pot, deco, 5) + lit(ramp + "1", lid, -12, -8) + fill("gold1", ring(x, y - 322, 24))
    # front of the table
    art += cup(215, 1090, 200, ramp, "orange1") + "".join(ink(smooth([(215 + k, 940), (203 + k, 905), (227 + k, 880), (215 + k, 845)], False), 4) for k in (-28, 28))
    plate = ring(620, 1070, 240, 78)
    art += lit("cream0", plate, 0, -14) + fill("cream1", ring(620, 1058, 180, 52), 3)
    art += fill("cream1", poly([(520, 1056), (740, 1022), (742, 906), (522, 938)])) + fill("red1", poly([(520, 1008), (741, 974), (741, 954), (521, 988)]), 3) + fill("brown1", poly([(520, 1056), (740, 1022), (740, 1006), (520, 1040)]), 3)
    art += lit("pink1", smooth([(508, 940), (560, 876), (690, 852), (756, 904), (735, 930), (690, 922), (660, 944), (610, 934), (570, 962), (530, 952)], True, 6.5), -8, -8) + strawberry(650, 846, 40, 14)
    for mx, my, c in ((880, 1010, "teal"), (900, 1100, "violet"), (820, 1140, "gold")):
        art += fill(c + "1", smooth([(mx - 62, my + 8), (mx - 48, my - 26), (mx, my - 36), (mx + 48, my - 26), (mx + 62, my + 8)], True, 6)) + fill("cream0", rect(mx - 56, my, 112, 17, 8), 3) + fill(c + "2", smooth([(mx - 62, my + 14), (mx + 62, my + 14), (mx + 46, my + 42), (mx, my + 48), (mx - 46, my + 42)], True, 6))
    return art + rope("M430 1165L545 1118", 9, "stone1") + lit("stone1", smooth(place([(-1, 0), (-0.4, -0.55), (0.7, -0.45), (1, 0), (0.7, 0.45), (-0.4, 0.55)], 392, 1180, 48, -22)), -4, -5)


def cactus_shelf(seed, wall, pots):
    rng = Random(seed)
    art = "".join(fill(wall + ("0" if (r + c) % 2 else "1"), rect(-20 + c * 174, -20 + r * 174, 174, 174, 0), 3) for r in range(7) for c in range(6))
    for y in (420, 800, 1170):
        art += fill("brown1", rect(-20, y, 1040, 40)) + fill("brown2", rect(-20, y + 40, 1040, 16), 3)

    def pot(x, y, w, ramp, style):
        h = w * 0.8
        d = smooth([(x - w * 0.46, y - h), (x + w * 0.46, y - h), (x + w * 0.42, y - h * 0.3), (x + w * 0.28, y), (x - w * 0.28, y), (x - w * 0.42, y - h * 0.3)], True, 9)
        art = fill(ramp + "1", d, 0)
        if style == 0:
            zig = lambda top: poly([(x - w * 0.6 + i * w * 0.15, y - h * (top + (0.13 if i % 2 else 0))) for i in range(9)] + [(x + w * 0.6 - i * w * 0.15, y - h * (top - 0.2 + (0.13 if i % 2 else 0))) for i in range(9)])
            art += fill("cream0", zig(0.62), 3)
        elif style == 1:
            art += "".join(fill(ramp + "2", rect(x - w * 0.6, y - h * k, w * 1.2, h * 0.17), 3) for k in (0.88, 0.52, 0.18))
        else:
            art += "".join(fill("cream0", ring(x + (i - 2 + (j % 2) * 0.5) * w * 0.24, y - h * (0.74 - j * 0.28), w * 0.065), 3) for i in range(5) for j in range(3))
        return inside(d, art, 4.5) + fill(ramp + "2", rect(x - w * 0.5, y - h * 1.08, w, h * 0.16, 7)) + fill("brown3", ring(x, y - h * 1.08, w * 0.42, h * 0.05), 3)

    def spines(points):
        return "".join(ink(f"M{n(x - 7)} {n(y - 7)}l14 14M{n(x + 7)} {n(y - 7)}l-14 14", 2.5) for x, y in points)

    def column(x, y, w, h):
        d = smooth([(x - w / 2, y), (x - w / 2, y - h * 0.8), (x, y - h), (x + w / 2, y - h * 0.8), (x + w / 2, y)], True, 7)
        return inside(d, "".join(fill(("green2", "green1")[i % 2], rect(x - w / 2 + i * w / 5, y - h * 1.2, w / 5, h * 1.4), 3) for i in range(5)))

    def saguaro(x, y):
        return rope(smooth([(x, y - 95), (x - 80, y - 100), (x - 84, y - 180)], False), 38, "green1") + rope(smooth([(x, y - 60), (x + 78, y - 70), (x + 82, y - 135)], False), 34, "green1") + column(x, y, 82, 250) + daisy(x, y - 250, 34, 0, "pink", rng)

    def round_cactus(x, y):
        d = ring(x, y - 82, 98, 92)
        ribs = "".join(fill(("green1", "green2", "green1")[i], ring(x, y - 82, w, 94), 3) for i, w in enumerate((98, 62, 24)))
        return inside(d, ribs, 4.5) + spines([(x - 78, y - 80), (x - 42, y - 120), (x - 42, y - 50), (x + 42, y - 120), (x + 42, y - 50), (x + 78, y - 80)]) + "".join(blossom(x + dx, y - 168 - dy, 36, dx, "red", rng) for dx, dy in ((-36, 0), (36, 2), (0, 18)))

    def aloe(x, y):
        art = ""
        for turn, long in ((-160, 150), (-20, 150), (-138, 190), (-42, 190), (-112, 215), (-68, 215), (-90, 235)):
            art += leaf(x, y + 6, long, 0.13, turn, "teal1", 0.03)
        return art

    def paddles(x, y):
        art = ""
        for px, py, r, t in ((x - 70, y - 215, 56, -24), (x + 72, y - 205, 58, 26), (x, y - 100, 84, 0), (x + 6, y - 235, 52, 4)):
            d = smooth(place([(0, 1.1), (-0.72, 0.5), (-0.74, -0.45), (0, -1), (0.74, -0.45), (0.72, 0.5)], px, py, r, t))
            art += lit("lime2", d, -8, -7) + spines(place([(-0.32, -0.3), (0.32, -0.3), (0, 0.15), (-0.3, 0.55), (0.3, 0.55)], px, py, r, t))
        return art + "".join(fill("pink2", ring(fx, fy, 19, 22), 3.5) for fx, fy in ((x - 100, y - 268), (x + 102, y - 262), (x + 6, y - 296)))

    def rosette(x, y, ramp="green"):
        art = pointed(11, x, y - 45, 0, 135, 25, 0, [ramp + "2"], 0.66) + pointed(10, x, y - 55, 0, 104, 25, 15, [ramp + "1"], 0.7) + pointed(8, x, y - 64, 0, 74, 22, 0, [ramp + "0"], 0.74) + pointed(6, x, y - 72, 0, 44, 15, 20, ["pink1"], 0.8)
        return art

    def trailing(x, y):
        art = ""
        for dx in (-62, -30, 34, 66):
            tall = 190 - abs(dx) * 0.5
            art += ink(smooth([(x + dx * 0.4, y), (x + dx * 1.3, y + 20), (x + dx * 1.5, y + tall)], False), 4)
            for k in range(5):
                art += fill("lime1" if k % 2 else "lime2", ring(x + dx * 1.45 + (14 if k % 2 else -14), y + 40 + k * tall * 0.19, 17), 3)
        return art + "".join(leaf(x, y, 95, 0.22, t, "lime2") for t in (-150, -120, -90, -60, -30))

    growers = [saguaro, aloe, round_cactus, rosette, paddles, lambda x, y: rosette(x, y, "violet"), lambda x, y: column(x - 32, y, 60, 190) + column(x + 34, y, 52, 130) + daisy(x - 32, y - 192, 28, 0, "gold", rng), aloe]
    spots = [(165, 420), (500, 420), (835, 420), (165, 800), (500, 800), (835, 800), (165, 1170), (500, 1170), (835, 1170)]
    order = growers + [round_cactus]
    rng.shuffle(order)
    order[1] = trailing
    for i, ((x, y), grow) in enumerate(zip(spots, order)):
        ramp = pots[i % len(pots)]
        plant, vessel = grow(x, y - 128), pot(x, y, 165, ramp, i % 3)
        art += vessel + plant if grow is trailing else plant + vessel
    return art


# --------------------------------------------------------------- animals


def turtle_reef(seed, ramp, shell):
    Random(seed)
    art = sky("teal0", ("sky1", 170), ("sky2", 480), ("blue2", 850))
    for x in (150, 450, 790):
        art += fill("sky0", poly([(x, -20), (x + 80, -20), (x - 60, 1240), (x - 260, 1240)]), 3)
    x, y = 500, 470
    at = lambda pts: place(pts, x, y, 300, -16)
    for pts in ([(-0.62, 0.3), (-1.0, 0.55), (-1.25, 1.1), (-1.02, 1.15), (-0.62, 0.8), (-0.3, 0.5)], [(-0.45, -0.4), (-0.7, -0.85), (-0.5, -1.2), (-0.34, -1.1), (-0.12, -0.5)], [(0.7, 0.3), (1.1, 0.55), (1.2, 0.78), (0.95, 0.78), (0.55, 0.45)], [(0.7, -0.35), (1.08, -0.6), (1.18, -0.48), (0.85, -0.12)]):
        d = smooth(at(pts))
        mid = [sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)]
        art += inside(d, fill("lime1", d, 0) + "".join(fill("green1", ring(*at([(mid[0] + a, mid[1] + b)])[0], 23, 17), 3) for a, b in ((-0.12, 0.02), (0.1, -0.1), (-0.02, 0.2), (0.12, 0.12), (-0.2, 0.24), (0.02, -0.24))))
    head = smooth(at([(-0.8, 0.1), (-1.08, 0.18), (-1.3, 0.08), (-1.34, -0.1), (-1.18, -0.24), (-0.95, -0.24), (-0.75, -0.16)]))
    art += inside(head, fill("lime1", head, 0) + "".join(fill("green1", ring(*at([p])[0], 24, 18), 3) for p in ((-1.08, -0.2), (-0.92, -0.08), (-1.0, 0.1)))) + dot(*at([(-1.18, -0.05)])[0], 15) + glint(*at([(-1.2, -0.08)])[0], 5) + ink(smooth(at([(-1.32, 0.04), (-1.2, 0.08), (-1.1, 0.04)]), False), 3.5)
    top = smooth(at([(-0.84, 0), (-0.66, -0.42), (-0.1, -0.64), (0.5, -0.5), (0.88, -0.05), (0.62, 0.4), (0.05, 0.6), (-0.55, 0.42)]))
    plates = fill(shell + "2", top, 0)
    for i in range(12):
        a, b = i * 30, i * 30 + 30
        rim = lambda deg, k: (0.02 + math.cos(math.radians(deg)) * 0.9 * k, math.sin(math.radians(deg)) * 0.66 * k)
        plates += fill(shell + ("2" if i % 2 else "3"), poly(at([rim(a, 0.8), rim(a, 1.15), rim(b, 1.15), rim(b, 0.8)])), 3)
        if i % 2 == 0:
            plates += fill(shell + ("1" if i % 4 else "0"), poly(at([rim(a, 0.8), rim(a + 30, 0.8), rim(a + 60, 0.8), rim(a + 60, 0.36), rim(a, 0.36)])), 3)
    plates += fill("gold1", poly(at([(0.02 + math.cos(math.radians(k * 60)) * 0.33, math.sin(math.radians(k * 60)) * 0.25) for k in range(6)])), 3) + fill(shell + "1", poly(at([(0.02 + math.cos(math.radians(k * 60)) * 0.17, math.sin(math.radians(k * 60)) * 0.13) for k in range(6)])), 3)
    art += inside(top, plates, 5)
    # reef
    art += fill("cream2", smooth([(-60, 1080), (250, 1040), (560, 1090), (1060, 1030), (1060, 1260), (-60, 1260)], True, 7))
    for i, (cx, c, tall) in enumerate(((70, ramp, 330), (930, "orange", 370))):
        for dx, dy, bend in ((0, 1, 0), (-80, 0.72, -30), (80, 0.8, 30), (-40, 0.5, -10), (45, 0.55, 14)):
            art += rope(smooth([(cx, 1130), (cx + dx * 0.6, 1130 - tall * dy * 0.45), (cx + dx + bend, 1130 - tall * dy)], False), 34, c + ("1" if dy > 0.7 else "2"))
    for fx, fy, r, c in ((330, 1080, 120, "violet"), (700, 1090, 105, "pink")):
        fan = smooth(place([(0, 0), (-0.55, -0.35), (-0.95, -0.95), (-0.5, -1.4), (0, -1.5), (0.5, -1.4), (0.95, -0.95), (0.55, -0.35)], fx, fy, r))
        art += inside(fan, fill(c + "1", fan, 0) + fill(c + "2", smooth(place([(0, 0), (-0.4, -0.45), (-0.55, -0.95), (0, -1.15), (0.55, -0.95), (0.4, -0.45)], fx, fy, r)), 3) + "".join(ink(poly(place([(0, 0), (k * 0.3, -1.45)], fx, fy, r))[:-1], 2.5) for k in (-2, -1, 0, 1, 2)))
    for wx, h, c in ((190, 300, "green1"), (240, 220, "lime2"), (800, 260, "green1"), (850, 190, "lime2")):
        art += lit(c, smooth([(wx - 16, 1180), (wx - 40, 1180 - h * 0.35), (wx + 4, 1180 - h * 0.7), (wx - 10, 1180 - h), (wx + 34, 1180 - h * 0.66), (wx + 0, 1180 - h * 0.35), (wx + 24, 1180)], True, 7), -7, 0)
    art += lit("stone1", smooth([(430, 1190), (440, 1110), (520, 1080), (600, 1120), (620, 1190)], True, 6), -14, -12) + pointed(5, 520, 1165, 0, 62, 17, -90, ["red2"]) + fill("red1", ring(520, 1165, 18), 3)

    def fish(fx, fy, s, c, d):
        side = lambda pts: [(fx + d * a * s, fy + b * s) for a, b in pts]
        body = smooth(side([(-1, 0), (-0.5, -0.55), (0.3, -0.5), (0.8, 0), (0.3, 0.5), (-0.5, 0.55)]))
        art = fill(c + "2", smooth(side([(0.65, 0), (1.35, -0.55), (1.2, 0), (1.35, 0.55)]), True, 8)) + fill(c + "2", smooth(side([(-0.3, -0.45), (0.1, -0.9), (0.45, -0.4)]), True, 8))
        return art + inside(body, fill(c + "1", body, 0) + fill("cream0", poly(side([(-0.35, -0.8), (-0.05, -0.8), (-0.05, 0.8), (-0.35, 0.8)])), 3) + fill("cream0", poly(side([(0.35, -0.8), (0.55, -0.8), (0.55, 0.8), (0.35, 0.8)])), 3)) + dot(*side([(-0.66, -0.1)])[0], s * 0.1)

    art += fish(190, 200, 66, "orange", 1) + fish(850, 760, 74, "gold", -1) + fish(150, 800, 56, "pink", 1) + fish(850, 150, 50, "gold", -1)
    return art + "".join(fill("sky0", ring(bx, by, r), 3) for bx, by, r in ((90, 400, 24), (120, 340, 15), (930, 470, 28), (905, 400, 17), (600, 90, 20), (330, 900, 20), (640, 860, 24)))


def parrot(seed, ramp, wing):
    Random(seed)
    art = sky("teal0", ("lime0", 400), ("teal0", 820))
    for x, y, long, t in ((-20, 60, 420, 25), (1020, 40, 440, 152), (-20, 420, 360, -5), (1020, 460, 360, 185), (500, -40, 300, 70), (440, -40, 280, 120)):
        art += palm_leaf(x, y, long, t, "green1", 7)
    for x, y, s, t in ((-10, 960, 300, -35), (1010, 960, 310, 215), (60, 1230, 330, -72), (940, 1230, 330, -108), (330, 1250, 250, -80), (690, 1250, 250, -98)):
        art += monstera(x, y, s, t, "green1" if x % 4 else "lime2")
    art += rope(smooth([(-40, 905), (300, 860), (640, 880), (1040, 800)], False), 46, "brown2") + ink(smooth([(40, 885), (300, 852), (560, 868)], False), 3) + ink(smooth([(680, 872), (860, 852), (980, 812)], False), 3)
    x, y = 510, 860
    at = lambda pts: place(pts, x, y, 330)
    for i, (dx, c) in enumerate(((0.26, wing + "2"), (0.02, ramp + "2"), (0.14, wing + "1"))):
        art += fill(c, smooth(at([(dx - 0.1, -0.2), (dx + 0.1, -0.2), (dx + 0.12, 0.7), (dx + 0.02, 0.98 - i * 0.07), (dx - 0.09, 0.7)]), True, 8))
    body = smooth(at([(-0.42, -1.55), (-0.3, -1.88), (0.02, -2.02), (0.32, -1.85), (0.42, -1.5), (0.5, -0.9), (0.4, -0.3), (0.12, 0.02), (-0.18, -0.02), (-0.42, -0.45), (-0.48, -1.0)]))
    scallops = "".join(ink(smooth(at([(a - 0.07, b), (a, b + 0.06), (a + 0.07, b)]), False), 2.5) for a, b in ((-0.3, -0.95), (-0.15, -1.05), (-0.25, -0.75), (-0.1, -0.85), (-0.2, -0.55), (-0.05, -0.62), (-0.08, -0.35)))
    art += inside(body, fill(ramp + "1", body, 0) + fill(ramp + "2", smooth(at([(0.1, -2.1), (0.6, -1.9), (0.7, -0.2), (0.0, 0.1), (0.2, -0.6), (0.14, -1.4)])), 3) + scallops, 5)
    folded = smooth(at([(0.02, -1.28), (0.34, -1.34), (0.56, -1.0), (0.6, -0.5), (0.42, 0.1), (0.3, 0.12), (0.1, -0.4), (-0.02, -0.85)]))
    feathers = fill(wing + "2", folded, 0)
    for k, (c, top) in enumerate((("gold1", -1.02), (wing + "1", -0.84))):
        feathers += fill(c, smooth(at([(-0.1, top - 0.02), (0.25, top - 0.1), (0.7, top - 0.02), (0.7, top + 0.17), (0.3, top + 0.1), (-0.1, top + 0.18)]), True, 8), 3)
    for i in range(4):
        feathers += fill(wing + ("3" if i % 2 else "2"), smooth(at([(0.1 + i * 0.12, -0.7), (0.24 + i * 0.12, -0.7), (0.36 + i * 0.07, 0.0), (0.26 + i * 0.07, 0.12)]), True, 8), 3)
    art += inside(folded, feathers, 4.5)
    art += fill("cream0", smooth(at([(-0.4, -1.68), (-0.16, -1.82), (0.04, -1.68), (0.0, -1.5), (-0.24, -1.42), (-0.4, -1.5)]))) + "".join(ink(smooth(at([(-0.3, k), (-0.18, k + 0.03), (-0.06, k)]), False), 2.5) for k in (-1.55, -1.5)) + eye(*at([(-0.16, -1.68)])[0], 20, "gold1")
    art += lit("cream1", smooth(at([(-0.36, -1.76), (-0.62, -1.72), (-0.76, -1.5), (-0.7, -1.28), (-0.58, -1.46), (-0.4, -1.48)]), True, 6.5), -6, -8) + fill("stone3", smooth(at([(-0.42, -1.47), (-0.58, -1.45), (-0.56, -1.3), (-0.4, -1.32)]), True, 7))
    art += "".join(rope(poly(at([(a, -0.04), (a - 0.02, 0.1)]))[:-1], 15, "stone2") for a in (-0.16, -0.06, 0.1))
    for fx, fy, r in ((150, 830, 105), (850, 770, 110), (240, 1080, 90), (780, 1070, 95)):
        for i in range(5):
            angle = i * 72 + fx
            shape = smooth(place([(0.05, 0), (0.4, -0.38), (0.9, -0.3), (1.02, 0.05), (0.85, 0.34), (0.4, 0.34)], fx, fy, r, angle))
            art += inside(shape, fill("pink1", shape, 0) + fill("pink2", smooth(place([(0, 0), (0.35, -0.1), (0.62, 0), (0.35, 0.1)], fx, fy, r, angle)), 3))
        art += rope(poly([(fx, fy), (fx + r * 0.5, fy - r * 0.35)])[:-1], 9, "gold1") + "".join(dot(fx + r * k, fy - r * k * 0.7 - 8, 5) for k in (0.42, 0.5, 0.56))
    return art


def owl(seed, ramp, second):
    rng = Random(seed)
    art = sky("night2", ("night1", 420), ("night2", 860)) + fill("gold0", ring(620, 330, 260)) + fill("cream0", ring(620, 330, 215), 3) + "".join(fill("gold0", ring(x, y, r), 2.5) for x, y, r in ((740, 220, 34), (560, 180, 22), (780, 380, 24)))
    for x, y, r in ((110, 130, 34), (270, 70, 24), (80, 380, 26), (240, 280, 22), (930, 90, 28), (940, 620, 26), (60, 650, 22)):
        art += pointed(4, x, y, 0, r, r * 0.3, 0, ["gold1"], line=2.5)
    art += rope(smooth([(-40, 1040), (260, 985), (640, 1000), (1050, 910)], False), 58, "brown2") + ink(smooth([(40, 1012), (300, 976), (520, 984)], False), 3) + ink(smooth([(700, 986), (860, 962), (1000, 924)], False), 3)
    for x, y, t in ((70, 1010, -60), (130, 1010, -120), (900, 940, -70), (960, 925, -110), (120, 1040, 70), (880, 980, 100), (960, 960, 60), (40, 1060, 110)):
        art += leaf(x, y, 170, 0.2, t, "green1" if x % 3 else "teal2", 0.08, 3)
    x, y = 490, 985
    at = lambda pts: place(pts, x, y, 300)
    art += fill(second + "3", smooth(at([(-0.25, -0.2), (0.25, -0.2), (0.22, 0.4), (0, 0.52), (-0.22, 0.4)]), True, 8)) + ink(f"M{x - 25} {y}v130M{x + 25} {y}v130", 3)
    body = smooth(at([(-0.72, -2.15), (-0.62, -2.52), (-0.3, -2.3), (0, -2.26), (0.3, -2.3), (0.62, -2.52), (0.72, -2.15), (0.8, -1.4), (0.78, -0.7), (0.5, -0.1), (0, 0.06), (-0.5, -0.1), (-0.78, -0.7), (-0.8, -1.4)]))
    chest = fill(ramp + "2", body, 0)
    for row in range(7):
        ry = -1.52 + row * 0.23
        for i in range(6):
            cx = (i - 2.5 + (0.5 if row % 2 else 0)) * 0.22
            chest += fill((ramp + "1", second + "1", "cream1")[(row + i) % 3], smooth(at([(cx - 0.11, ry - 0.1), (cx + 0.11, ry - 0.1), (cx + 0.105, ry + 0.1), (cx, ry + 0.2), (cx - 0.105, ry + 0.1)]), True, 7), 3)
    art += inside(body, chest, 5)
    for s in (-1, 1):
        side = lambda pts: at([(s * a, b) for a, b in pts])
        w = smooth(side([(0.5, -1.45), (0.78, -1.5), (0.94, -0.95), (0.86, -0.4), (0.6, 0.0), (0.5, -0.4), (0.44, -0.95)]))
        plumes = fill(second + "2", w, 0) + "".join(fill((second + "1", ramp + "3", second + "3")[i], smooth(side([(0.35, -1.05 + i * 0.28), (0.7, -1.1 + i * 0.28), (1.05, -1.05 + i * 0.28), (1.05, -0.9 + i * 0.28), (0.7, -0.92 + i * 0.28), (0.35, -0.88 + i * 0.28)]), True, 8), 3) for i in range(3))
        art += inside(w, plumes, 4.5)
        ex, ey = side([(0.33, -1.88)])[0]
        art += pointed(14, ex, ey, 50, 116, 17, 0, [second + "1", "cream1"]) + fill("cream0", ring(ex, ey, 74)) + fill("gold1", ring(ex, ey, 54), 3.5) + dot(ex, ey, 34) + glint(ex - 13, ey - 14, 11)
        art += fill(ramp + "3", smooth(side([(0.06, -2.1), (0.36, -2.34), (0.7, -2.52), (0.62, -2.26), (0.34, -2.14)]), True, 8))
        art += "".join(fill("orange1", ring(*side([(0.2 + k * 0.11, 0.02)])[0], 15, 26), 3.5) for k in range(3))
    art += lit("orange1", smooth(at([(0, -1.9), (0.13, -1.72), (0, -1.45), (-0.13, -1.72)]), True, 7), -8, -4)
    return art + hill("night3", [1160, 1130, 1165, 1120]) + daisy(150, 1130, 58, 5, "violet", rng) + daisy(840, 1140, 62, 15, "violet", rng) + daisy(270, 1165, 42, 25, "cream", rng) + daisy(720, 1165, 44, 5, "cream", rng)


def mandala(seed, a, b, c):
    rng = Random(seed)
    x, y = 500, 600
    art = fill(a + "0", rect(-20, -20, 1040, 1240), 0)
    for cx, cy in ((0, 0), (1000, 0), (0, 1200), (1000, 1200)):
        art += fill(b + "1", ring(cx, cy, 240)) + pointed(16, cx, cy, 60, 225, 34, 0, [c + "2", c + "1"]) + fill(b + "2", ring(cx, cy, 105)) + fill("gold1", ring(cx, cy, 62), 3.5)
    count = rng.choice([8, 10, 12])
    step = 360 / count
    art += pointed(count, x, y, 200, 490, 1500 / count, step / 2, [b + "2"], line=5) + pointed(count, x, y, 230, 440, 900 / count, step / 2, [b + "1"]) + pointed(count, x, y, 250, 370, 420 / count, step / 2, [a + "2"])
    art += pointed(count, x, y, 180, 455, 1300 / count, 0, [a + "2"], line=5) + pointed(count, x, y, 200, 415, 800 / count, 0, [a + "1"]) + pointed(count, x, y, 220, 350, 360 / count, 0, [c + "1"])
    for i in range(count):
        px, py = place([(488, 0)], x, y, 1, i * step)[0]
        if 20 < px < 980:
            art += fill("gold1", ring(px, py, 24)) + fill(c + "2", ring(px, py, 11), 2.5)
    art += fill(c + "2", ring(x, y, 262), 5) + fill("cream0", ring(x, y, 240), 3.5)
    for i in range(count * 2):
        px, py = place([(214, 0)], x, y, 1, i * step / 2)[0]
        art += fill((c + "1", "gold1")[i % 2], ring(px, py, 17), 3)
    art += fill(b + "2", ring(x, y, 188), 5) + pointed(count, x, y, 30, 180, 760 / count / 1.6, 0, [b + "0"]) + pointed(count, x, y, 30, 172, 330 / count, step / 2, [a + "2"]) + pointed(8, x, y, 15, 120, 30, 0, [c + "1", c + "2"])
    return art + fill("gold1", ring(x, y, 48), 4.5) + pointed(6, x, y, 0, 40, 9, 0, ["orange1"], line=3)
