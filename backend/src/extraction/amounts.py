"""Parse spoken shagun amounts: "ikkis sau", "dhai hazaar", "5 hazaar 1 sau", "₹1,100".

Used to double-check the LLM. Returns None when it can't parse with confidence,
rather than guessing.
"""

import re
from typing import Optional

from resolver.normalise import clean, phonetic_key

_UNITS = {
    # Hindi / Hinglish
    "ek": 1, "do": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "chhah": 6, "che": 6, "saat": 7, "aath": 8, "nau": 9, "das": 10,
    "gyarah": 11, "barah": 12, "baarah": 12, "terah": 13, "chaudah": 14, "pandrah": 15,
    "solah": 16, "satrah": 17, "atharah": 18, "unnis": 19, "bees": 20, "ikkis": 21,
    "baais": 22, "teis": 23, "chaubis": 24, "pachchis": 25, "tees": 30, "ikattis": 31,
    "chalis": 40, "chaalis": 40, "pachas": 50, "pachaas": 50, "ikyavan": 51,
    "saath": 60, "sattar": 70, "assi": 80, "nabbe": 90,
    # English
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7,
    "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12, "fifteen": 15,
    "twenty": 20, "twentyone": 21, "twentyfive": 25, "thirty": 30, "forty": 40,
    "fifty": 50, "fiftyone": 51, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}
_SCALES = {
    "sau": 100, "so": 100, "hundred": 100,
    "hazar": 1000, "hazaar": 1000, "hajar": 1000, "thousand": 1000, "k": 1000,
    "lakh": 100_000, "lac": 100_000,
}
# Fractions that modify the number that follows: "dhai hazaar" = 2.5 × 1000
_FRACTIONS = {"dedh": 1.5, "dhai": 2.5, "dhaai": 2.5, "adhai": 2.5}
_OFFSETS = {"sava": 0.25, "saadhe": 0.5, "sadhe": 0.5, "paune": -0.25}
_FILLERS = {"rs", "rupees", "rupaye", "rupay", "rupiya", "inr", "and", "aur", "only"}

# Spoken words vary in spelling, so look them up by phonetic key
_UNIT_KEYS = {phonetic_key(w): v for w, v in _UNITS.items()}
_SCALE_KEYS = {phonetic_key(w): v for w, v in _SCALES.items()}
_FRACTION_KEYS = {phonetic_key(w): v for w, v in _FRACTIONS.items()}
_OFFSET_KEYS = {phonetic_key(w): v for w, v in _OFFSETS.items()}
_FILLER_KEYS = {phonetic_key(w) for w in _FILLERS}


def parse_amount(spoken: Optional[str]) -> Optional[int]:
    if not spoken:
        return None
    text = clean(spoken.replace(",", "").replace("₹", " "))
    if not text:
        return None
    # "21k" → "21 k"
    text = re.sub(r"(\d)([a-z])", r"\1 \2", text)

    total = 0.0
    current: Optional[float] = None
    offset = 0.0
    for token in text.split():
        key = phonetic_key(token) if not token.isdigit() else token
        if token.isdigit():
            value: Optional[float] = float(token)
        else:
            value = _UNIT_KEYS.get(key) or _FRACTION_KEYS.get(key)

        if value is not None:
            if current is not None and current < 100 and current % 10 == 0 and value < 10:
                current += value  # "twenty one" → 21
                continue
            if current is not None:
                return None  # two numbers in a row ("do teen"): ambiguous
            current = value + offset
            offset = 0.0
        elif key in _OFFSET_KEYS:
            offset = _OFFSET_KEYS[key]
        elif key in _SCALE_KEYS:
            scale = _SCALE_KEYS[key]
            base = (current if current is not None else 1) + offset
            offset = 0.0
            if scale == 100:
                current = base * 100
            else:
                total += base * scale
                current = None
        elif key in _FILLER_KEYS:
            continue
        else:
            return None  # unknown word: don't guess

    if current is not None:
        total += current
    if total <= 0 or total != int(total):
        return None
    return int(total)
