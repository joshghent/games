# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow"]
# ///
import csv
import io
import json
import time
import urllib.request
from pathlib import Path

from PIL import Image

CHOICES = Path("tools/pictures.csv")
OUTPUT = Path("public/pictures")
THUMBS = OUTPUT / "thumbs"
LIST = Path("src/jigsaw/pictures.json")
OBJECT_URL = "https://collectionapi.metmuseum.org/public/collection/v1/objects/{}"
LONG_SIDE = 1400
EDGE_TRIM = 0.03
THUMB_SIDE = 400


def fetch(url: str) -> bytes:
    time.sleep(1.2)
    request = urllib.request.Request(url.replace(" ", "%20"), headers={"User-Agent": "games-picture-fetch"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def save_resized(image: Image.Image, path: Path, side: int, quality: int) -> None:
    copy = image.copy()
    copy.thumbnail((side, side), Image.LANCZOS)
    copy.save(path, "JPEG", quality=quality, optimize=True, progressive=False)


def main() -> None:
    THUMBS.mkdir(parents=True, exist_ok=True)
    pictures = []
    with CHOICES.open() as file:
        for row in csv.DictReader(file):
            picture_id = f"met-{row['object']}"
            info = json.loads(fetch(OBJECT_URL.format(row["object"])))
            if not info["isPublicDomain"]:
                raise SystemExit(f"{picture_id} is not public domain")
            target = OUTPUT / f"{picture_id}.jpg"
            if not target.exists():
                image = Image.open(io.BytesIO(fetch(info["primaryImage"]))).convert("RGB")
                trim_x, trim_y = int(image.width * EDGE_TRIM), int(image.height * EDGE_TRIM)
                image = image.crop((trim_x, trim_y, image.width - trim_x, image.height - trim_y))
                save_resized(image, target, LONG_SIDE, 74)
                save_resized(image, THUMBS / target.name, THUMB_SIDE, 75)
            pictures.append(
                {
                    "id": picture_id,
                    "title": info["title"],
                    "artist": info["artistDisplayName"],
                    "theme": row["theme"],
                }
            )
            print(picture_id, target.stat().st_size // 1024, "KB", info["title"])
    LIST.write_text(json.dumps(pictures, indent=2) + "\n")


if __name__ == "__main__":
    main()
