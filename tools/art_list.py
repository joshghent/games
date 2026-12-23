"""Every paint-by-numbers picture: name, title, and how to draw it."""

import art_scenes as scenes
from art_bouquets import bouquet
from art_kit import picture_svg

GALLERY = {
    "red-lilies": ("Red Lilies", scenes.lilies, 1, "red", "teal"),
    "potting-table": ("The Potting Table", scenes.potting, 2, "pink", "red"),
    "ginger-cat": ("Cat on the Windowsill", scenes.cat_window, 11, "orange", "teal"),
    "rose-cottage": ("Rose Cottage", scenes.cottage, 3, "pink", "orange"),
    "sunflower-jug": ("Sunflowers in a Jug", bouquet, 3, "sunflower", "gold", "lavender", "violet", "jug", "sky", "disc", "teal", "wood", ("books", None)),
    "koi-pond": ("Koi Pond", scenes.kois, 5, "orange", "red"),
    "kingfisher": ("Kingfisher in Blossom", scenes.perched, 6, "kingfisher", "pink", "sky"),
    "scarlet-parrot": ("Scarlet Parrot", scenes.parrot, 15, "red", "blue"),
    "afternoon-tea": ("Afternoon Tea", scenes.tea_table, 12, "blue", "pink"),
    "harbour-day": ("Down at the Harbour", scenes.harbour, 7, ("red", "blue")),
    "rose-vase": ("Pink Roses", bouquet, 2, "rose", "pink", "daisy", "cream", "vase", "teal", "wallpaper", "cream", "blue", (None, "tea")),
    "blue-butterfly": ("Blue Butterfly", scenes.butterflies, 4, "blue", "dahlia", "pink", "lime"),
    "sea-turtle": ("Sea Turtle", scenes.turtle_reef, 14, "pink", "orange"),
    "balloon-fields": ("Balloons over Lavender", scenes.balloons, 8, "red", "violet"),
    "forest-hedgehog": ("Hedgehog and Toadstools", scenes.mushrooms, 10, "red", "hedgehog"),
    "patchwork-owl": ("Patchwork Owl", scenes.owl, 16, "violet", "teal"),
    "cactus-shelf": ("Cactus Shelves", scenes.cactus_shelf, 13, "orange", ("teal", "pink", "blue")),
    "winter-village": ("Winter Village", scenes.winter, 9, "red"),
    "violet-mandala": ("Violet Mandala", scenes.mandala, 17, "violet", "teal", "pink"),
    "poppy-jar": ("Poppies in a Jar", bouquet, 4, "poppy", "red", "daisy", "cream", "glass", "teal", "panelled", "sky", "red", (None, "fruits")),
    "robin": ("Robin", scenes.perched, 21, "robin", "red", "teal"),
    "tulip-window": ("Tulips by the Window", bouquet, 6, "tulip", "orange", "bud", "pink", "vase", "blue", "window", "teal", "wood", (None, "books")),
    "dahlia-basket": ("Basket of Dahlias", bouquet, 5, "dahlia", "violet", "blossom", "pink", "basket", "pink", "disc", "orange", "green", ("berries", None)),
    "sunset-harbour": ("Harbour at Sunset", scenes.harbour, 22, ("gold", "teal"), True),
    "lily-window": ("Lilies and Lemons", bouquet, 1, "lily", "red", "bud", "red", "jug", "blue", "window", "violet", "wood", ("lemons", None)),
    "snail-wood": ("Snail in the Wood", scenes.mushrooms, 23, "orange", "snail"),
    "sunny-mandala": ("Sunny Mandala", scenes.mandala, 25, "gold", "orange", "teal"),
    "daisy-jar": ("Daisies and Lavender", bouquet, 7, "daisy", "cream", "lavender", "violet", "glass", "pink", "wallpaper", "green", "pink", ("tea", None)),
}

FLOWER_NAMES = {
    "lily": "Lilies", "rose": "Roses", "sunflower": "Sunflowers", "dahlia": "Dahlias",
    "daisy": "Daisies", "poppy": "Poppies", "blossom": "Blossom", "tulip": "Tulips",
}
RAMP_NAMES = {
    "red": "Red", "pink": "Pink", "orange": "Orange", "gold": "Golden", "cream": "White",
    "violet": "Violet", "blue": "Blue", "teal": "Teal", "sky": "Sky Blue", "lime": "Lime", "green": "Green",
}


def daily_bouquets():
    vessels = [("jug", "teal"), ("vase", "violet"), ("basket", "blue"), ("glass", "red"), ("vase", "orange"), ("jug", "pink"), ("glass", "blue")]
    settings = [("wallpaper", "sky"), ("window", "orange"), ("disc", "pink"), ("panelled", "green"), ("window", "pink"), ("disc", "violet"), ("wallpaper", "lime"), ("panelled", "orange")]
    cloths = ["wood", "blue", "violet", "wood", "green", "pink", "teal", "red", "orange"]
    asides = [("lemons", None), (None, "berries"), ("tea", None), (None, "fruits"), ("books", None), (None, "lemons"), ("berries", None), (None, "tea"), ("fruits", None), (None, "books"), ("fruits", "tea")]
    seconds = [("lavender", "violet"), ("daisy", "cream"), ("bud", "pink"), ("blossom", "gold"), ("lavender", "blue"), ("daisy", "pink")]
    colours = {
        "lily": ["orange", "pink", "gold", "violet", "cream"], "rose": ["red", "gold", "violet", "orange", "cream"],
        "sunflower": ["orange", "red", "gold", "pink"], "dahlia": ["red", "orange", "pink", "gold", "blue"],
        "daisy": ["pink", "gold", "sky", "violet"], "poppy": ["orange", "pink", "gold", "violet"],
        "blossom": ["red", "violet", "orange", "sky"], "tulip": ["red", "violet", "gold", "pink", "cream"],
    }
    number = 0
    for flower, ramps in colours.items():
        for ramp in ramps:
            pick = lambda options, step: options[(number * step + number // len(options)) % len(options)]
            second, second_ramp = pick(seconds, 1)
            if second == flower:
                second, second_ramp = "bud", "pink"
            if second_ramp == ramp:
                second_ramp = "sky" if ramp != "sky" else "gold"
            vessel, setting = pick(vessels, 1), pick(settings, 3)
            title = f"{RAMP_NAMES[ramp]} {FLOWER_NAMES[flower]}"
            args = (100 + number, flower, ramp, second, second_ramp, *vessel, *setting, pick(cloths, 2), pick(asides, 1))
            yield f"daily-{flower}-{ramp}", (title, bouquet, *args)
            number += 1


def daily_scenes():
    sets = [
        ("Three Lilies", scenes.lilies, [("pink", "sky"), ("orange", "violet"), ("gold", "blue"), ("violet", "lime")]),
        ("At the Potting Table", scenes.potting, [("violet", "blue"), ("red", "teal")]),
        ("A Cottage Garden", scenes.cottage, [("blue", "red"), ("violet", "teal"), ("red", "brown")]),
        ("Butterfly Garden", scenes.butterflies, [("orange", "daisy", "sky", "teal"), ("violet", "poppy", "red", "gold"), ("red", "sunflower", "gold", "sky"), ("teal", "lily", "pink", "cream"), ("pink", "rose", "violet", "lime")]),
        ("Koi and Water Lilies", scenes.kois, [("red", "blue"), ("gold", "orange"), ("violet", "red")]),
        ("Garden Bird", scenes.perched, [("bluetit", "cream", "pink"), ("cardinal", "sky", "cream"), ("goldfinch", "violet", "sky"), ("kingfisher", "gold", "teal"), ("robin", "cream", "sky"), ("bluetit", "red", "gold"), ("goldfinch", "pink", "teal")]),
        ("Boats in the Harbour", scenes.harbour, [(("violet", "orange"),), (("pink", "teal"), True), (("green", "gold"),)]),
        ("Up, Up and Away", scenes.balloons, [("teal", "pink"), ("violet", "gold"), ("blue", "red"), ("pink", "violet")]),
        ("Snowy Evening", scenes.winter, [("green",), ("violet",), ("orange",)]),
        ("Toadstool Wood", scenes.mushrooms, [("violet", "hedgehog"), ("pink", "snail"), ("blue", "snail"), ("orange", "hedgehog")]),
        ("Cat Nap", scenes.cat_window, [("stone", "pink"), ("brown", "blue"), ("cream", "violet"), ("orange", "red")]),
        ("Tea and Cake", scenes.tea_table, [("violet", "green"), ("teal", "violet"), ("gold", "blue")]),
        ("Cactus Collection", scenes.cactus_shelf, [("pink", ("blue", "gold", "teal")), ("sky", ("orange", "red", "violet")), ("cream", ("violet", "teal", "orange")), ("violet", ("gold", "pink", "sky"))]),
        ("Under the Sea", scenes.turtle_reef, [("violet", "green"), ("red", "gold"), ("gold", "violet")]),
        ("Jungle Parrot", scenes.parrot, [("blue", "gold"), ("green", "red"), ("orange", "violet"), ("teal", "pink")]),
        ("Night Owl", scenes.owl, [("orange", "blue"), ("pink", "violet"), ("teal", "brown"), ("blue", "gold")]),
        ("Mandala", scenes.mandala, [("teal", "blue", "gold"), ("pink", "red", "violet"), ("green", "lime", "pink"), ("sky", "violet", "orange"), ("cream", "brown", "teal"), ("blue", "violet", "gold")]),
    ]
    seed = 300
    for title, draw, choices in sets:
        for i, args in enumerate(choices):
            seed += 1
            yield f"daily-{draw.__name__.replace('_', '-')}-{i + 1}", (title, draw, seed, *args)


DAILY = {**dict(daily_bouquets()), **dict(daily_scenes())}


def is_bouquet(name: str) -> bool:
    return DAILY[name][1] is bouquet


def kind_of(name: str) -> str:
    """Pictures of the same kind are kept apart in the calendar."""
    _, draw, *args = DAILY[name]
    return args[1] if is_bouquet(name) else draw.__name__


def draw(name: str) -> str:
    _, function, *args = {**GALLERY, **DAILY}[name]
    return picture_svg(function(*args))
