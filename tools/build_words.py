# /// script
# dependencies = ["wordfreq"]
# ///
"""Write the Five Letters word lists to src/words/words.json.

Answers are the most common five-letter words that also appear in lower
case in the system dictionary, which drops names and places. Guesses add
every common five-letter word from wordfreq plus the dictionary's own
five-letter words. tools/words_blocked.txt removes rude, sad or American
spellings from the answers.
"""

import json
import re
from pathlib import Path

from wordfreq import top_n_list

ANSWER_COUNT = 1950
FIVE = re.compile(r"^[a-z]{5}$")
root = Path(__file__).resolve().parent.parent

dictionary = {w for w in Path("/usr/share/dict/words").read_text().split() if FIVE.match(w)}
blocked = set(Path(root / "tools/words_blocked.txt").read_text().split())
common = [w for w in top_n_list("en", 200000) if FIVE.match(w)]

answers = []
for word in common:
    if word in dictionary and word not in blocked and not word.endswith("s"):
        answers.append(word)
    if len(answers) == ANSWER_COUNT:
        break

guesses = sorted(set(common[:12000]) | dictionary | set(answers))
out = {"answers": sorted(answers), "guesses": [w for w in guesses if w not in set(answers)]}
(root / "src/words/words.json").write_text(json.dumps(out, separators=(",", ":")))
print(len(answers), "answers,", len(out["guesses"]), "extra guesses")
