# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "opencv-python-headless", "scipy"]
# ///
import csv
import json
import time
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage

CHOICES = Path("tools/paintings.csv")
SOURCES = Path("art/paint_sources")
OUTPUT = Path("public/paintings")
LIST = Path("src/paint/paintings.json")
OBJECT_URL = "https://collectionapi.metmuseum.org/public/collection/v1/objects/{}"
COLOURS = 16
EDGE_TRIM = 0.04
COLOUR_BOOST = 1.4
THUMB_SIDE = 360
LONG_SIDE = 900
SMALLEST_RADIUS = 5
SMALLEST_AREA = 140
MERGE_PASSES = 12


def brighten(image: np.ndarray) -> np.ndarray:
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB).astype(np.float32)
    low, high = np.percentile(lab[:, :, 0], (2, 98))
    lab[:, :, 0] = (lab[:, :, 0] - low) / max(1, high - low) * 235 + 12
    lab[:, :, 1:] = (lab[:, :, 1:] - 128) * COLOUR_BOOST + 128
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def flatten(image: np.ndarray, colours: int) -> tuple[np.ndarray, np.ndarray]:
    smooth = cv2.pyrMeanShiftFiltering(image, 8, 22)
    smooth = cv2.medianBlur(smooth, 5)
    lab = cv2.cvtColor(smooth, cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5)
    _, labels, centres = cv2.kmeans(lab, colours, None, criteria, 4, cv2.KMEANS_PP_CENTERS)
    index = labels.reshape(image.shape[:2]).astype(np.uint8)
    index = cv2.medianBlur(index, 5)
    return index, centres


def regions_of(index: np.ndarray) -> tuple[np.ndarray, int]:
    region = np.zeros(index.shape, np.int32)
    count = 0
    for colour in np.unique(index):
        labelled, found = ndimage.label(index == colour)
        region[labelled > 0] = labelled[labelled > 0] + count
        count += found
    return region, count


def edges_of(region: np.ndarray) -> np.ndarray:
    edge = np.zeros(region.shape, bool)
    edge[:, 1:] |= region[:, 1:] != region[:, :-1]
    edge[1:, :] |= region[1:, :] != region[:-1, :]
    edge[[0, -1], :] = True
    edge[:, [0, -1]] = True
    return edge


def merge_small(index: np.ndarray) -> np.ndarray:
    for _ in range(MERGE_PASSES):
        region, count = regions_of(index)
        ids = np.arange(1, count + 1)
        areas = ndimage.sum(np.ones_like(region), region, ids)
        reach = ndimage.distance_transform_edt(~edges_of(region))
        radii = ndimage.maximum(reach, region, ids)
        small = ids[(areas < SMALLEST_AREA) | (radii < SMALLEST_RADIUS)]
        if len(small) == 0:
            return index
        changed = index.copy()
        for rid in small:
            mask = region == rid
            ring = cv2.dilate(mask.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~mask
            neighbours = index[ring]
            if len(neighbours):
                changed[mask] = np.bincount(neighbours).argmax()
        index = changed
    return index


def run_lengths(region: np.ndarray) -> bytes:
    flat = region.ravel()
    starts = np.flatnonzero(np.diff(flat)) + 1
    starts = np.concatenate(([0], starts))
    lengths = np.diff(np.concatenate((starts, [len(flat)])))
    pairs = []
    for start, length in zip(starts, lengths):
        while length > 0:
            step = min(length, 65535)
            pairs.append((flat[start], step))
            length -= step
    return np.array(pairs, np.uint16).tobytes()


def build(source: Path, colours: int, out: Path) -> dict:
    image = cv2.imread(str(source))
    trim_y, trim_x = int(image.shape[0] * EDGE_TRIM), int(image.shape[1] * EDGE_TRIM)
    image = brighten(image[trim_y : image.shape[0] - trim_y, trim_x : image.shape[1] - trim_x])
    scale = LONG_SIDE / max(image.shape[:2])
    image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    index, centres = flatten(image, colours)
    index = merge_small(index)
    used = np.unique(index)
    lab = centres[used].astype(np.uint8).reshape(-1, 1, 3)
    rgb = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).reshape(-1, 3)
    order = np.argsort(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).reshape(-1, 3).sum(axis=1))[::-1]
    rank = {int(used[o]): n for n, o in enumerate(order)}
    index = np.vectorize(rank.get)(index).astype(np.uint8)
    region, count = regions_of(index)
    ids = np.arange(1, count + 1)
    reach = ndimage.distance_transform_edt(~edges_of(region))
    spots = ndimage.maximum_position(reach, region, ids)
    radii = ndimage.maximum(reach, region, ids)
    colour_of = ndimage.labeled_comprehension(index, region, ids, lambda v: v[0], np.uint8, 0)
    (out / f"{source.stem}.bin").write_bytes(run_lengths(region - 1))
    flat = np.array([rgb[order[c]] for c in index.ravel()], np.uint8).reshape(*index.shape, 3)
    cv2.imwrite(str(out / f"{source.stem}.png"), cv2.cvtColor(flat, cv2.COLOR_RGB2BGR))
    return {
        "id": source.stem,
        "width": int(index.shape[1]),
        "height": int(index.shape[0]),
        "colours": ["#%02x%02x%02x" % tuple(int(v) for v in rgb[o]) for o in order],
        "regions": [
            [int(c), int(x), int(y), round(float(r), 1)]
            for c, (y, x), r in zip(colour_of, spots, radii)
        ],
    }


def fetch(url: str) -> bytes:
    time.sleep(1.2)
    request = urllib.request.Request(url.replace(" ", "%20"), headers={"User-Agent": "games-picture-fetch"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def main() -> None:
    SOURCES.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    paintings = []
    with CHOICES.open() as file:
        for row in csv.DictReader(file):
            info = json.loads(fetch(OBJECT_URL.format(row["object"])))
            if not info["isPublicDomain"]:
                raise SystemExit(f"{row['object']} is not public domain")
            source = SOURCES / f"met-{row['object']}.jpg"
            if not source.exists():
                source.write_bytes(fetch(info["primaryImage"]))
            result = build(source, COLOURS, OUTPUT)
            flat = cv2.imread(str(OUTPUT / f"{source.stem}.png"))
            scale = THUMB_SIDE / max(flat.shape[:2])
            thumb = cv2.resize(flat, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
            cv2.imwrite(str(OUTPUT / f"{source.stem}.jpg"), thumb, [cv2.IMWRITE_JPEG_QUALITY, 82])
            (OUTPUT / f"{source.stem}.png").unlink()
            result["title"] = info["title"]
            result["artist"] = info["artistDisplayName"]
            paintings.append(result)
            print(source.stem, len(result["colours"]), "colours", len(result["regions"]), "regions")
    LIST.write_text(json.dumps(paintings, separators=(",", ":")))


if __name__ == "__main__":
    main()
