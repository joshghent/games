"""Turn a map of numbered shapes into outlines that stay sharp at any zoom.

Neighbouring shapes share the very same line, so there are no gaps between them.
src/paint/shapes.ts reads what pack_shapes writes.
"""

import cv2
import numpy as np
from scipy import ndimage

STEPS = 8
OUTSIDE = -1


def shared_lines(region: np.ndarray) -> list[tuple[np.ndarray, int, int]]:
    """Every line between two shapes as (corner points, shape on its left, shape on its right)."""
    tall, wide = region.shape
    padded = np.full((tall + 2, wide + 2), OUTSIDE, np.int64)
    padded[1:-1, 1:-1] = region
    span = wide + 1
    # Going right along a corner row, the shape above is on the left. Going down, the one after is.
    ys, xs = np.nonzero(padded[:-1, 1:-1] != padded[1:, 1:-1])
    across = np.stack([ys * span + xs, ys * span + xs + 1, padded[ys, xs + 1], padded[ys + 1, xs + 1]], 1)
    ys, xs = np.nonzero(padded[1:-1, :-1] != padded[1:-1, 1:])
    down = np.stack([ys * span + xs, (ys + 1) * span + xs, padded[ys + 1, xs + 1], padded[ys + 1, xs]], 1)
    edges = np.concatenate([across, down])
    ends = np.concatenate([edges[:, 0], edges[:, 1]])
    order = np.argsort(ends, kind="stable")
    first = np.searchsorted(ends[order], np.arange((tall + 1) * span + 1)).tolist()
    order = (order % len(edges)).tolist()
    starts, stops, lefts, rights = (edges[:, i].tolist() for i in range(4))
    used = bytearray(len(edges))

    def walk(edge: int, corner: int) -> tuple[np.ndarray, int, int]:
        forward = starts[edge] == corner
        sides = (lefts[edge], rights[edge]) if forward else (rights[edge], lefts[edge])
        path = [corner]
        while True:
            used[edge] = 1
            corner = stops[edge] if starts[edge] == corner else starts[edge]
            path.append(corner)
            near = order[first[corner] : first[corner + 1]]
            if len(near) != 2 or corner == path[0]:
                break
            edge = near[0] if near[1] == edge else near[1]
            if used[edge]:
                break
        points = np.array(path)
        return np.stack([points % span, points // span], 1).astype(np.float64), *sides

    lines = []
    degree = np.diff(first)
    for corner in np.flatnonzero(degree > 2).tolist():
        for edge in order[first[corner] : first[corner + 1]]:
            if not used[edge]:
                lines.append(walk(edge, corner))
    for edge in range(len(edges)):
        if not used[edge]:
            lines.append(walk(edge, starts[edge]))
    return lines


def rounded(points: np.ndarray, smooth: float) -> np.ndarray:
    """Iron out the pixel steps, holding the ends of a line still."""
    if smooth <= 0 or len(points) < 4:
        return points
    if np.array_equal(points[0], points[-1]):
        loop = ndimage.gaussian_filter1d(points[:-1], smooth, axis=0, mode="wrap")
        return np.concatenate([loop, loop[:1]])
    reach = min(len(points) - 1, int(smooth * 4) + 1)
    before = 2 * points[0] - points[reach:0:-1]
    after = 2 * points[-1] - points[-2 : -reach - 2 : -1]
    longer = ndimage.gaussian_filter1d(np.concatenate([before, points, after]), smooth, axis=0)
    calm = longer[reach : reach + len(points)]
    calm[[0, -1]] = points[[0, -1]]
    return calm


def thinned(points: np.ndarray, slack: float) -> np.ndarray:
    closed = np.array_equal(points[0], points[-1])
    if closed and len(points) > 8:
        half = len(points) // 2
        parts = [points[: half + 1], points[half:]]
    else:
        parts = [points]
    kept = [cv2.approxPolyDP(part.astype(np.float32).reshape(-1, 1, 2), slack, False).reshape(-1, 2) for part in parts]
    return np.concatenate([kept[0], *[part[1:] for part in kept[1:]]])


def outlines_of(cover: np.ndarray, scale: float, slack: float = 0.12) -> list[np.ndarray]:
    """The edges of painted-on ink, from how much of each pixel it covers."""
    from skimage import measure

    loops = []
    for loop in measure.find_contours(np.pad(cover, 1), 0.5):
        points = (loop[:, ::-1] - 0.5) / scale
        if len(points) > 6 and np.ptp(points, axis=0).max() > 0.8:
            loops.append(thinned(points, slack))
    return loops


def pack_shapes(region: np.ndarray, count: int, smooth: float, slack: float, white=(), ink=()) -> bytes:
    lines = shared_lines(region)
    out = bytearray()
    pen = [0, 0]

    def number(value: int) -> None:
        while value > 127:
            out.append(value & 127 | 128)
            value >>= 7
        out.append(value)

    def draw(points: np.ndarray) -> None:
        spots = np.round(points * STEPS).astype(int).tolist()
        number(len(spots))
        for spot in spots:
            for axis in (0, 1):
                step = spot[axis] - pen[axis]
                number(step * 2 if step >= 0 else -step * 2 - 1)
            pen[:] = spot

    number(len(lines))
    around: list[list[tuple[int, tuple, tuple]]] = [[] for _ in range(count)]
    for i, (points, left, right) in enumerate(lines):
        edge = OUTSIDE in (left, right)
        draw(thinned(points if edge else rounded(points, smooth), slack))
        a, b = tuple(points[0]), tuple(points[-1])
        if left != OUTSIDE:
            around[left].append((i * 2, a, b))
        if right != OUTSIDE:
            around[right].append((i * 2 + 1, b, a))
    number(count)
    for own in around:
        leaving: dict[tuple, list] = {}
        for step in own:
            leaving.setdefault(step[1], []).append(step)
        rings = []
        for step in own:
            if step not in leaving.get(step[1], []):
                continue
            ring, home = [], step[1]
            here = home
            while leaving.get(here):
                ref, _, here = leaving[here].pop()
                ring.append(ref)
                if here == home:
                    break
            rings.append(ring)
        number(len(rings))
        for ring in rings:
            number(len(ring))
            for ref in ring:
                number(ref)
    for loops in (white, ink):
        number(len(loops))
        for loop in loops:
            draw(loop)
    return bytes(out)
