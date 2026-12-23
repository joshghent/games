# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow"]
# ///
"""Download the photos in tools/photos.csv from Wikimedia Commons into public/photos."""

import csv
import io
import json
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

CHOICES = Path("tools/photos.csv")
OUTPUT = Path("public/photos")
LIST = Path("src/years/photos.json")
API = "https://commons.wikimedia.org/w/api.php"
BATCH = 40
# Wikimedia asks downloaders to use its ready-made thumbnail sizes, not the originals.
THUMB_WIDTH = 1280
LONG_SIDE = 1000
FREE = re.compile(r"^(Public domain|CC0|CC BY \d\.\d)$")


def fetch(url: str, data: bytes | None = None) -> bytes:
    request = urllib.request.Request(url, data, {"User-Agent": "games-photo-fetch"})
    for _ in range(8):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(int(error.headers.get("Retry-After") or 5))
    raise SystemExit(f"still rate limited: {url}")


def look_up(files: list[str]) -> dict[str, dict]:
    query = {
        "action": "query",
        "titles": "|".join(f"File:{file}" for file in files),
        "prop": "imageinfo",
        "iiprop": "url|extmetadata",
        "iiextmetadatafilter": "LicenseShortName",
        "iiurlwidth": THUMB_WIDTH,
        "format": "json",
        "formatversion": 2,
    }
    answer = json.loads(fetch(API, urllib.parse.urlencode(query).encode()))
    return {
        page["title"].removeprefix("File:"): page["imageinfo"][0]
        for page in answer["query"]["pages"]
        if "imageinfo" in page
    }


def photo_id(row: dict) -> str:
    text = unicodedata.normalize("NFD", row["title"]).encode("ascii", "ignore").decode().lower()
    return "-".join(re.findall(r"[a-z0-9]+", text.replace("'", ""))[:5])


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with CHOICES.open() as file:
        rows = list(csv.DictReader(file, delimiter="|", quoting=csv.QUOTE_NONE))
    found = {}
    for start in range(0, len(rows), BATCH):
        found |= look_up([row["file"] for row in rows[start : start + BATCH]])
    missing = [row["file"] for row in rows if row["file"] not in found]
    if missing:
        raise SystemExit("not on Commons: " + ", ".join(missing))
    photos = []
    for row in rows:
        info = found[row["file"]]
        licence = info["extmetadata"]["LicenseShortName"]["value"]
        if not FREE.match(licence):
            raise SystemExit(f"{row['file']} is {licence}")
        name = photo_id(row)
        target = OUTPUT / f"{name}.jpg"
        if not target.exists():
            image = Image.open(io.BytesIO(fetch(info["thumburl"]))).convert("RGB")
            # Some prints carry a caption with the year on it.
            kept = 1 - float(row["cut_bottom"] or 0)
            image = image.crop((0, 0, image.width, int(image.height * kept)))
            image.thumbnail((LONG_SIDE, LONG_SIDE), Image.LANCZOS)
            image.save(target, "JPEG", quality=72, optimize=True)
            print(name, target.stat().st_size // 1024, "KB", flush=True)
            time.sleep(1)
        credit = row["credit"] + (f", {licence}" if licence.startswith("CC BY") else "")
        photos.append(
            {"id": name, "year": int(row["year"]), "title": row["title"], "credit": credit}
        )
    LIST.write_text(json.dumps(photos, ensure_ascii=False, indent=2) + "\n")
    print(len(photos), "photos")


if __name__ == "__main__":
    main()
