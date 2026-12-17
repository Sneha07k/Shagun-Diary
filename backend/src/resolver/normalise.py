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
_NUKTA = "़"


def _devanagari_word_to_latin(word: str) -> str:
    latin = sanscript.transliterate(word, sanscript.DEVANAGARI, sanscript.IAST)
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
