# /// script
# requires-python = ">=3.12"
# ///
import csv
import shutil
import sys
from pathlib import Path

TAKES = Path("art/sfx_takes")
CHOICES = Path("tools/sfx_choices.csv")
OUTPUT = Path("public/sfx")


def main() -> None:
    chosen = {}
    if CHOICES.exists():
        with CHOICES.open() as file:
            chosen = {row["id"]: row["take"] for row in csv.DictReader(file)}
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for folder in sorted(p for p in TAKES.iterdir() if p.is_dir()):
        for old in OUTPUT.glob(f"{folder.name}-*.m4a"):
            old.unlink()
        for index, number in enumerate(chosen.get(folder.name, "1").split()):
            take = folder / f"take_{number}.m4a"
            if not take.exists():
                sys.exit(f"missing {take}")
            suffix = "" if index == 0 else f"-{index + 1}"
            shutil.copy(take, OUTPUT / f"{folder.name}{suffix}.m4a")
            print(f"{folder.name}{suffix}: {take.name}")


if __name__ == "__main__":
    main()
