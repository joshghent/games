# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "pillow", "resvg-py", "scipy"]
# ///
"""Turn the cartoons in cartoon_art.py into paint-by-numbers sheets."""

import io
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import resvg_py
from PIL import Image
from scipy import ndimage

from cartoon_art import HEIGHT, INK, PALETTE, SUBJECTS, WHITE, WIDTH, picture

OUTPUT = Path("public/cartoons")
LIST = Path("src/paint/cartoons.json")
SMALLEST_RADIUS = 12
PRINTED = 2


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
    """Hand patches too small to tap to the nearest patch, of the same colour if there is one."""
    radii, _ = radii_of(region, len(colours))
    big = [i + 1 for i, radius in enumerate(radii) if radius >= SMALLEST_RADIUS]
    owner = np.zeros(len(colours) + 1, np.int32)
    owner[big] = big
    nearby: dict = {}

    def nearest_of(colour: int | None) -> tuple[np.ndarray, np.ndarray]:
        if colour not in nearby:
            patches = [b for b in big if colour is None or colours[b - 1] == colour]
            nearby[colour] = ndimage.distance_transform_edt(~np.isin(region, patches), return_indices=True)
        return nearby[colour]

    for i in range(1, len(colours) + 1):
        if owner[i]:
            continue
        same = any(colours[b - 1] == colours[i - 1] for b in big)
        for colour, limit in ([(colours[i - 1], 120)] if same else []) + [(None, None)]:
            away, spots = nearest_of(colour)
            ys, xs = np.nonzero(region == i)
            nearest = away[ys, xs].argmin()
            if limit is None or away[ys[nearest], xs[nearest]] <= limit:
                owner[i] = region[tuple(spots[:, ys[nearest], xs[nearest]])]
                break
    renumber = np.zeros(len(colours) + 1, np.int32)
    renumber[big] = np.arange(1, len(big) + 1)
    return renumber[owner[region]], [colours[b - 1] for b in big]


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


def build(job: tuple[str, str]) -> dict:
    subject, scene = job
    name = f"{subject}-{scene}"
    svg = picture(subject, scene)
    pixels = rasterise(svg)
    region, colours = drop_slivers(*split(pixels))
    radii, spots = radii_of(region, len(colours))
    if len(colours) + PRINTED > 255:
        raise SystemExit(f"{name} has too many regions")
    ids = np.where(region > 0, region + PRINTED - 1, (pixels == rgb_number(WHITE)).astype(np.int32))
    area = np.bincount(region.ravel(), minlength=len(colours) + 1)[1:]
    used = sorted(set(colours), key=lambda c: -sum(int(a) for a, own in zip(area, colours) if own == c))
    (OUTPUT / f"{name}.bin").write_bytes(pack(ids.astype(np.int32)))
    (OUTPUT / f"{name}.svg").write_text(svg)
    return {
        "id": name,
        "title": SUBJECTS[subject][0],
        "width": WIDTH,
        "height": HEIGHT,
        "colours": [f"#{c:06x}" for c in used],
        "regions": [
            [used.index(c), int(x), int(y), round(float(r))] for c, (y, x), r in zip(colours, spots, radii)
        ],
    }


def daily_order() -> list[tuple[str, str]]:
    """Spread the pictures so the same subject or scene does not come round too soon."""
    left = [(subject, scene) for subject, entry in SUBJECTS.items() for scene in entry[3]]
    order: list[tuple[str, str]] = []
    subject_day: dict[str, int] = {}
    scene_day: dict[str, int] = {}
    while left:
        day = len(order)

        def wait(job: tuple[str, str]) -> float:
            subject, scene = job
            more = sum(1 for other in left if other[0] == subject)
            return (
                min(day - subject_day.get(subject, -40), 12) * 3
                + min(day - scene_day.get(scene, -40), 5) * 4
                + more
            )

        best = max(left, key=wait)
        left.remove(best)
        order.append(best)
        subject_day[best[0]] = scene_day[best[1]] = day
    return order


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for old in OUTPUT.iterdir():
        old.unlink()
    gallery = [(subject, entry[2]) for subject, entry in SUBJECTS.items()]
    daily = daily_order()
    with ProcessPoolExecutor() as pool:
        built = list(pool.map(build, gallery + daily))
    for item in built:
        print(item["id"], len(item["colours"]), "colours", len(item["regions"]), "shapes")
    LIST.write_text(
        json.dumps({"gallery": built[: len(gallery)], "daily": built[len(gallery) :]}, separators=(",", ":"))
    )


if __name__ == "__main__":
    main()
