# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "opencv-python-headless", "scipy"]
# ///
"""Trace the famous paintings in paintings.csv into paint-by-numbers sheets.

Paintings already in paintings.json are left alone. Progress is saved as shape numbers, so
tracing one again would spoil a half-painted picture. The met-* ones came from an older tracer.
"""

import csv
import hashlib
import json
import time
import urllib.parse
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage

from vectors import pack_shapes

CHOICES = Path("tools/paintings.csv")
SOURCES = Path("art/paint_sources")
OUTPUT = Path("public/paintings")
LIST = Path("src/paint/paintings.json")
FILE_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/{0}/{1}/{2}/1280px-{2}"
LONG_SIDE = 1000
THUMB_SIDE = 480
COLOUR_BOOST = 1.25


def fetch(row: dict) -> Path:
    if row["file"].startswith("public/"):
        return Path(row["file"])
    target = SOURCES / f"{row['id']}.jpg"
    if not target.exists():
        stored = row["file"].replace(" ", "_")
        digest = hashlib.md5(stored.encode()).hexdigest()
        url = FILE_URL.format(digest[0], digest[:2], urllib.parse.quote(stored))
        request = urllib.request.Request(url, headers={"User-Agent": "games-picture-fetch"})
        with urllib.request.urlopen(request, timeout=60) as response:
            target.write_bytes(response.read())
        time.sleep(4)
    return target


def load(source: Path, trim: float) -> np.ndarray:
    image = cv2.imread(str(source))
    tall, wide = image.shape[:2]
    y, x = int(tall * trim), int(wide * trim)
    image = image[y : tall - y, x : wide - x]
    scale = LONG_SIDE / max(image.shape[:2])
    image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB).astype(np.float32)
    low, high = np.percentile(lab[:, :, 0], (1, 99))
    lab[:, :, 0] = (lab[:, :, 0] - low) / max(1, high - low) * 228 + 18
    lab[:, :, 1:] = (lab[:, :, 1:] - 128) * COLOUR_BOOST + 128
    return np.clip(lab, 0, 255).astype(np.uint8)


def flatten(lab: np.ndarray, colours: int, smooth: float, fine: bool) -> tuple[np.ndarray, np.ndarray]:
    """Give every pixel one of a few colours, then round off the outlines."""
    calm = lab
    for _ in range(1 if fine else 3):
        calm = cv2.bilateralFilter(calm, 11, 34, 9)
    calm = cv2.pyrMeanShiftFiltering(calm, 6 if fine else 10, 10 if fine else 18)
    points = calm.reshape(-1, 3).astype(np.float32) * (0.8, 1.3, 1.3)
    points = points.astype(np.float32)
    cv2.setRNGSeed(1)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5)
    sample = points[:: max(1, len(points) // 120000)]
    _, _, centres = cv2.kmeans(sample, colours, None, criteria, 4, cv2.KMEANS_PP_CENTERS)
    votes = []
    for centre in centres:
        gap = ((points - centre) ** 2).sum(axis=1).reshape(lab.shape[:2])
        votes.append(cv2.GaussianBlur(np.exp(-gap / (90 if fine else 220)), None, smooth))
    return np.argmax(votes, axis=0).astype(np.int32), centres


def regions_of(index: np.ndarray) -> tuple[np.ndarray, int]:
    region = np.zeros(index.shape, np.int32)
    count = 0
    for colour in np.unique(index):
        labelled, found = ndimage.label(index == colour)
        region[labelled > 0] = labelled[labelled > 0] + count
        count += found
    return region, count


def reach_of(region: np.ndarray) -> np.ndarray:
    edge = np.zeros(region.shape, bool)
    edge[:, 1:] |= region[:, 1:] != region[:, :-1]
    edge[1:, :] |= region[1:, :] != region[:-1, :]
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    return ndimage.distance_transform_edt(~edge)


def merge_small(index: np.ndarray, centres: np.ndarray, smallest: float) -> np.ndarray:
    """Melt shapes that are too small to tap into the neighbour they look most like."""
    index = index.copy()
    limits = [smallest * step for step in (0.25, 0.5, 0.75)] + [smallest] * 40
    for limit in limits:
        region, count = regions_of(index)
        radii = ndimage.maximum(reach_of(region), region, np.arange(1, count + 1))
        small = np.flatnonzero(radii < limit) + 1
        if len(small) == 0:
            if limit == smallest:
                return index
            continue
        boxes = ndimage.find_objects(region)
        settled: set[int] = set()
        for rid in sorted(small, key=lambda r: radii[r - 1]):
            if rid in settled:
                continue
            ys, xs = boxes[rid - 1]
            box = (slice(max(0, ys.start - 1), ys.stop + 1), slice(max(0, xs.start - 1), xs.stop + 1))
            mask = region[box] == rid
            ring = ndimage.binary_dilation(mask) & ~mask
            near, touching = np.unique(index[box][ring], return_counts=True)
            own = centres[index[box][mask][0]]
            likeness = np.linalg.norm(centres[near] - own, axis=1) + 12
            index[box][mask] = near[np.argmax(touching**0.7 / likeness)]
            settled.update(np.unique(region[box][ring]).tolist())
    raise SystemExit("shapes did not settle")


def true_colours(lab: np.ndarray, index: np.ndarray, colours: int) -> tuple[np.ndarray, np.ndarray]:
    """Give each shape its own colour from the painting, then share out hundreds of them."""
    region, count = regions_of(index)
    ids = np.arange(1, count + 1)
    own = np.stack([ndimage.mean(lab[:, :, c], region, ids) for c in range(3)], 1).astype(np.float32)
    cv2.setRNGSeed(1)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.2)
    _, nearest, centres = cv2.kmeans(own, min(colours, count), None, criteria, 5, cv2.KMEANS_PP_CENTERS)
    return np.concatenate([[0], nearest.ravel()])[region].astype(np.int32), centres


def palette_order(lab: np.ndarray) -> np.ndarray:
    """Greys, then round the colour wheel, each from light to dark, so a long palette makes sense."""
    a, b = lab[:, 1].astype(float) - 128, lab[:, 2].astype(float) - 128
    family = np.where(np.hypot(a, b) < 9, -1, (np.degrees(np.arctan2(b, a)) % 360) // 30)
    return np.lexsort((-lab[:, 0].astype(float), family))


def build(row: dict, source: Path, out: Path = OUTPUT) -> dict:
    lab = load(source, float(row["trim"]))
    tones = int(row["tones"] or 0)
    index, centres = flatten(lab, tones or int(row["colours"]), float(row["smooth"]), tones > 0)
    index = merge_small(index, centres, float(row["smallest"]))
    if tones:
        index, _ = true_colours(lab, index, int(row["colours"]))
    used = np.unique(index)
    middle = np.array([[np.median(lab[index == c], axis=0)] for c in used], np.uint8)
    rgb = cv2.cvtColor(middle, cv2.COLOR_LAB2RGB).reshape(-1, 3)
    order = palette_order(middle[:, 0]) if tones else np.argsort(-rgb.astype(int).sum(axis=1))
    rank = np.zeros(index.max() + 1, np.int32)
    rank[used[order]] = np.arange(len(used))
    index, rgb = rank[index], rgb[order]
    region, count = regions_of(index)
    ids = np.arange(1, count + 1)
    reach = reach_of(region)
    spots = ndimage.maximum_position(reach, region, ids)
    radii = ndimage.maximum(reach, region, ids)
    (out / f"{row['id']}.bin").write_bytes(pack_shapes(region - 1, count, 2.2, 0.2))
    flat = cv2.cvtColor(rgb[index], cv2.COLOR_RGB2BGR)
    scale = THUMB_SIDE / max(flat.shape[:2])
    thumb = cv2.resize(flat, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(out / f"{row['id']}.jpg"), thumb, [cv2.IMWRITE_JPEG_QUALITY, 82])
    return {
        "id": row["id"],
        "width": index.shape[1],
        "height": index.shape[0],
        "colours": ["#%02x%02x%02x" % tuple(int(v) for v in c) for c in rgb],
        "regions": [
            [int(index[y, x]), int(x), int(y), round(float(r), 1)] for (y, x), r in zip(spots, radii)
        ],
        "title": row["title"],
        "artist": row["artist"],
    }


def main() -> None:
    SOURCES.mkdir(parents=True, exist_ok=True)
    paintings = json.loads(LIST.read_text())
    have = {painting["id"] for painting in paintings}
    with CHOICES.open() as file:
        rows = [row for row in csv.DictReader(file) if row["id"] not in have]
    sources = [fetch(row) for row in rows]
    with ProcessPoolExecutor() as pool:
        for painting in pool.map(build, rows, sources):
            print(painting["id"], len(painting["colours"]), "colours", len(painting["regions"]), "shapes")
            paintings.append(painting)
    LIST.write_text(json.dumps(paintings, separators=(",", ":")))


if __name__ == "__main__":
    main()
