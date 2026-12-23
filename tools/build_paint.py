# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "pillow", "resvg-py", "scipy"]
# ///
"""Turn the pictures in art_list.py into paint-by-numbers sheets."""

import io
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import resvg_py
from PIL import Image
from scipy import ndimage

from art_kit import HEIGHT, INK, RAMPS, WHITE, WIDTH
from art_list import DAILY, GALLERY, draw, is_bouquet, kind_of

OUTPUT = Path("public/paint")
LIST = Path("src/paint/sheets.json")
SMALLEST_RADIUS = 12
GROUP_RADIUS = 8
SAME_COLOUR_REACH = 45
GROUP_REACH = 12
PRINTED = 2
MOST_COLOURS = 20
MOST_REGIONS = 253
LABEL_GAP = 230
LABEL_ROOM = 24
THUMB_SCALE = 0.4


def rgb_number(colour: str) -> int:
    return int(colour[1:], 16)


def rasterise(svg: str) -> np.ndarray:
    crisp = svg.replace("<svg ", '<svg shape-rendering="crispEdges" ', 1)
    png = resvg_py.svg_to_bytes(svg_string=crisp, width=WIDTH)
    rgb = np.array(Image.open(io.BytesIO(bytes(png))).convert("RGB")).astype(np.int32)
    return (rgb[:, :, 0] << 16) | (rgb[:, :, 1] << 8) | rgb[:, :, 2]


def radii_of(region: np.ndarray, count: int) -> tuple[np.ndarray, list]:
    edge = np.zeros(region.shape, bool)
    edge[:, 1:] |= region[:, 1:] != region[:, :-1]
    edge[1:, :] |= region[1:, :] != region[:-1, :]
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    reach = ndimage.distance_transform_edt(~edge)
    ids = np.arange(1, count + 1)
    return ndimage.maximum(reach, region, ids), ndimage.maximum_position(reach, region, ids)


def split(pixels: np.ndarray) -> tuple[np.ndarray, list[int]]:
    """Number each separate patch of colour from 1. Printed pixels stay 0."""
    region = np.zeros(pixels.shape, np.int32)
    colours = []
    for colour in np.unique(pixels):
        if colour in (rgb_number(INK), rgb_number(WHITE)):
            continue
        labelled, found = ndimage.label(pixels == colour)
        region[labelled > 0] = labelled[labelled > 0] + len(colours)
        colours += [int(colour)] * found
    return region, colours


def drop_slivers(region: np.ndarray, colours: list[int]) -> tuple[np.ndarray, list[int]]:
    """Tie patches too small to tap to others, so that they are painted together.

    A small patch joins the nearest big one of its colour. With none close by, small patches of
    one colour form a group, such as the petals of a little flower. Specks go with the nearest
    of their colour at any distance, and change colour only when the picture has no other.
    """
    radii, _ = radii_of(region, len(colours))
    count = len(colours)
    owner = np.where(radii >= SMALLEST_RADIUS, np.arange(1, count + 1), 0)
    big = set(owner[owner > 0].tolist())
    half = region[::2, ::2]
    boxes = ndimage.find_objects(region)

    def pixels_of(i: int) -> tuple[np.ndarray, np.ndarray]:
        box = boxes[i - 1]
        ys, xs = np.nonzero(region[box] == i)
        return (ys + box[0].start) // 2, (xs + box[1].start) // 2

    def join_nearest(small: list[int], patches: list[int], limit: float) -> list[int]:
        if not small or not patches:
            return small
        away, spots = ndimage.distance_transform_edt(~np.isin(half, patches), return_indices=True)
        left = []
        for i in small:
            ys, xs = pixels_of(i)
            nearest = away[ys, xs].argmin()
            if away[ys[nearest], xs[nearest]] <= limit:
                owner[i - 1] = half[tuple(spots[:, ys[nearest], xs[nearest]])]
            else:
                left.append(i)
        return left

    specks = []
    for colour in sorted(set(colours)):
        own = [i for i in range(1, count + 1) if colours[i - 1] == colour]
        small = join_nearest([i for i in own if i not in big], [i for i in own if i in big], SAME_COLOUR_REACH)
        if not small:
            continue
        close = ndimage.distance_transform_edt(~np.isin(half, small)) <= GROUP_REACH
        clumps, _ = ndimage.label(close)
        groups: dict[int, list[int]] = {}
        for i in small:
            ys, xs = pixels_of(i)
            groups.setdefault(int(clumps[ys, xs].max()), []).append(i)
        loose = []
        for clump, group in groups.items():
            lead = max(group, key=lambda i: radii[i - 1])
            if clump and radii[lead - 1] >= GROUP_RADIUS:
                owner[np.array(group) - 1] = lead
            else:
                loose += group
        specks += join_nearest(loose, sorted({int(owner[i - 1]) for i in own} - {0}), np.inf)
    kept = sorted(set(owner[owner > 0].tolist()))
    join_nearest(specks, kept, np.inf)
    renumber = np.zeros(count + 1, np.int32)
    renumber[kept] = np.arange(1, len(kept) + 1)
    return renumber[np.concatenate(([0], owner))[region]], [colours[i - 1] for i in kept]


def as_seen(colour: int) -> np.ndarray:
    """A colour in Oklab, where distance matches how different two colours look. Hue counts more."""
    rgb = np.array([colour >> 16, colour >> 8 & 255, colour & 255]) / 255
    rgb = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    lms = np.cbrt(np.array([[0.4122, 0.5363, 0.0515], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.6300]]) @ rgb)
    lab = np.array([[0.2105, 0.7936, -0.0041], [1.9780, -2.4286, 0.4506], [0.0259, 0.7828, -0.8087]]) @ lms
    return lab * [1, 3, 3]


def fewer_colours(svg: str, region: np.ndarray, colours: list[int]) -> tuple[str, list[int]]:
    """Join the most alike colours until there are few enough to choose from."""
    area: dict[int, int] = {}
    for colour, count in zip(colours, np.bincount(region.ravel(), minlength=len(colours) + 1)[1:]):
        area[colour] = area.get(colour, 0) + int(count)
    paints = {rgb_number(colour): colour for ramp in RAMPS.values() for colour in ramp}

    seen = {colour: as_seen(colour) for colour in paints}

    def apart(a: int, b: int) -> float:
        return float(np.linalg.norm(seen[a] - seen[b]))

    for stray in [c for c in paints if c not in area and paints[c] in svg]:
        svg = svg.replace(paints[stray], paints[min(area, key=lambda c: apart(c, stray))])
    joined = {colour: colour for colour in area}
    while len(area) > MOST_COLOURS:
        a, b = min(((a, b) for a in area for b in area if a < b), key=lambda pair: apart(*pair))
        keep, drop = (a, b) if area[a] >= area[b] else (b, a)
        area[keep] += area.pop(drop)
        svg = svg.replace(paints[drop], paints[keep])
        joined = {colour: keep if now == drop else now for colour, now in joined.items()}
    return svg, [joined[colour] for colour in colours]


def labels_of(region: np.ndarray, radii: np.ndarray, spots: list) -> list[list[int]]:
    """Where to print each number: the roomiest spot, and more of them in a wide area."""
    labels = [[int(x), int(y), round(float(r))] for (y, x), r in zip(spots, radii)]
    small = region[::4, ::4]
    edge = np.zeros(region.shape, bool)
    edge[:, 1:] |= region[:, 1:] != region[:, :-1]
    edge[1:, :] |= region[1:, :] != region[:-1, :]
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    reach = ndimage.distance_transform_edt(~edge)[::4, ::4]
    areas = np.bincount(small.ravel(), minlength=len(labels) + 1)
    for i in np.flatnonzero(areas[1:] > 2500):
        ys, xs = np.nonzero((small == i + 1) & (reach >= LABEL_ROOM))
        room = reach[ys, xs]
        ys, xs = ys * 4, xs * 4
        x, y = labels[i][:2]
        while len(room):
            far = np.hypot(xs - x, ys - y) > LABEL_GAP
            ys, xs, room = ys[far], xs[far], room[far]
            if len(room):
                best = int(room.argmax())
                x, y = int(xs[best]), int(ys[best])
                labels[i] += [x, y, int(room[best])]
    return labels


def varint(value: int) -> bytes:
    out = bytearray()
    while value > 127:
        out.append(value & 127 | 128)
        value >>= 7
    out.append(value)
    return bytes(out)


def pack(ids: np.ndarray) -> bytes:
    """Rows of runs. See unpackRows in src/paint/sheet.ts, which reads this."""
    out = bytearray()
    last_values, last_starts = None, None
    for row in ids:
        starts = np.flatnonzero(np.diff(row)) + 1
        values = row[np.concatenate(([0], starts))]
        if last_values is not None and np.array_equal(values, last_values):
            shift = starts - last_starts
            if len(shift) == 0 or np.abs(shift).max() <= 127:
                out.append(0)
                out += shift.astype(np.int8).tobytes()
                last_starts = starts
                continue
        out += varint(len(values))
        lengths = np.diff(np.concatenate(([0], starts, [len(row)])))
        for value, length in zip(values, lengths):
            out.append(int(value))
            out += varint(int(length))
        last_values, last_starts = values, starts
    return bytes(out)


def build(name: str) -> dict:
    svg = draw(name)
    pixels = rasterise(svg)
    region, colours = drop_slivers(*split(pixels))
    svg, colours = fewer_colours(svg, region, colours)
    radii, spots = radii_of(region, len(colours))
    if len(colours) > MOST_REGIONS:
        raise SystemExit(f"{name} has too many regions: {len(colours)}")
    ids = np.where(region > 0, region + PRINTED - 1, (pixels == rgb_number(WHITE)).astype(np.int32))
    used = {colour: 0 for colour in colours}
    for colour, area in zip(colours, np.bincount(region.ravel(), minlength=len(colours) + 1)[1:]):
        used[colour] += int(area)
    order = sorted(used, key=lambda colour: -used[colour])
    (OUTPUT / f"{name}.bin").write_bytes(pack(ids.astype(np.int32)))
    thumb = resvg_py.svg_to_bytes(svg_string=svg, width=round(WIDTH * THUMB_SCALE))
    Image.open(io.BytesIO(bytes(thumb))).convert("RGB").save(OUTPUT / f"{name}.jpg", quality=80, optimize=True)
    return {
        "id": name,
        "title": {**GALLERY, **DAILY}[name][0],
        "width": WIDTH,
        "height": HEIGHT,
        "colours": [f"#{c:06x}" for c in order],
        "regions": [[order.index(c), *label] for c, label in zip(colours, labels_of(region, radii, spots))],
    }


def spread(left: list[str]) -> list[str]:
    """Keep pictures of the same kind as far apart as possible."""
    order: list[str] = []
    last: dict[str, int] = {}
    while left:
        kinds = [kind_of(name) for name in left]
        best = max(left, key=lambda name: min(len(order) - last.get(kind_of(name), -40), 9) * 2 + kinds.count(kind_of(name)))
        left = [name for name in left if name != best]
        last[kind_of(best)] = len(order)
        order.append(best)
    return order


def daily_order() -> list[str]:
    """Mix the bouquets evenly among the scenes."""
    placed = []
    for wanted in (True, False):
        group = spread([name for name in DAILY if is_bouquet(name) == wanted])
        placed += [((i + 0.5) / len(group), name) for i, name in enumerate(group)]
    return [name for _, name in sorted(placed)]


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    names = [*GALLERY, *daily_order()]
    with ProcessPoolExecutor() as pool:
        built = list(pool.map(build, names))
    before = json.loads(LIST.read_text()) if LIST.exists() else {}
    for old in {item["id"] for group in before.values() for item in group} - set(names):
        (OUTPUT / f"{old}.bin").unlink(missing_ok=True)
        (OUTPUT / f"{old}.jpg").unlink(missing_ok=True)
    for item in built:
        print(item["id"], len(item["colours"]), "colours", len(item["regions"]), "shapes")
    split_at = len(GALLERY)
    LIST.write_text(json.dumps({"gallery": built[:split_at], "daily": built[split_at:]}, separators=(",", ":")))


if __name__ == "__main__":
    main()
