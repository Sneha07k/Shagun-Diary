import pytest

from resolver.normalise import clean, normalise_locality, phonetic_key, strip_honorifics, to_latin


@pytest.mark.parametrize("devanagari, latin", [
    ("शर्मा", "sarma"),
    ("राकेश", "rakes"),
    ("गुप्ता", "gupta"),
    ("अग्रवाल", "agraval"),
])
def test_devanagari_drops_inherent_final_vowel(devanagari, latin):
    assert to_latin(devanagari) == latin


def test_clean_handles_mixed_script_and_punctuation():
    assert clean("Sharma ji, रोहिणी वाले!!") == "sharma ji rohini vale"


def test_strip_honorifics():
    assert strip_honorifics("Rakesh Uncle") == "rakesh"
    assert strip_honorifics("Shri Sharma ji") == "sharma"


@pytest.mark.parametrize("variant", ["Sharma", "SHARMAA", "Sarma", "Sharma ji", "शर्मा"])
def test_sharma_variants_share_one_key(variant):
    assert phonetic_key(variant) == "SARMA"


def test_rakesh_matches_across_scripts():
    assert phonetic_key("Rakesh") == phonetic_key("राकेश")


def test_different_surnames_stay_different():
    assert phonetic_key("Sharma") != phonetic_key("Verma")
    assert phonetic_key("Gupta") != phonetic_key("Goyal")


@pytest.mark.parametrize("spoken", ["Rohini wale", "sector 9 Rohini", "रोहिणी से"])
def test_locality_fillers_removed(spoken):
    assert normalise_locality(spoken) == "rohini"
