"""Turn the many ways people say a name into comparable forms.

"Sharma ji", "SHARMAA", "Sarma" and "शर्मा" should all produce the same
phonetic key, so the scorer can compare them.
"""

import re
import unicodedata

from indic_transliteration import sanscript

HONORIFICS = {
    "ji", "jee", "uncle", "aunty", "auntie", "sahab", "saab", "sahib",
    "sir", "madam", "bhaiya", "bhaiyya", "bhai", "didi", "mr", "mrs", "shri", "smt",
}

# Words that wrap a locality: "Rohini wale", "Dwarka se", "sector 9 Rohini"
LOCALITY_FILLERS = {"wale", "wala", "wali", "vale", "vala", "vali", "se", "ke", "ki", "ka", "sector"}

_DEVANAGARI = re.compile(r"[ऀ-ॿ]+")
_CONSONANT = re.compile(r"[क-हक़-य़]")
_MATRA = re.compile(r"[ा-ौॢॣ]")
_VOWEL = re.compile(r"[ऄ-औ]")
_NUKTA = "़"
_VIRAMA = "्"


def _delete_medial_schwas(word: str) -> str:
    """Mark unpronounced inherent vowels with a virama: छाबड़ा → छाब्ड़ा ("chhabra").

    Ohala's rule: a consonant's inherent "a" is silent when it follows a vowel
    and precedes a consonant that carries a vowel. Never applies to the first
    or last consonant of the word (the last one is handled separately).
    """
    # Each consonant unit: (start, end, vowel) where vowel is "matra", "virama" or "inherent"
    units = []
    i = 0
    while i < len(word):
        if _CONSONANT.fullmatch(word[i]):
            end = i + 2 if word[i + 1:i + 2] == _NUKTA else i + 1
            nxt = word[end:end + 1]
            vowel = "matra" if _MATRA.fullmatch(nxt or " ") else "virama" if nxt == _VIRAMA else "inherent"
            units.append((i, end, vowel))
            i = end
        else:
            i += 1

    silent = set()
    for n, (start, end, vowel) in enumerate(units[1:-1], start=1):
        if vowel != "inherent":
            continue
        before = word[start - 1]
        prev_open = (
            _MATRA.fullmatch(before) or _VOWEL.fullmatch(before)
            or (units[n - 1][1] == start and units[n - 1][2] == "inherent" and n - 1 not in silent)
        )
        nxt = units[n + 1]
        next_voiced = nxt[0] == end and (nxt[2] == "matra" or (nxt[2] == "inherent" and n + 1 < len(units) - 1))
        if prev_open and next_voiced:
            silent.add(n)

    for n in sorted(silent, reverse=True):
        end = units[n][1]
        word = word[:end] + _VIRAMA + word[end:]
    return word


def _devanagari_word_to_latin(word: str) -> str:
    word = _delete_medial_schwas(word)
    # Nasal marks are spelled "n" in everyday Hindi: पांच/पाँच → "paanch", चंद → "chand"
    word = word.replace("ँ", "ं")
    latin = sanscript.transliterate(word, sanscript.DEVANAGARI, sanscript.IAST).replace("ṃ", "n")
    # IAST writes च as "c" and छ as "ch"; everyday spelling is "ch" and "chh"
    latin = latin.replace("ch", "\0").replace("c", "ch").replace("\0", "chh")
    # Hindi drops the inherent final vowel: राकेश is "rakesh", not "rakesha".
    last = word[-2] if word.endswith(_NUKTA) and len(word) > 1 else word[-1]
    if _CONSONANT.fullmatch(last) and latin.endswith("a"):
        latin = latin[:-1]
    return latin


def to_latin(text: str) -> str:
    """Transliterate any Devanagari words and strip diacritics (ś → s, ā → a)."""
    text = _DEVANAGARI.sub(lambda m: _devanagari_word_to_latin(m.group()), text)
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def clean(text: str) -> str:
    """Latin script, lowercase, letters/digits/spaces only, single-spaced."""
    text = to_latin(text).lower()
    text = re.sub(r"[^a-z0-9 ]+", " ", text)
    return " ".join(text.split())


def strip_honorifics(text: str) -> str:
    return " ".join(t for t in clean(text).split() if t not in HONORIFICS)


def phonetic_key(name: str) -> str:
    """Fold common Hindi-English spelling variants into one key.

    Sharma/Sharmaa/Sarma → SARMA, Gupta/Guptaa → GUPTA, Verma/Werma → VERMA.
    Deliberately conservative: folding too much would make different names collide.
    """
    key = strip_honorifics(name).replace(" ", "")
    for src, dst in (("sh", "s"), ("ph", "f"), ("w", "v"), ("ee", "i"), ("oo", "u")):
        key = key.replace(src, dst)
    key = re.sub(r"(.)\1+", r"\1", key)  # aa → a, gg → g, tt → t
    return key.upper()


def normalise_locality(text: str) -> str:
    """'Rohini wale' / 'sector 9 Rohini' / 'रोहिणी से' → 'rohini'."""
    tokens = [t for t in clean(text).split() if t not in LOCALITY_FILLERS and not t.isdigit()]
    return " ".join(tokens)
