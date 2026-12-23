"""Flowers in a jug, vase, basket or pot, set on a table in front of a wall or window."""

from random import Random

from art_kit import (
    FLOWERS, book, bud, cup, dot, fill, fruit, gingham, ink, inside, lavender, leaf, lemon, lemon_slice,
    lit, place, planks, poly, rect, ring, smooth, stem, strawberry, tone, tulip, cloud,
)

TABLE = 900


# ------------------------------------------------------------- backdrops


def window(rng: Random, ramp: str) -> str:
    view = rect(90, -20, 820, 800)
    fields = [
        ("blue1", [(80, 420), (260, 330), (420, 400), (600, 300), (780, 390), (920, 330), (920, 800), (80, 800)]),
        ("green0", [(80, 500), (300, 440), (560, 500), (920, 420), (920, 800), (80, 800)]),
        ("lime1", [(80, 590), (400, 530), (700, 590), (920, 540), (920, 800), (80, 800)]),
        ("green1", [(80, 690), (300, 640), (600, 680), (920, 640), (920, 800), (80, 800)]),
    ]
    art = fill("sky1", view, 0) + fill("gold0", ring(730, 170, 70)) + cloud(300, 190, 220) + cloud(800, 290, 170)
    art += "".join(fill(c, smooth(p, True, 8), 4) for c, p in fields)
    for x, y, s in ((190, 610, 50), (840, 560, 56), (770, 600, 40)):
        art += fill("brown2", rect(x - 6, y, 12, s), 3) + lit("green2", ring(x, y - s * 0.3, s * 0.7, s * 0.85), -8, -8)
    frame = "cream0"
    bars = fill(frame, rect(484, -20, 32, 800)) + fill(frame, rect(90, 330, 820, 26))
    wall = fill(ramp + "1", "M-20 -20H1020V1000H-20zM90 -20V780H910V-20z").replace("<path", '<path fill-rule="evenodd"', 1)
    trim = "".join(fill(frame, d) for d in (rect(62, -20, 32, 800), rect(906, -20, 32, 800), rect(30, 770, 940, 40)))
    curtain = ""
    for flip in (False, True):
        edge = [(-30, -30), (190, -30), (165, 200), (100, 420), (60, 600), (90, 860), (-30, 860)]
        folds = [[(60, -30), (120, -30), (90, 260), (40, 560), (50, 860), (10, 860), (20, 500)]]
        turn = lambda pts: [(1000 - x, y) for x, y in pts] if flip else pts
        d = smooth(turn(edge), True, 7)
        curtain += inside(d, fill(ramp + "2", d, 0) + "".join(fill(ramp + "3", smooth(turn(f), True, 7), 3) for f in folds))
        curtain += fill("gold1", smooth(turn([(-20, 560), (78, 570), (72, 615), (-20, 615)]), True, 9))
    return inside(view, art) + bars + wall + trim + curtain


def wallpaper(rng: Random, ramp: str) -> str:
    art = ""
    for i in range(9):
        art += fill(ramp + ("0" if i % 2 else "1"), rect(-10 + i * 114, -20, 114, 1000), 3)
    for i in range(1, 9, 2):
        for row in range(4):
            x, y = -10 + i * 114 + 57, 90 + row * 230 + (i % 4) * 40
            art += leaf(x, y + 16, 50, 0.26, -140, ramp + "2") + leaf(x, y + 16, 50, 0.26, -40, ramp + "2")
            art += fill(ramp + "2", smooth(place([(0, 0.3), (-0.28, -0.1), (0, -0.55), (0.28, -0.1)], x, y, 60), True, 5), 3)
    return art


def disc(rng: Random, ramp: str) -> str:
    """A big sun behind the flowers with soft hills of colour."""
    art = fill(ramp + "0", rect(-20, -20, 1040, 1100), 0)
    for radius, shade in ((470, "1"), (380, "0"), (300, "2")):
        art += fill(ramp + shade, ring(500, 440, radius))
    for x, flip in ((40, 1), (960, -1)):
        for i in range(5):
            art += leaf(x, 860 - i * 150, 170, 0.2, -90 + flip * 38, ramp + "2") + leaf(x, 860 - i * 150, 130, 0.2, -90 - flip * 38, ramp + "2")
        art += ink(f"M{x} 940V120", 5)
    return art


def panelled(rng: Random, ramp: str) -> str:
    """Panelling with a framed picture and a shelf rail."""
    art = fill(ramp + "0", rect(-20, -20, 1040, 640), 0)
    for i in range(6):
        for j in range(4):
            x, y = 100 * (2 * i) + (100 if j % 2 else 0), 60 + j * 150
            art += fill(ramp + "1", smooth(place([(0, -0.5), (0.34, 0), (0, 0.5), (-0.34, 0)], x, y, 100), True, 9), 3)
    art += fill(ramp + "2", rect(-20, 590, 1040, 40)) + fill("cream1", rect(-20, 630, 1040, 340))
    for i in range(6):
        art += fill("cream0", rect(20 + i * 166, 666, 130, 260, 4), 3.5)
    return art


BACKDROPS = {"window": window, "wallpaper": wallpaper, "disc": disc, "panelled": panelled}


# --------------------------------------------------------------- vessels


def jug(rng, ramp, x=500, base=1080):
    body = smooth([(x - 78, base - 330), (x - 96, base - 260), (x - 158, base - 130), (x - 110, base), (x, base + 8), (x + 110, base),
                   (x + 158, base - 130), (x + 96, base - 260), (x + 88, base - 340), (x, base - 318)], True, 6.5)
    handle = smooth([(x + 98, base - 300), (x + 215, base - 290), (x + 205, base - 150), (x + 140, base - 95)], False)
    art = ink(handle, 38) + f'<path fill="none" stroke="{tone(ramp + "1")}" stroke-width="29" d="{handle}"/>'
    bands = fill(ramp + "0", body, 0)
    for y, h, shade in ((230, 26, "2"), (178, 14, "3"), (60, 30, "2")):
        bands += fill(ramp + shade, smooth([(x - 220, base - y), (x, base - y + 24), (x + 220, base - y), (x + 220, base - y + h), (x, base - y + h + 24), (x - 220, base - y + h)], True, 9), 3)
    for i in (-2, -1, 0, 1, 2):
        cx, cy = x + i * 62, base - 92 - abs(i) * 5
        bands += "".join(fill(ramp + "2", smooth(place([(0, 0), (0.5, -0.24), (1, 0), (0.5, 0.24)], cx, cy, 31, a), True, 5), 3) for a in (-90, 0, 90, 180))
    return art + inside(body, bands, 5)


def vase(rng, ramp, x=500, base=1085):
    body = smooth([(x - 62, base - 350), (x - 66, base - 290), (x - 165, base - 190), (x - 130, base - 50), (x - 70, base), (x + 70, base),
                   (x + 130, base - 50), (x + 165, base - 190), (x + 66, base - 290), (x + 62, base - 350)], True, 6.5)
    art = fill(ramp + "2", body, 0)
    art += fill(ramp + "3", smooth([(x + 40, base - 400), (x + 250, base - 300), (x + 250, base + 20), (x + 30, base + 20), (x + 105, base - 160)], True, 7), 3)
    art += fill("gold1", rect(x - 200, base - 296, 400, 20), 3) + fill("gold1", rect(x - 200, base - 48, 400, 18), 3)
    for i in range(3):
        cx = x - 92 + i * 88
        art += fill("cream0", ring(cx, base - 165, 34, 50), 3) + fill(ramp + "1", ring(cx, base - 165, 19, 32), 3)
    return inside(body, art, 5) + fill(ramp + "1", rect(x - 78, base - 362, 156, 26, 12))


def basket(rng, ramp, x=500, base=1085):
    body = poly([(x - 200, base - 230), (x + 200, base - 230), (x + 160, base), (x - 160, base)])
    art = fill("brown1", body, 0)
    for row in range(4):
        for i in range(8):
            bx = x - 214 + i * 58 + (29 if row % 2 else 0)
            art += fill("brown1" if (i + row) % 2 else "cream2", rect(bx, base - 226 + row * 58, 58, 58, 14), 3)
    art = inside(body, art, 5) + fill("brown2", rect(x - 216, base - 256, 432, 42, 20), 5)
    bow = "".join(
        fill(ramp + "2", smooth(place([(0, 0), (0.55, -0.42), (1, -0.3), (0.95, 0.28), (0.5, 0.34)], x, base - 170, 105, a), True, 6)) for a in (-12, 192)
    )
    tails = "".join(fill(ramp + "1", poly([(x, base - 165), (x + s * 60, base - 55), (x + s * 22, base - 60)])) for s in (-1, 1))
    return art + tails + bow + fill(ramp + "3", ring(x, base - 170, 24))


def glass(rng, ramp, x=500, base=1085):
    body = rect(x - 118, base - 290, 236, 290, 34)
    art = fill("sky0", body, 0) + fill("sky1", rect(x - 200, base - 190, 400, 300), 3)
    for i, lean in enumerate((-60, -28, 0, 30, 62)):
        art += stem([(x + lean * 0.6, base - 300), (x - lean * 0.3, base - 140), (x - lean, base - 22)], 9, "green2" if i % 2 else "green1")
    art += fill("sky0", rect(x + 74, base - 270, 20, 220, 10), 3)
    lace = fill(ramp + "2", rect(x - 126, base - 262, 252, 40, 6)) + "".join(dot(x - 100 + i * 25, base - 242, 4) for i in range(9))
    return inside(body, art, 5) + fill("sky0", rect(x - 126, base - 302, 252, 28, 13)) + lace


VESSELS = {"jug": (jug, 330), "vase": (vase, 350), "basket": (basket, 240), "glass": (glass, 290)}


# ---------------------------------------------------------- on the table


def fruits(rng, ramp, side):
    x = 170 if side < 0 else 830
    return fruit(x + 55, 1035, 62, "red2" if ramp != "red" else "lime1", rng) + fruit(x - 62, 1060, 66, "orange2", rng) + fruit(x + 22, 1112, 60, "gold1", rng)


def lemons(rng, ramp, side):
    x = 175 if side < 0 else 825
    return leaf(x + 10, 1030, 130, 0.2, -60, "green1") + lemon(x - 30, 1050, 68, -14) + lemon(x + 52, 1100, 64, 22) + lemon_slice(x - 62, 1122, 52)


def tea(rng, ramp, side):
    x = 185 if side < 0 else 815
    return cup(x, 1120, 175, ramp) + "".join(ink(smooth([(x + k, 985), (x + k - 14, 950), (x + k + 12, 920), (x + k, 885)], False), 4) for k in (-26, 24))


def books(rng, ramp, side):
    x = 40 if side < 0 else 700
    return (
        book(x, 1100, 262, 48, "teal2") + book(x + 18, 1052, 226, 48, "red2", "cream1") + book(x + 6, 1010, 236, 42, "blue2")
        + lit("gold1", ring(x + 120, 970, 42, 40), -8, -7) + leaf(x + 122, 934, 44, 0.25, -30, "green1")
    )


def berries(rng, ramp, side):
    x = 175 if side < 0 else 825
    bowl = f"M{x - 130} 1040Q{x - 110} 1140 {x} 1140Q{x + 110} 1140 {x + 130} 1040z"
    fruit_art = "".join(strawberry(x + dx, y, 44, t) for dx, y, t in ((-78, 1030, 30), (76, 1030, -28), (0, 1000, 8), (-38, 1040, -12), (42, 1042, 16)))
    pattern = fill("blue0", bowl, 0) + "".join(fill("blue2", ring(x - 100 + i * 40, 1092, 13, 22), 3) for i in range(6))
    return fruit_art + inside(bowl, pattern, 5) + strawberry(x + (150 if side < 0 else -150), 1125, 36, 40)


ASIDES = {"fruits": fruits, "lemons": lemons, "tea": tea, "books": books, "berries": berries}


# ---------------------------------------------------------- the bouquets


LAYOUT = [(500, 330, 1.0), (300, 440, 0.88), (705, 430, 0.9), (400, 600, 0.82), (610, 610, 0.84), (190, 640, 0.6), (815, 640, 0.6)]


def bouquet(seed, flower, ramp, second, second_ramp, vessel, vessel_ramp, backdrop, back_ramp, cloth, asides):
    rng = Random(seed)
    build, tall = VESSELS[vessel]
    mouth = 1085 - tall
    art = BACKDROPS[backdrop](rng, back_ramp)
    if cloth == "wood":
        art += planks(-20, TABLE, 1040, 330, 4, "brown1", rng=rng)
    else:
        art += inside(rect(-20, TABLE, 1040, 330), gingham(-20, TABLE, 1040, 330, 104, cloth), 5)
        art += fill(cloth + "2", rect(-20, TABLE - 14, 1040, 20))

    spots = [(x + rng.uniform(-18, 18), y + rng.uniform(-16, 16), s) for x, y, s in LAYOUT]
    if flower == "tulip":
        spots = [(x, y - 30, s) for x, y, s in spots]
    greens = ""
    for i in range(11):
        angle = -170 + i * 16 + rng.uniform(-5, 5)
        far = 330 + 90 * (1 - abs(i - 5) / 5) + rng.uniform(-20, 30)
        x, y = place([(0.42, 0)], 500, mouth - 130, far, angle)[0]
        greens += leaf(x, y, far * 0.62, 0.15, angle + rng.uniform(-10, 10), "green1" if i % 2 else "lime2", rng.uniform(-0.1, 0.1))
    stems = "".join(stem([(500 + (x - 500) * 0.12, mouth + 20), (500 + (x - 500) * 0.5, (mouth + y) / 2 + 40), (x, y)], 10) for x, y, _ in spots)
    fillers = ""
    if second == "lavender":
        for x, lean in ((240, -110), (360, -90), (650, 80), (770, 120)):
            fillers += lavender(500 + (x - 500) * 0.5, mouth + 10, 560 if abs(lean) < 100 else 470, lean * 2.1, second_ramp)
    art += greens + stems + fillers
    art += build(rng, vessel_ramp)

    collar = ""
    for x, turn in ((372, 160), (430, 130), (570, 50), (628, 20)):
        collar += leaf(x + (500 - x) * 0.4, mouth - 6, 150, 0.2, turn, "green2")
    art += collar
    size = 150 if flower in ("rose", "dahlia") else 165
    for i, (x, y, s) in sorted(enumerate(spots), key=lambda spot: (spot[0] < 5, spot[1][1])):
        turn = rng.uniform(0, 60)
        if i >= 5 and second in FLOWERS:
            art += FLOWERS[second](x, y, size * 0.62, turn, second_ramp, rng)
        elif i >= 5:
            art += bud(x, y, 92, -150 if x < 500 else -30, ramp if flower != "sunflower" else "gold")
        elif flower == "tulip":
            art += tulip(x, y + 90, 158 * s, -90 + (x - 500) * 0.12, ramp if i % 2 == 0 else second_ramp, rng)
        else:
            art += FLOWERS[flower](x, y, size * s, turn, ramp if i % 3 != 1 or second in FLOWERS else second_ramp, rng)
    for side, name in zip((-1, 1), asides):
        if name:
            art += ASIDES[name](rng, vessel_ramp, side)
    return art
