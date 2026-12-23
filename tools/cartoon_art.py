"""Cartoon artwork for Paint by Numbers.

Every picture is a scene with a subject on top, drawn on a 1000 x 1200 page.
Shapes name a colour from PALETTE. "ink" and "white" are printed on the sheet
already; every other colour is for the player to paint.
"""

WIDTH, HEIGHT = 1000, 1200
INK = "#2b2540"
WHITE = "#ffffff"

PALETTE = {
    "ink": INK,
    "white": WHITE,
    "sky": "#8fd8f7",
    "blue": "#3f97e8",
    "navy": "#33408f",
    "night": "#4a4fa8",
    "sea": "#2fb7c9",
    "deep": "#2386b5",
    "mint": "#a6e8c4",
    "lime": "#a2d94a",
    "green": "#4fb84f",
    "forest": "#2d8659",
    "yellow": "#ffd43a",
    "sand": "#fbe0a0",
    "orange": "#ff9430",
    "red": "#ee4444",
    "coral": "#ff7d6b",
    "pink": "#ffa3c0",
    "rose": "#f0588f",
    "lilac": "#c9a5f2",
    "purple": "#8f5bd1",
    "tan": "#e2ab6c",
    "brown": "#a0653a",
    "cream": "#fff0cf",
    "ice": "#e2f3fc",
    "grey": "#a9b4c6",
    "slate": "#6d7b94",
}


def shape(tag: str, colour: str, attributes: str, line: float = 9) -> str:
    stroke = "" if colour in ("ink", "white") else f' stroke="{INK}" stroke-width="{line}"'
    return f'<{tag} fill="{PALETTE[colour]}"{stroke} {attributes}/>'


def oval(colour, x, y, rx, ry=None, turn=0, line=9):
    spin = f' transform="rotate({turn} {x} {y})"' if turn else ""
    return shape("ellipse", colour, f'cx="{x}" cy="{y}" rx="{rx}" ry="{ry or rx}"{spin}', line)


def box(colour, x, y, w, h, r=0, turn=0, line=9):
    spin = f' transform="rotate({turn} {x + w / 2} {y + h / 2})"' if turn else ""
    return shape("rect", colour, f'x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"{spin}', line)


def path(colour, d, line=9):
    return shape("path", colour, f'd="{d}"', line)


def stroke(d, line=9):
    return f'<path fill="none" stroke="{INK}" stroke-width="{line}" d="{d}"/>'


def flip(art):
    return f'<g transform="translate(1000 0) scale(-1 1)">{art}</g>'


def both(art):
    return art + flip(art)


def at(art, x, y, scale=1.0, turn=0):
    return f'<g transform="translate({x} {y}) rotate({turn}) scale({scale})">{art}</g>'


def eye(x, y, size=1.0):
    return (
        oval("ink", x, y, 25 * size, 33 * size)
        + oval("white", x - 8 * size, y - 12 * size, 9 * size, 11 * size)
        + oval("white", x + 9 * size, y + 12 * size, 5 * size)
    )


def eyes(x, y, apart, size=1.0):
    return eye(x - apart, y, size) + eye(x + apart, y, size)


def smile(x, y, w=34, h=26, line=9):
    return stroke(f"M{x - w} {y}Q{x - w / 2} {y + h} {x} {y}Q{x + w / 2} {y + h} {x + w} {y}", line)


def grin(x, y, w=50, h=48, line=9):
    return stroke(f"M{x - w} {y}Q{x} {y + h} {x + w} {y}", line)


def star(colour, x, y, r, line=8):
    import math

    points = []
    for i in range(10):
        radius = r if i % 2 == 0 else r * 0.52
        angle = -math.pi / 2 + i * math.pi / 5
        points.append(f"{x + radius * math.cos(angle):.0f} {y + radius * math.sin(angle):.0f}")
    return path(colour, "M" + "L".join(points) + "z", line)


def cloud(colour, x, y, scale=1.0):
    d = "M-110 40a45 45 0 0 1 5-90a70 70 0 0 1 130-22a55 55 0 0 1 90 42a36 36 0 0 1-5 70z"
    return at(path(colour, d, 9 / scale), x, y, scale)


def flower(petal, middle, x, y, r=26, stem="green"):
    import math

    petals = "".join(
        oval(petal, x + r * 1.15 * math.cos(a), y + r * 1.15 * math.sin(a), r * 0.95, line=7)
        for a in (i * math.tau / 5 - math.pi / 2 for i in range(5))
    )
    return stroke(f"M{x} {y}v{r * 4.6}", 12) + petals + oval(middle, x, y, r * 0.95, line=7)


def bubble(x, y, r):
    return oval("ice", x, y, r, line=7)


# ---------------------------------------------------------------- scenes


def meadow():
    return (
        box("sky", -20, -20, 1040, 900)
        + oval("yellow", 830, 180, 105)
        + cloud("ice", 230, 200, 1.25)
        + cloud("ice", 620, 330, 0.8)
        + path("mint", "M-20 800Q230 560 520 760T1020 700V1220H-20z")
        + path("lime", "M-20 900Q300 790 1020 890V1220H-20z")
        + flower("coral", "yellow", 120, 960)
        + flower("coral", "yellow", 885, 930, 30)
    )


def beach():
    return (
        box("sky", -20, -20, 1040, 700)
        + oval("yellow", 180, 190, 110)
        + cloud("ice", 760, 200, 1.2)
        + box("sea", -20, 620, 1040, 300)
        + path("ice", "M-20 800q85-60 170 0t170 0t170 0t170 0t170 0t170 0t170 0V960H-20z")
        + path("sand", "M-20 880Q400 800 1020 890V1220H-20z")
        + path("red", "M760 560L900 480L880 640z")
        + stroke("M752 555L870 660", 10)
        + path("orange", "M690 640H920Q900 720 830 720H770Q710 720 690 640z")
        + star("coral", 130, 1090, 75)
        + path("pink", "M820 1130Q790 1020 880 1010Q970 1020 940 1130z")
        + stroke("M850 1130L862 1050M880 1130V1045M910 1130L898 1050", 7)
    )


def snowy():
    def pine(x, y, s):
        return at(
            box("brown", -22, 60, 44, 80, line=9 / s)
            + path("forest", "M0-60L120 80H-120z", 9 / s)
            + path("forest", "M0-160L100-20H-100z", 9 / s)
            + path("ice", "M0-240L72-110Q36-130 0-108Q-36-130-72-110z", 9 / s),
            x,
            y,
            s,
        )

    flakes = "".join(
        oval("white", x, y, r)
        for x, y, r in [(90, 90, 14), (330, 60, 11), (560, 130, 14), (900, 330, 12), (420, 240, 10),
                        (60, 420, 12), (700, 60, 12), (260, 330, 11), (960, 130, 11), (640, 260, 10)]
    )
    return (
        box("sky", -20, -20, 1040, 900)
        + flakes
        + oval("yellow", 800, 190, 90)
        + path("lilac", "M-20 820L200 470L390 700L560 520L820 800L1020 600V900H-20z")
        + pine(125, 760, 1.05)
        + pine(890, 780, 1.2)
        + path("ice", "M-20 900Q260 820 560 890T1020 880V1220H-20z")
    )


def space():
    stars = "".join(star("yellow", x, y, r) for x, y, r in [(110, 130, 48), (480, 110, 42), (930, 440, 44), (70, 560, 44)])
    dots = "".join(oval("white", x, y, 7) for x, y in [(300, 80), (610, 200), (890, 90), (200, 420), (960, 620), (380, 220), (30, 330), (700, 60)])
    return (
        box("night", -20, -20, 1040, 1000)
        + dots
        + stars
        + oval("coral", 785, 285, 190, 52, -22)
        + path("orange", "M688 324A105 105 0 1 1 882 246Q790 300 688 324z")
        + path("orange", "M700 346Q800 325 886 268A105 105 0 0 1 700 346z")
        + oval("sea", 200, 300, 85)
        + path("lime", "M150 235Q200 205 235 225Q250 270 200 285Q160 290 150 235z", 8)
        + path("grey", "M-20 880Q500 760 1020 880V1220H-20z")
        + oval("slate", 130, 1000, 90, 34)
        + oval("slate", 880, 980, 80, 30)
        + oval("slate", 850, 1130, 100, 38)
    )


def jungle():
    leaf = path("green", "M-20 -20H420Q400 100 300 90Q290 190 180 160Q160 290 50 250Q30 330 -20 330z")
    trunk = box("brown", 90, 200, 110, 800)
    return (
        box("mint", -20, -20, 1040, 1100)
        + path("lime", "M-20 760Q150 600 330 700T680 690T1020 740V1000H-20z")
        + trunk
        + box("brown", 830, 200, 100, 800)
        + flip(leaf)
        + leaf
        + stroke("M700 60Q720 260 690 380", 12)
        + stroke("M320 60Q290 220 325 330", 12)
        + oval("yellow", 325, 340, 32)
        + oval("yellow", 690, 392, 32)
        + path("forest", "M-20 930Q240 850 520 910T1020 900V1220H-20z")
        + path("lime", "M20 1160Q10 1010 60 950Q110 1010 100 1160z")
        + path("lime", "M900 1160Q890 1010 940 950Q990 1010 980 1160z")
        + flower("rose", "yellow", 175, 1030, 26)
    )


def party():
    flags = "".join(
        path(c, f"M{x} {y}L{x + 120} {y2}L{x + 68} {(y + y2) / 2 + 130}z")
        for c, x, y, y2 in [("red", 20, 60, 100), ("yellow", 160, 112, 140), ("blue", 300, 146, 160),
                            ("yellow", 580, 160, 146), ("red", 720, 140, 112), ("blue", 860, 100, 60)]
    )
    balloon = lambda c, x, y: stroke(f"M{x} {y + 90}Q{x + 40} {y + 200} {x} {y + 330}", 8) + oval(c, x, y, 78, 95)
    return (
        box("pink", -20, -20, 1040, 1000)
        + stroke("M-20 40Q500 260 1020 40", 10)
        + flags
        + balloon("blue", 110, 480)
        + balloon("yellow", 890, 460)
        + box("purple", -20, 900, 1040, 330)
        + box("red", 40, 960, 170, 150, 10)
        + box("yellow", 105, 960, 40, 150)
        + path("yellow", "M125 955Q30 940 60 890Q100 870 125 955Q150 870 190 890Q220 940 125 955z")
        + path("ice", "M800 1000H950L930 1120H820z")
        + path("red", "M790 1005Q790 920 875 910Q960 920 960 1005Q930 1030 905 1005Q875 1030 845 1005Q820 1030 790 1005z")
    )


def evening():
    house = (
        box("coral", 760, 700, 170, 170)
        + path("purple", "M730 710L845 590L960 710z")
        + box("yellow", 815, 750, 62, 62, 8)
    )
    return (
        box("navy", -20, -20, 1040, 1000)
        + "".join(star("yellow", x, y, r) for x, y, r in [(480, 110, 46), (870, 330, 46), (110, 470, 44), (740, 110, 40)])
        + "".join(oval("white", x, y, 7) for x, y in [(60, 60), (380, 220), (610, 230), (930, 80), (950, 520), (40, 330), (640, 60)])
        + path("cream", "M250 80A130 130 0 1 0 330 300A105 105 0 0 1 250 80z")
        + path("purple", "M-20 800Q200 600 460 760T1020 720V1000H-20z")
        + house
        + path("forest", "M-20 910Q300 820 1020 860V1220H-20z")
        + flower("lilac", "yellow", 130, 970, 27)
        + flower("lilac", "yellow", 890, 980, 27)
    )


def farm():
    post = "".join(box("cream", x, 760, 46, 190, 12) for x in (20, 130, 240, 350, 470, 590))
    barn = (
        box("red", 660, 540, 300, 330)
        + path("brown", "M630 550L700 420L810 350L920 420L990 550z")
        + oval("cream", 810, 470, 38)
        + box("cream", 740, 680, 140, 190)
        + stroke("M740 680L880 870M880 680L740 870", 9)
    )
    return (
        box("sky", -20, -20, 1040, 900)
        + oval("yellow", 160, 170, 100)
        + cloud("ice", 520, 170, 1.15)
        + cloud("ice", 870, 220, 0.85)
        + path("lime", "M-20 740Q300 600 1020 740V1000H-20z")
        + barn
        + box("cream", -20, 800, 660, 40)
        + box("cream", -20, 870, 660, 40)
        + post
        + path("green", "M-20 920Q400 850 1020 910V1220H-20z")
        + oval("orange", 110, 1070, 70, 58)
        + path("green", "M100 1015Q95 975 130 965L138 1012z", 8)
        + stroke("M92 1018Q70 1070 92 1124M128 1018Q150 1070 128 1124", 7)
    )


def reef():
    weed = lambda c, x: path(c, f"M{x - 30} 1220Q{x - 90} 1080 {x - 30} 980Q{x + 10} 900 {x - 30} 790Q{x + 70} 890 {x + 40} 1000Q{x} 1100 {x + 40} 1220z")
    return (
        box("sea", -20, -20, 1040, 1300)
        + path("sky", "M-20 -20H1020V130q-85 70-170 0t-170 0t-170 0t-170 0t-170 0t-170 0t-60 0z")
        + "".join(bubble(x, y, r) for x, y, r in [(110, 330, 40), (180, 230, 26), (890, 290, 42), (830, 200, 24), (930, 560, 30)])
        + path("deep", "M-20 960Q120 760 300 900T640 930T1020 820V1220H-20z")
        + weed("green", 95)
        + path("rose", "M800 1130V980Q750 980 750 900Q780 880 800 910V830Q830 800 860 830V920Q890 860 925 890Q940 970 880 1000V1130z")
        + path("sand", "M-20 1080Q300 1000 560 1070T1020 1050V1220H-20z")
        + star("orange", 250, 1130, 58)
        + path("lilac", "M620 1180Q600 1100 680 1090Q760 1100 740 1180z")
    )


def treasure():
    return (
        box("deep", -20, -20, 1040, 1300)
        + path("sea", "M120 -20H330L260 1100H-20V700z")
        + path("sea", "M700 -20H880L1020 600V1100H800z")
        + "".join(bubble(x, y, r) for x, y, r in [(90, 180, 34), (150, 90, 24), (900, 160, 40), (930, 470, 28), (70, 560, 30)])
        + path("sand", "M-20 1050Q250 980 520 1040T1020 1020V1220H-20z")
        + box("yellow", 720, 990, 230, 70)
        + path("yellow", "M735 1010Q750 930 800 950Q830 900 870 940Q930 930 935 1010z")
        + box("brown", 700, 1010, 270, 140, 12)
        + box("yellow", 805, 1000, 60, 80, 10)
        + path("brown", "M700 940Q690 830 780 820H890Q980 830 970 940z")
        + path("green", "M60 1220Q0 1100 60 1000Q90 920 50 830Q150 920 120 1030Q90 1120 130 1220z")
        + path("rose", "M200 1170Q180 1090 260 1080Q340 1090 320 1170z")
    )


def rainbow():
    arcs = "".join(oval(c, 500, 820, r, line=10) for c, r in [("red", 610), ("yellow", 520), ("green", 430), ("sky", 340)])
    return (
        box("sky", -20, -20, 1040, 1300)
        + arcs
        + cloud("ice", 130, 180, 1.1)
        + cloud("ice", 850, 130, 0.95)
        + path("mint", "M-20 1050Q250 900 520 1020T1020 980V1220H-20z")
        + cloud("ice", 120, 900, 1.5)
        + cloud("ice", 890, 900, 1.5)
    )


def starry():
    return (
        box("night", -20, -20, 1040, 1300)
        + "".join(star("yellow", x, y, r) for x, y, r in [(120, 380, 50), (900, 620, 48), (110, 800, 46), (560, 90, 44)])
        + "".join(oval("white", x, y, 7) for x, y in [(60, 60), (420, 60), (930, 420), (60, 620), (700, 180), (300, 200), (900, 860)])
        + oval("cream", 830, 210, 135)
        + oval("sand", 790, 170, 34, line=7)
        + oval("sand", 870, 250, 42, line=7)
        + oval("orange", 220, 190, 88)
        + path("coral", "M140 152Q220 190 303 160L307 200Q220 235 133 200z")
        + cloud("lilac", 180, 1130, 1.9)
        + cloud("lilac", 830, 1120, 2.0)
        + cloud("ice", 520, 1190, 1.9)
    )


def hills():
    tree = lambda x, y: box("brown", x - 16, y, 32, 80) + oval("green", x, y - 40, 66)
    return (
        box("sky", -20, -20, 1040, 1300)
        + oval("yellow", 860, 150, 100)
        + cloud("ice", 200, 160, 1.2)
        + cloud("ice", 890, 520, 0.95)
        + cloud("ice", 110, 600, 0.9)
        + path("lilac", "M-20 1000L190 760L360 920L560 740L800 960L1020 790V1220H-20z")
        + path("lime", "M-20 1000Q250 880 540 1000T1020 960V1220H-20z")
        + tree(110, 980)
        + tree(880, 960)
        + tree(300, 1050)
        + path("sea", "M560 1220Q520 1130 620 1100Q720 1080 690 1030Q800 1080 740 1140Q720 1170 760 1220z")
    )


# -------------------------------------------------------------- subjects


def critter(
    fur, belly, ears="", tail="", face="", back="", front="", feet=None, muzzle=None, cheeks="pink",
    nose="ink", top="",
):
    feet = feet or fur
    head = oval(fur, 500, 500, 245, 205)
    look = eyes(500, 490, 105, 1.15)
    middle = (oval(muzzle, 500, 580, 92, 66) if muzzle else "") + oval(nose, 500, 548, 24, 17, line=7)
    mouth = stroke("M500 565V584", 9) + smile(500, 584, 38, 30)
    rosy = both(oval(cheeks, 325, 572, 38, 28, line=7)) if cheeks else ""
    return (
        tail
        + both(oval(fur, 338, 830, 48, 105, 28))
        + path(fur, "M345 1030Q300 700 500 690Q700 700 655 1030Q500 1090 345 1030z")
        + oval(belly, 500, 890, 98, 122)
        + both(oval(feet, 395, 1040, 85, 48))
        + front
        + back
        + ears
        + head
        + face
        + rosy
        + middle
        + mouth
        + look
        + top
    )


WHISKERS = stroke("M250 540L150 520M250 580L150 595M750 540L850 520M750 580L850 595", 8)


def cat():
    ears = both(path("orange", "M280 400L265 215Q270 190 295 205L440 320z") + path("pink", "M312 350L303 268L372 325z", 7))
    tail = path("orange", "M640 1010Q860 1010 830 820Q820 740 760 760Q720 780 760 830Q780 920 640 930z")
    marks = path("cream", "M440 300Q500 285 560 300L500 420z", 8)
    collar = path("blue", "M372 690Q500 745 628 690L632 730Q500 790 368 730z") + oval("yellow", 500, 765, 34)
    return critter("orange", "cream", ears, tail, marks + WHISKERS, front=collar, muzzle="cream")


def puppy():
    ears = both(path("brown", "M320 350Q190 330 175 480Q165 640 235 660Q310 650 330 480z"))
    patch = oval("brown", 610, 480, 78, 88, line=8)
    tail = path("tan", "M640 960Q800 930 790 800Q830 790 850 830Q860 990 650 1030z")
    collar = path("red", "M372 690Q500 745 628 690L632 730Q500 790 368 730z") + oval("yellow", 500, 765, 34)
    art = critter("tan", "cream", "", tail, patch, front=collar, muzzle="cream", top="")
    return art + ears + path("coral", "M478 618Q480 672 502 672Q526 672 526 618Q500 632 478 618z", 7)


def bunny():
    ears = both(oval("ice", 400, 215, 62, 170, -8) + oval("pink", 400, 225, 30, 115, -8, 7))
    carrot = (
        path("green", "M598 790Q560 700 612 720Q620 660 650 715Q700 680 668 780z", 8)
        + path("orange", "M585 790Q640 745 690 790Q690 900 632 985Q575 900 585 790z")
        + stroke("M600 830L640 838M682 860L648 868", 7)
    )
    return critter("ice", "pink", ears, "", front=carrot, nose="rose")


def bear():
    ears = both(oval("brown", 310, 335, 78) + oval("tan", 310, 335, 40, line=8))
    pot = (
        path("yellow", "M405 850Q360 990 430 1010H570Q640 990 595 850z")
        + box("blue", 385, 815, 230, 52, 22)
        + path("orange", "M430 868H570Q575 930 545 930Q525 925 520 895Q500 960 470 930Q440 920 430 868z", 8)
    )
    return critter("brown", "tan", ears, front=pot, muzzle="tan")


def fox():
    ears = both(path("orange", "M275 420L225 190Q235 160 262 178L450 320z") + path("ink", "M250 262L232 185Q240 170 258 182L312 222z"))
    tail = path("orange", "M640 1020Q920 1040 890 760Q870 680 800 720Q700 800 640 900z") + path(
        "cream", "M890 790Q885 690 850 690Q800 690 770 760L812 795L840 770z", 8
    )
    face = both(path("cream", "M258 500Q400 470 500 610Q500 660 495 702Q300 690 258 500z", 8))
    scarf = path("green", "M365 680Q500 740 635 680L645 735Q500 800 355 735z") + box("green", 560, 740, 68, 150, 10, -8)
    return critter("orange", "cream", ears, tail, face, front=scarf, cheeks=None, feet="brown")


def pig():
    ears = both(path("pink", "M290 400Q220 260 270 240Q380 240 430 320z") + path("rose", "M315 360Q280 285 300 275Q350 280 385 318z", 7))
    tail = stroke("M650 930q70-60 100 0t-60 30t80-40", 14)
    snout = oval("rose", 500, 575, 88, 60) + oval("ink", 470, 573, 13, 20) + oval("ink", 530, 573, 13, 20)
    tie = path("blue", "M500 745L400 700V800zM500 745L600 700V800z") + oval("yellow", 500, 748, 30)
    art = critter("pink", "cream", ears, tail, front=tie, cheeks=None, feet="rose")
    return art + snout + grin(500, 652, 40, 26)


def lion():
    import math

    mane = "".join(
        oval("brown", 500 + 250 * math.cos(a), 490 + 220 * math.sin(a), 82) for a in (i * math.tau / 11 for i in range(11))
    )
    mane += f'<ellipse cx="500" cy="490" rx="250" ry="215" fill="{PALETTE["brown"]}"/>'
    ears = mane + both(oval("yellow", 330, 335, 55) + oval("cream", 330, 335, 26, line=7))
    tail = stroke("M640 1000Q850 1010 830 850", 30) + oval("brown", 832, 820, 50, 62)
    crown = path("red", "M400 310L380 190L450 245L500 165L550 245L620 190L600 310Q500 285 400 310z")
    return critter("yellow", "cream", ears, tail, muzzle="cream", top=crown, cheeks="coral")


def panda():
    ears = both(oval("slate", 305, 330, 80))
    patches = both(oval("slate", 385, 495, 72, 82, 25, 8))
    bamboo = box("lime", 640, 700, 44, 340, 14, 8) + stroke("M640 820L690 826M628 920L676 928", 8) + path(
        "green", "M680 720Q760 640 830 690Q770 760 680 740z", 8
    )
    art = critter("ice", "cream", ears, "", patches, front=bamboo, feet="slate", cheeks="pink")
    return art.replace(eyes(500, 490, 105, 1.15), eyes(500, 490, 105, 1.15) + "".join(
        f'<ellipse cx="{x}" cy="490" rx="36" ry="45" fill="none" stroke="{WHITE}" stroke-width="8"/>' for x in (395, 605)))


def mouse():
    ears = both(oval("grey", 285, 320, 120) + oval("pink", 285, 320, 72, line=8))
    tail = stroke("M640 1010Q900 1050 870 860Q850 760 920 740", 16)
    cheese = path("yellow", "M400 940L590 800Q640 830 625 940z") + oval("orange", 545, 890, 26, line=7) + path(
        "yellow", "M400 940H625V1000H400z"
    )
    return critter("grey", "cream", ears, tail, WHISKERS, front=cheese, nose="rose")


def monkey():
    ears = both(oval("brown", 250, 490, 82) + oval("tan", 250, 490, 45, line=8))
    face = path("tan", "M500 420Q390 310 320 430Q290 560 390 650Q500 700 610 650Q710 560 680 430Q610 310 500 420z")
    tail = stroke("M650 980Q900 960 860 780Q820 700 770 760Q760 810 810 810", 34)
    banana = path("yellow", "M560 780Q600 940 760 930Q770 960 740 975Q560 990 520 800Q530 765 560 780z")
    return critter("brown", "tan", ears, tail, face, front=banana)


def koala():
    ears = both(oval("grey", 275, 370, 120) + oval("pink", 275, 375, 68, line=8))
    leaf = path("green", "M600 740Q720 640 800 700Q770 820 610 800z") + stroke("M590 1000Q610 860 610 780Q680 750 760 715", 10)
    art = critter("grey", "ice", ears, front=leaf, cheeks="rose")
    return art + oval("ink", 500, 545, 42, 56) + oval("white", 485, 520, 9, 13)


def frog():
    return (
        both(path("green", "M330 1040Q180 1040 220 900Q280 800 380 900z") + oval("lime", 270, 1050, 110, 38))
        + path("green", "M320 1010Q300 720 500 710Q700 720 680 1010Q500 1070 320 1010z")
        + oval("lime", 500, 890, 120, 125)
        + both(oval("green", 370, 340, 95))
        + oval("green", 500, 520, 270, 205)
        + both(oval("white", 370, 340, 62) + oval("ink", 378, 345, 36, 42) + oval("white", 366, 328, 12, 14))
        + both(oval("coral", 310, 570, 42, 30, line=7))
        + stroke("M340 560Q500 700 660 560", 10)
        + path("coral", "M430 623Q500 640 570 623Q560 690 500 692Q440 690 430 623z", 8)
        + both(oval("ink", 480, 505, 8, 11))
        + path("yellow", "M410 335L395 215L455 262L500 185L545 262L605 215L590 335Q500 312 410 335z")
        + oval("red", 500, 285, 20, line=7)
    )


def penguin():
    return (
        both(path("navy", "M300 700Q170 780 190 940Q260 940 330 830z"))
        + both(oval("orange", 400, 1045, 95, 42))
        + path("navy", "M500 270Q750 270 740 700Q740 1040 500 1040Q260 1040 260 700Q250 270 500 270z")
        + path("ice", "M500 470Q410 370 340 470Q300 620 340 700Q290 990 500 990Q710 990 660 700Q700 620 660 470Q590 370 500 470z")
        + eyes(500, 520, 85, 1.15)
        + both(oval("pink", 385, 600, 38, 28, line=7))
        + path("orange", "M440 580Q500 540 560 580Q500 660 440 580z")
        + path("red", "M285 690Q500 770 715 690L722 755Q500 840 278 755z")
        + box("red", 560, 775, 82, 160, 10, -6)
        + stroke("M565 895L648 886", 8)
        + path("rose", "M310 370Q330 190 500 190Q670 190 690 370Q500 310 310 370z")
        + path("ice", "M290 365Q500 290 710 365L716 420Q500 350 284 420z")
        + oval("ice", 500, 180, 46)
    )


def dinosaur():
    spikes = "".join(
        path("orange", d)
        for d in [
            "M330 330L250 250L400 230z",
            "M300 480L180 450L290 350z",
            "M310 640L180 640L270 510z",
            "M290 790L160 820L260 680z",
        ]
    )
    return (
        spikes
        + path("lime", "M330 1000Q120 1060 60 900Q50 860 90 870Q180 940 300 800z")
        + path("lime", "M300 1050Q200 760 330 560Q230 400 340 280Q470 170 640 240Q830 270 830 420Q820 560 640 560Q720 700 700 1050z")
        + path("cream", "M480 1000Q440 760 560 640Q680 740 660 1000z")
        + stroke("M470 850H664M476 930H668M492 768H640", 8)
        + both(box("lime", 270, 970, 170, 100, 44))
        + path("lime", "M600 700Q700 690 740 740Q750 780 700 780L600 770z")
        + eye(610, 370, 1.4)
        + oval("ink", 760, 370, 11, 15)
        + oval("pink", 560, 460, 42, 30, line=7)
        + stroke("M650 480Q740 500 800 450", 10)
        + oval("green", 400, 330, 42, line=8)
        + oval("green", 370, 450, 32, line=8)
        + oval("green", 370, 720, 48, line=8)
        + oval("green", 390, 860, 38, line=8)
    )


def elephant():
    ears = both(path("grey", "M330 340Q120 250 95 450Q90 660 240 690Q330 690 350 560z") + path("pink", "M290 410Q170 360 155 470Q155 600 250 622Q300 610 300 540z", 8))
    return (
        ears
        + both(box("grey", 310, 860, 150, 200, 40) + path("cream", "M322 1060Q328 1010 355 1010Q385 1012 385 1060z", 7) + path("cream", "M388 1060Q388 1012 415 1010Q442 1012 448 1060z", 7))
        + path("grey", "M320 960Q300 690 500 680Q700 690 680 960Q500 1010 320 960z")
        + path("rose", "M330 800Q500 860 670 800L678 900Q500 960 322 900z")
        + star("yellow", 500, 880, 38, 7)
        + oval("grey", 500, 480, 215, 220)
        + both(oval("pink", 345, 560, 38, 28, line=7))
        + eyes(500, 450, 100, 1.15)
        + path("grey", "M440 520Q440 720 480 780Q560 850 660 790Q690 740 640 730Q580 750 562 700Q550 620 562 520Q500 480 440 520z")
        + stroke("M448 590Q500 612 556 590M452 655Q500 676 556 652", 8)
        + path("purple", "M380 290L500 60L620 290Q500 240 380 290z")
        + oval("yellow", 500, 62, 34)
        + oval("yellow", 500, 195, 28, line=7)
    )


def unicorn():
    mane = [("purple", 330, 330, 82), ("rose", 270, 460, 82), ("sky", 270, 600, 80), ("purple", 300, 730, 72)]
    return (
        path("rose", "M690 890Q860 760 900 900Q920 1040 800 1060Q840 960 690 980z")
        + path("purple", "M690 850Q830 700 930 800Q960 860 900 900Q840 850 700 930z")
        + both(box("cream", 330, 880, 105, 170, 30) + box("yellow", 330, 1015, 105, 50, 16))
        + path("cream", "M320 960Q290 700 440 690H600Q740 720 700 960Q500 1010 320 960z")
        + "".join(oval(*m) for m in mane)
        + path("yellow", "M470 270L560 50L580 280z")
        + stroke("M494 210L577 230M518 150L570 162", 8)
        + path("cream", "M390 330L360 190Q380 180 400 190L490 270z")
        + path("cream", "M370 760Q300 560 370 390Q440 260 590 290Q700 330 720 470Q850 500 850 610Q830 720 690 710Q610 700 590 680Q600 740 610 790z")
        + path("rose", "M400 330Q430 220 540 240Q600 260 600 320Q560 380 480 370Q470 440 400 440Q360 390 400 330z")
        + eye(600, 470, 1.3)
        + oval("pink", 600, 590, 42, 30, line=7)
        + oval("ink", 790, 580, 10, 14)
        + stroke("M700 655Q770 670 805 630", 9)
    )


def snail():
    return (
        path("lime", "M110 1060Q100 1000 220 1000H640Q700 980 690 820Q680 660 790 650Q920 660 910 800Q900 1040 740 1060z")
        + stroke("M740 670L700 520M840 670L870 510", 14)
        + oval("yellow", 698, 510, 38)
        + oval("yellow", 872, 500, 38)
        + oval("purple", 400, 760, 290)
        + oval("rose", 400, 770, 205)
        + oval("orange", 405, 785, 122)
        + oval("yellow", 410, 795, 52)
        + eyes(805, 775, 45, 0.95)
        + stroke("M770 850Q810 885 850 850", 9)
        + oval("coral", 735, 850, 26, 20, line=7)
    )


def robot():
    return (
        both(box("grey", 370, 930, 85, 110) + path("red", "M330 1070Q330 1010 410 1010Q480 1010 480 1070z"))
        + both(path("grey", "M320 740Q190 760 200 880H255Q260 810 330 810z") + path("red", "M175 880H285V930H255V905H205V930H175z", 8))
        + box("sky", 310, 690, 380, 280, 50)
        + box("cream", 365, 745, 270, 110, 20)
        + oval("red", 420, 800, 30, line=7)
        + oval("yellow", 500, 800, 30, line=7)
        + oval("green", 580, 800, 30, line=7)
        + stroke("M400 905H600", 12)
        + box("grey", 440, 630, 120, 70)
        + stroke("M500 280V190", 16)
        + oval("yellow", 500, 170, 46)
        + both(box("red", 190, 400, 70, 130, 24))
        + box("sky", 240, 270, 520, 370, 90)
        + box("ice", 300, 330, 400, 250, 60)
        + eyes(500, 430, 95, 1.3)
        + both(oval("pink", 355, 510, 34, 24, line=7))
        + grin(500, 500, 50, 50)
    )


def cupcake():
    return (
        path("rose", "M270 720H730L670 1060H330z")
        + stroke("M365 730L400 1055M455 730L470 1055M545 730L530 1055M635 730L600 1055", 9)
        + path("cream", "M240 740Q170 640 280 580Q300 560 330 565H670Q700 560 720 580Q830 640 760 740Q700 790 630 745Q560 800 500 745Q430 800 370 745Q300 790 240 740z")
        + path("pink", "M310 600Q230 500 350 430H650Q770 500 690 600Q500 660 310 600z")
        + path("cream", "M370 460Q310 370 420 310H580Q690 370 630 460Q500 510 370 460z")
        + path("pink", "M420 330Q400 240 500 200Q600 240 580 330Q500 360 420 330z")
        + oval("red", 500, 165, 62)
        + stroke("M505 105Q520 50 580 40", 10)
        + path("sky", "M400 390l50 20l-10 26l-50-20z", 6)
        + path("yellow", "M570 380l48-20l10 26l-48 20z", 6)
        + path("yellow", "M320 690l50 20l-10 26l-50-20z", 6)
        + path("sky", "M640 690l48-20l10 26l-48 20z", 6)
        + eyes(500, 545, 95, 1.1)
        + both(oval("coral", 335, 545, 36, 24, line=7))
        + grin(500, 580, 34, 34)
    )


def owl():
    return (
        both(path("orange", "M380 1050Q370 1000 420 1000Q470 1000 460 1050Q440 1070 420 1050Q400 1070 380 1050z"))
        + both(path("purple", "M290 330Q250 190 270 180Q380 210 430 290z"))
        + path("purple", "M500 250Q780 250 770 680Q760 1020 500 1020Q240 1020 230 680Q220 250 500 250z")
        + path("cream", "M500 620Q690 640 670 820Q650 990 500 990Q350 990 330 820Q310 640 500 620z")
        + stroke("M400 740q33 40 66 0M467 740q33 40 66 0M534 740q33 40 66 0M432 830q33 40 66 0M500 830q33 40 66 0M467 915q33 40 66 0", 8)
        + both(path("lilac", "M250 560Q160 760 260 930Q350 860 340 680z"))
        + both(oval("lilac", 385, 460, 138) + oval("white", 385, 460, 88) + oval("ink", 395, 462, 52, 58) + oval("white", 376, 440, 17, 20))
        + path("orange", "M500 490L455 545Q500 640 545 545z")
        + path("ink", "M330 215L500 130L670 215L500 300z")
        + path("red", "M400 245L500 298L600 245V310Q500 370 400 310z", 8)
        + path("red", "M330 215L500 130L670 215L500 300z")
        + stroke("M500 215Q640 200 690 330", 9)
        + oval("yellow", 692, 350, 26, 34, line=7)
    )


def bus():
    wheel = lambda x: oval("slate", x, 990, 82) + oval("ice", x, 990, 38, line=8)
    window = lambda x, w: box("sky", x, 540, w, 140, 22)
    return (
        path("yellow", "M120 960V500Q120 420 200 420H760Q820 420 840 480L880 700Q940 720 940 790V960Q940 990 910 990H150Q120 990 120 960z")
        + window(170, 140)
        + window(340, 140)
        + window(510, 140)
        + path("sky", "M690 540H790L825 690H690z")
        + box("red", 120, 750, 640, 60)
        + oval("ice", 895, 800, 32, line=8)
        + box("red", 850, 890, 110, 50, 18)
        + wheel(300)
        + wheel(740)
        + oval("tan", 240, 630, 42, line=8) + oval("ink", 226, 624, 6, 8) + oval("ink", 254, 624, 6, 8) + grin(240, 640, 14, 14, 6)
        + oval("pink", 410, 630, 42, line=8) + oval("ink", 396, 624, 6, 8) + oval("ink", 424, 624, 6, 8) + grin(410, 640, 14, 14, 6)
        + oval("lime", 580, 630, 42, line=8) + oval("ink", 566, 624, 6, 8) + oval("ink", 594, 624, 6, 8) + grin(580, 640, 14, 14, 6)
        + box("red", 250, 370, 380, 60, 20)
    )


def train():
    wheel = lambda x, r: oval("yellow", x, 1050 - r, r) + oval("red", x, 1050 - r, r * 0.42, line=8)
    return (
        oval("ice", 690, 170, 72) + oval("ice", 590, 100, 52) + oval("ice", 800, 90, 58)
        + box("purple", 110, 420, 290, 480, 20)
        + box("sky", 160, 510, 190, 170, 20)
        + box("orange", 80, 370, 350, 74, 24)
        + path("purple", "M640 520V350L600 280H790L750 350V520z")
        + box("orange", 590, 250, 210, 60, 20)
        + box("red", 370, 510, 460, 350, 60)
        + oval("cream", 800, 685, 132, 180)
        + eyes(800, 650, 52, 1.05)
        + grin(800, 715, 42, 44)
        + box("blue", 90, 840, 800, 80, 20)
        + path("orange", "M860 840H930L970 1040H850z")
        + wheel(230, 110)
        + wheel(500, 82)
        + wheel(720, 82)
        + box("yellow", 440, 510, 44, 350)
    )


def fish():
    return (
        path("yellow", "M720 600Q880 420 940 440Q960 600 900 640Q960 700 940 850Q860 860 720 700z")
        + path("yellow", "M380 420Q470 260 660 330Q640 420 600 450z")
        + path("yellow", "M430 860Q470 970 600 950Q600 880 570 840z")
        + oval("orange", 460, 645, 330, 245)
        + path("cream", "M365 413Q470 640 372 878Q440 896 500 888Q600 650 490 402Q420 398 365 413z")
        + path("cream", "M620 432Q700 640 632 852Q700 820 742 772Q800 640 735 510Q690 460 620 432z")
        + eye(255, 590, 1.6)
        + stroke("M160 715Q230 770 300 720", 10)
        + oval("coral", 320, 700, 38, 28, line=7)
        + path("yellow", "M520 640Q640 600 660 680Q640 770 520 720z")
        + stroke("M560 660L620 662M560 700L618 706", 7)
    )


def octopus():
    legs = (
        "M330 720Q180 720 160 860Q120 980 60 930Q30 970 90 1010Q230 1040 260 880Q290 830 380 850z",
        "M380 780Q300 920 250 1000Q210 1070 280 1080Q370 1060 410 900L460 830z",
    )
    return (
        both("".join(path("purple", d) for d in legs))
        + path("purple", "M430 800Q440 960 420 1050Q440 1110 500 1060Q560 1110 580 1050Q560 960 570 800z")
        + path("purple", "M500 210Q790 210 780 520Q780 640 700 760Q500 880 300 760Q220 640 220 520Q210 210 500 210z")
        + eyes(500, 560, 115, 1.45)
        + both(oval("pink", 315, 660, 46, 32, line=7))
        + grin(500, 640, 52, 56)
        + oval("lilac", 330, 370, 44, line=8)
        + oval("lilac", 430, 300, 32, line=8)
        + oval("lilac", 660, 400, 38, line=8)
        + path("ice", "M390 260Q400 130 500 130Q600 130 610 260Q500 220 390 260z")
        + path("blue", "M360 262Q500 190 640 262L636 312Q500 245 364 312z")
    )


def whale():
    return (
        path("ice", "M400 400Q400 250 300 230Q240 230 250 290Q200 230 250 180Q330 130 420 220Q510 130 590 180Q640 230 590 290Q600 230 540 230Q440 250 450 400z")
        + path("blue", "M760 720Q830 600 800 520Q730 440 780 400Q860 410 870 480Q900 410 970 420Q990 520 900 560Q920 760 820 880z")
        + path("blue", "M90 680Q100 390 420 390Q700 400 800 700L850 820Q760 980 480 980Q90 980 90 680z")
        + path("ice", "M98 740Q300 830 520 780Q640 760 810 880Q700 980 480 980Q130 980 98 740z")
        + stroke("M230 812L260 940M360 818L375 972M490 790L500 978M610 780L625 962", 9)
        + eye(290, 620, 1.5)
        + oval("pink", 390, 700, 44, 30, line=7)
        + stroke("M140 700Q200 750 260 715", 10)
        + path("navy", "M520 790Q600 760 660 860Q640 930 580 920Q520 880 520 790z")
    )


def turtle():
    return (
        path("lime", "M280 820Q150 960 230 1010Q330 1010 420 880z")
        + path("lime", "M600 860Q620 1010 730 1000Q790 950 720 800z")
        + path("lime", "M130 770Q60 790 70 830Q140 850 200 800z")
        + path("lime", "M700 700Q760 430 860 440Q970 470 950 610Q910 740 760 780z")
        + path("forest", "M140 800Q170 430 460 420Q740 430 770 800z")
        + path("yellow", "M460 500L560 560V670L460 730L360 670V560z")
        + path("orange", "M345 545L280 500Q200 590 180 720L340 680z")
        + path("orange", "M575 545L640 500Q710 590 735 720L580 680z")
        + path("tan", "M110 790H800Q820 860 760 870H150Q90 860 110 790z")
        + eye(860, 565, 1.4)
        + stroke("M860 670Q910 670 935 630", 10)
        + oval("pink", 800, 650, 34, 25, line=7)
        + path("red", "M770 500Q850 370 960 470L985 520Q960 540 935 510Q850 450 770 500z")
    )


def crab():
    claw = (
        stroke("M250 760Q130 700 150 570", 34)
        + path("red", "M150 590Q40 560 60 420Q90 330 170 340L160 460L230 370Q290 440 260 520Q230 590 150 590z")
    )
    legs = stroke("M260 880Q150 870 110 960M280 940Q180 960 160 1050M330 980Q260 1010 260 1080", 28)
    return (
        both(legs + claw + stroke("M410 620V500", 22))
        + path("red", "M500 590Q820 590 830 790Q800 1010 500 1010Q200 1010 170 790Q180 590 500 590z")
        + both(oval("white", 410, 460, 74) + stroke("M336 460a74 74 0 1 0 148 0a74 74 0 1 0 -148 0", 9) + oval("ink", 420, 465, 38, 44) + oval("white", 406, 448, 13, 15))
        + both(oval("pink", 320, 820, 48, 34, line=7))
        + path("cream", "M390 800H610Q600 910 500 910Q400 910 390 800z")
        + both(oval("orange", 300, 700, 34, line=8))
        + oval("orange", 500, 670, 38, line=8)
    )


def rocket():
    return (
        path("yellow", "M400 900Q360 1060 500 1150Q640 1060 600 900z")
        + path("orange", "M440 900Q420 1010 500 1070Q580 1010 560 900z")
        + both(path("red", "M350 660Q180 760 200 960Q290 890 390 890z"))
        + path("ice", "M500 90Q730 330 660 870H340Q270 330 500 90z")
        + path("red", "M500 90Q610 205 652 350Q500 400 348 350Q390 205 500 90z")
        + oval("blue", 500, 530, 125)
        + oval("tan", 500, 530, 88)
        + eyes(500, 520, 38, 0.8)
        + grin(500, 560, 26, 28, 8)
        + path("blue", "M322 730Q500 780 678 730L670 810Q500 850 332 810z")
        + box("grey", 380, 868, 240, 52, 14)
        + path("red", "M500 760Q540 760 535 900Q530 950 500 950Q470 950 465 900Q460 760 500 760z")
    )


def balloon():
    return (
        stroke("M330 760L400 930M670 760L600 930M440 800L450 930M560 800L550 930", 10)
        + path("red", "M500 100Q880 110 870 480Q840 690 640 820H360Q160 690 130 480Q120 110 500 100z")
        + path("yellow", "M500 100Q740 110 730 480Q710 690 590 820H410Q290 690 270 480Q260 110 500 100z")
        + path("blue", "M500 100Q610 110 600 480Q590 690 545 820H455Q410 690 400 480Q390 110 500 100z")
        + oval("tan", 440, 900, 52) + both(oval("tan", 408, 852, 22, line=8))
        + oval("tan", 560, 900, 52)
        + eyes(440, 895, 18, 0.4) + eyes(560, 895, 18, 0.4)
        + grin(440, 912, 14, 14, 6) + grin(560, 912, 14, 14, 6)
        + box("brown", 370, 930, 260, 170, 30)
        + box("orange", 355, 915, 290, 50, 20)
        + stroke("M455 970V1095M545 970V1095", 9)
    )


def bee():
    return (
        oval("ice", 560, 330, 115, 185, 18) + oval("ice", 740, 390, 95, 165, 48)
        + path("ink", "M880 620L960 660L880 700z")
        + oval("yellow", 540, 660, 370, 255)
        + path("brown", "M480 408Q560 660 482 912Q540 920 600 912Q690 660 600 406Q540 400 480 408z")
        + path("brown", "M710 438Q790 660 712 882Q770 860 810 830Q880 660 812 490Q770 456 710 438z")
        + stroke("M260 470Q230 330 150 320M370 430Q370 290 300 230", 13)
        + oval("orange", 142, 318, 38)
        + oval("orange", 292, 222, 38)
        + eyes(320, 620, 80, 1.4)
        + oval("coral", 215, 735, 42, 30, line=7) + oval("coral", 430, 735, 40, 30, line=7)
        + grin(322, 715, 45, 50)
    )


def butterfly():
    wing = (
        path("purple", "M480 560Q360 200 160 230Q30 270 70 470Q110 650 470 660z")
        + path("rose", "M470 660Q200 640 150 780Q130 960 280 980Q440 960 490 740z")
        + oval("yellow", 210, 390, 78)
        + oval("sky", 340, 500, 48, line=8)
        + oval("yellow", 280, 830, 58)
    )
    return (
        both(wing)
        + stroke("M470 400Q460 280 380 230M530 400Q540 280 620 230", 13)
        + oval("orange", 374, 222, 34) + oval("orange", 626, 222, 34)
        + oval("lime", 500, 740, 62, 250)
        + stroke("M442 700H558M440 780H560M446 860H554", 9)
        + oval("lime", 500, 480, 118, 112)
        + eyes(500, 470, 46, 0.95)
        + grin(500, 520, 28, 30, 8)
    )


GROUND = {
    "meadow": meadow, "beach": beach, "snowy": snowy, "space": space,
    "jungle": jungle, "party": party, "evening": evening, "farm": farm,
}
WATER = {"reef": reef, "treasure": treasure}
AIR = {"rainbow": rainbow, "starry": starry, "hills": hills}
SCENES = {**GROUND, **WATER, **AIR}

# name: (title, drawing, scene in the gallery, other scenes for the daily pictures)
SUBJECTS = {
    "cat": ("Ginger Cat", cat, "meadow", ["snowy", "evening", "party", "space"]),
    "puppy": ("Puppy", puppy, "beach", ["farm", "snowy", "party", "meadow"]),
    "bunny": ("Bunny", bunny, "farm", ["meadow", "evening", "jungle", "party"]),
    "bear": ("Honey Bear", bear, "jungle", ["snowy", "meadow", "evening", "beach"]),
    "fox": ("Little Fox", fox, "snowy", ["evening", "jungle", "farm", "space"]),
    "pig": ("Piglet", pig, "farm", ["beach", "party", "space", "meadow"]),
    "lion": ("Party Lion", lion, "party", ["jungle", "beach", "evening", "meadow"]),
    "panda": ("Panda", panda, "jungle", ["snowy", "party", "meadow", "space"]),
    "mouse": ("Mouse", mouse, "evening", ["space", "farm", "party", "snowy"]),
    "monkey": ("Cheeky Monkey", monkey, "jungle", ["space", "beach", "party", "farm"]),
    "koala": ("Koala", koala, "meadow", ["jungle", "beach", "evening", "snowy"]),
    "frog": ("Frog Prince", frog, "evening", ["meadow", "jungle", "party", "beach"]),
    "penguin": ("Penguin", penguin, "snowy", ["party", "beach", "space", "evening"]),
    "dinosaur": ("Dinosaur", dinosaur, "jungle", ["space", "beach", "party", "snowy"]),
    "elephant": ("Birthday Elephant", elephant, "party", ["jungle", "beach", "meadow", "farm"]),
    "unicorn": ("Unicorn", unicorn, "meadow", ["evening", "snowy", "space", "beach"]),
    "snail": ("Snail", snail, "meadow", ["farm", "jungle", "beach", "evening"]),
    "robot": ("Robot", robot, "space", ["beach", "party", "farm", "evening"]),
    "cupcake": ("Cupcake", cupcake, "party", ["space", "beach", "meadow", "snowy"]),
    "owl": ("Wise Owl", owl, "evening", ["jungle", "farm", "snowy", "party"]),
    "bus": ("School Bus", bus, "farm", ["beach", "snowy", "evening", "meadow"]),
    "train": ("Steam Train", train, "meadow", ["farm", "snowy", "evening", "beach"]),
    "fish": ("Fish", fish, "reef", ["treasure"]),
    "octopus": ("Captain Octopus", octopus, "treasure", ["reef"]),
    "whale": ("Whale", whale, "reef", ["treasure"]),
    "turtle": ("Turtle", turtle, "reef", ["treasure", "beach"]),
    "crab": ("Crab", crab, "beach", ["reef", "treasure"]),
    "rocket": ("Rocket", rocket, "starry", ["rainbow", "hills"]),
    "balloon": ("Hot Air Balloon", balloon, "hills", ["rainbow", "starry"]),
    "bee": ("Busy Bee", bee, "rainbow", ["hills", "starry"]),
    "butterfly": ("Butterfly", butterfly, "hills", ["rainbow", "starry"]),
}


def picture(subject: str, scene: str) -> str:
    art = SCENES[scene]() + SUBJECTS[subject][1]()
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" '
        f'stroke-linejoin="round" stroke-linecap="round">{art}</svg>'
    )
