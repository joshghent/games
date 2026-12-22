# /// script
# requires-python = ">=3.12"
# ///
"""Write the quiz data: src/quiz/countries.json, src/quiz/languages.json and public/flags.

Country names, capitals and areas come from world-countries, flags from
flag-icons, population from the World Bank and the language samples from
the Universal Declaration of Human Rights.
"""

import csv
import io
import json
import re
import tarfile
import urllib.request
from html import unescape
from pathlib import Path

NPM = "https://registry.npmjs.org/{0}/-/{0}-{1}.tgz"
POPULATION = "https://raw.githubusercontent.com/datasets/population/main/data/population.csv"
COUNTRIES = Path("src/quiz/countries.json")
LANGUAGES = Path("src/quiz/languages.json")
FLAGS = Path("public/flags")

OBSERVERS = {"VA", "PS", "TW", "XK"}
HOME_NATIONS = {"gb-eng": "England", "gb-sct": "Scotland", "gb-wls": "Wales"}
RENAMED = {"TR": "Turkey"}
# Capitals that are shared, disputed or mid-move, so a quiz answer would be unfair.
NO_CAPITAL = {"BO", "GQ", "IL", "LK", "NR", "PS", "SZ", "VA", "XK", "ZA"}
# The Afghan flag is disputed: governments still use two different ones.
NO_FLAG = {"AF"}
WELL_KNOWN = set(
    """GB US FR DE IT ES PT IE NL BE CH AT SE NO DK FI IS GR TR PL RU UA CZ HU CA MX BR AR CL PE CO
    CU JM AU NZ CN JP KR IN PK TH VN ID SG MY PH EG MA ZA KE NG IL IR IQ SA AE gb-eng gb-sct gb-wls""".split()
)
OBSCURE = set(
    """AD AG BI BJ BN BT BZ CF CG CV DJ DM ER FM GA GD GM GN GQ GW GY KG KI KM KN LC LI LS MH ML MR MW
    NE NR PG PW SB SC SM SR ST SZ TD TG TJ TL TM TO TV VC VU WS""".split()
)

ARTICLES = [1, 3, 24]
# code in the UDHR package: (name, group of look-alikes, tier)
SAMPLES = {
    "fra": ("French", "romance", 0),
    "spa": ("Spanish", "romance", 0),
    "por_PT": ("Portuguese", "romance", 0),
    "ita": ("Italian", "romance", 0),
    "ron_2006": ("Romanian", "romance", 1),
    "cat": ("Catalan", "romance", 1),
    "lat": ("Latin", "romance", 1),
    "deu_1996": ("German", "germanic", 0),
    "nld": ("Dutch", "germanic", 0),
    "swe": ("Swedish", "germanic", 0),
    "dan": ("Danish", "germanic", 1),
    "isl": ("Icelandic", "germanic", 1),
    "afr": ("Afrikaans", "germanic", 1),
    "pol": ("Polish", "eastern", 0),
    "ces": ("Czech", "eastern", 1),
    "hrv": ("Croatian", "eastern", 1),
    "hun": ("Hungarian", "eastern", 1),
    "fin": ("Finnish", "northern", 1),
    "est": ("Estonian", "northern", 2),
    "lav": ("Latvian", "northern", 2),
    "lit": ("Lithuanian", "northern", 2),
    "cym": ("Welsh", "northern", 0),
    "gle": ("Irish", "northern", 1),
    "eus": ("Basque", "northern", 2),
    "ell_monotonic": ("Greek", "alphabets", 0),
    "hye": ("Armenian", "alphabets", 1),
    "kat": ("Georgian", "alphabets", 1),
    "heb": ("Hebrew", "alphabets", 0),
    "amh": ("Amharic", "alphabets", 1),
    "rus": ("Russian", "cyrillic", 0),
    "ukr": ("Ukrainian", "cyrillic", 1),
    "bul": ("Bulgarian", "cyrillic", 1),
    "khk": ("Mongolian", "cyrillic", 2),
    "arb": ("Arabic", "arabic", 0),
    "pes_1": ("Persian", "arabic", 1),
    "urd": ("Urdu", "arabic", 1),
    "hin": ("Hindi", "indian", 0),
    "ben": ("Bengali", "indian", 1),
    "tam": ("Tamil", "indian", 1),
    "pan": ("Punjabi", "indian", 1),
    "guj": ("Gujarati", "indian", 2),
    "sin": ("Sinhala", "indian", 2),
    "cmn_hans": ("Chinese", "asian", 0),
    "jpn": ("Japanese", "asian", 0),
    "kor": ("Korean", "asian", 0),
    "tha": ("Thai", "asian", 0),
    "khm": ("Khmer", "asian", 1),
    "mya": ("Burmese", "asian", 1),
    "vie": ("Vietnamese", "latin", 0),
    "ind": ("Indonesian", "latin", 1),
    "tgl": ("Tagalog", "latin", 1),
    "tur": ("Turkish", "latin", 0),
    "swh": ("Swahili", "latin", 1),
    "som": ("Somali", "latin", 2),
    "zul": ("Zulu", "latin", 2),
    "mlt": ("Maltese", "latin", 2),
}


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "games-quiz-fetch"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def package(name: str, version: str) -> tarfile.TarFile:
    return tarfile.open(fileobj=io.BytesIO(fetch(NPM.format(name, version))))


def read(tar: tarfile.TarFile, path: str) -> bytes:
    return tar.extractfile(f"package/{path}").read()


def tier_of(code: str) -> int:
    return 0 if code in WELL_KNOWN else 2 if code in OBSCURE else 1


def latest_population() -> dict[str, int]:
    rows = list(csv.DictReader(io.StringIO(fetch(POPULATION).decode())))
    year = max(row["Year"] for row in rows)
    print("population year", year)
    return {row["Country Code"]: int(float(row["Value"])) for row in rows if row["Year"] == year}


def build_countries() -> None:
    people = latest_population()
    flags = package("flag-icons", "7.9.0")
    FLAGS.mkdir(parents=True, exist_ok=True)
    out = []
    for row in json.loads(read(package("world-countries", "5.1.0"), "countries.json")):
        code = row["cca2"]
        if not row["unMember"] and code not in OBSERVERS:
            continue
        out.append(
            {
                "id": code.lower(),
                "name": RENAMED.get(code, row["name"]["common"]),
                "region": row["region"],
                "tier": tier_of(code),
                "capital": None if code in NO_CAPITAL else row["capital"][0],
                "people": people.get(row["cca3"]),
                "area": round(row["area"]),
                "flag": code not in NO_FLAG,
            }
        )
    out.sort(key=lambda country: country["name"])
    for code, name in HOME_NATIONS.items():
        out.append(
            {
                "id": code,
                "name": name,
                "region": "Europe",
                "tier": 0,
                "capital": None,
                "people": None,
                "area": None,
                "flag": True,
            }
        )
    for country in out:
        if country["flag"]:
            name = f"{country['id']}.svg"
            (FLAGS / name).write_bytes(read(flags, f"flags/4x3/{name}"))
    COUNTRIES.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(out), "countries")


def article(tar: tarfile.TarFile, code: str, number: int) -> str:
    page = read(tar, f"declaration/{code}.html").decode()
    body = re.search(rf'<article data-number="{number}">(.*?)</article>', page, re.S)
    text = re.search(r"<p>(.*?)</p>", body.group(1), re.S) if body else None
    return unescape(re.sub(r"<[^>]+>|\s+", " ", text.group(1))).strip() if text else ""


def build_languages() -> None:
    tar = package("udhr", "6.0.0")
    out = {
        "english": [article(tar, "eng", number) for number in ARTICLES],
        "languages": [
            {
                "name": name,
                "group": group,
                "tier": tier,
                "samples": [article(tar, code, number) for number in ARTICLES],
            }
            for code, (name, group, tier) in SAMPLES.items()
        ],
    }
    LANGUAGES.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(SAMPLES), "languages")


if __name__ == "__main__":
    build_countries()
    build_languages()
