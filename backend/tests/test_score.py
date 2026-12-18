import pytest

from models import Family, Mention
from resolver.score import alias_key, rank, score_family

RAKESH = Family("fam_rakesh", "Rakesh Sharma", surname="Sharma", given_names=["Rakesh"], locality="Rohini")
SUNIL = Family("fam_sunil", "Sunil Sharma", surname="Sharma", given_names=["Sunil"], locality="Dwarka")
VERMA = Family("fam_verma", "Verma family", surname="Verma", locality="Rohini")
BUA = Family("fam_bua", "Sunita Bua", given_names=["Sunita"], relation="bua", locality="Meerut")
PINKY_INLAWS = Family("fam_pinky", "Pinky's in-laws", surname="Gupta", linked_to="Pinky")

LEDGER = [RAKESH, SUNIL, VERMA, BUA, PINKY_INLAWS]


def mention(**fields) -> Mention:
    return Mention(raw_text="", **fields)


def test_surname_and_locality_pick_the_right_sharma():
    ranked = rank(mention(surname="Sharma", locality="Rohini wale"), LEDGER)
    assert ranked[0].family_id == "fam_rakesh"
    assert "same locality (rohini)" in ranked[0].reasons
    # Sunil is in Dwarka, which contradicts what was said. He stays as a weak
    # option (families move), but far below Rakesh.
    sunil = next(c for c in ranked if c.family_id == "fam_sunil")
    assert sunil.score == pytest.approx(0.1)
    assert "different locality (dwarka)" in sunil.reasons


def test_surname_alone_is_ambiguous():
    ranked = rank(mention(surname="Sharma ji"), LEDGER)
    assert [c.family_id for c in ranked] == ["fam_rakesh", "fam_sunil"]
    assert ranked[0].score == ranked[1].score


def test_missing_fields_are_neutral_not_contradictions():
    candidate = score_family(mention(surname="Sharma"), RAKESH)
    assert candidate.score == 0.5
    assert not any("different" in r for r in candidate.reasons)


def test_different_first_name_counts_against():
    assert score_family(mention(surname="Sharma", given_name="Suresh"), RAKESH).score == pytest.approx(0.1)


def test_devanagari_mention_matches_latin_family():
    candidate = score_family(mention(given_name="राकेश", surname="शर्मा"), RAKESH)
    assert candidate.score == pytest.approx(0.8)


def test_similar_spelling_gets_partial_credit():
    candidate = score_family(mention(surname="Sharmah"), RAKESH)
    assert 0 < candidate.score < 0.5
    assert "similar surname (Sharma)" in candidate.reasons


def test_sharma_is_not_verma():
    assert score_family(mention(surname="Sharma", locality="Rohini"), VERMA).score == 0


def test_relation_only_mention():
    ranked = rank(mention(given_name="Sunita", relation="bua ji"), LEDGER)
    assert ranked[0].family_id == "fam_bua"
    assert ranked[0].score == pytest.approx(0.5)


def test_linked_person():
    ranked = rank(mention(linked_person="Pinky", relation="sasural wale"), LEDGER)
    assert ranked[0].family_id == "fam_pinky"


def test_confirmed_alias_boosts_score():
    said = mention(surname="Sharma", locality="Rohini")
    before = score_family(said, RAKESH).score
    learned = Family(**{**RAKESH.__dict__, "aliases": [alias_key(said)]})
    after = score_family(said, learned)
    assert after.score > before
    assert "described this way before" in after.reasons


def test_alias_key_ignores_spelling_and_script():
    assert alias_key(mention(surname="Sharma ji", locality="Rohini wale")) == \
        alias_key(mention(surname="शर्मा", locality="रोहिणी"))


def test_lone_name_in_the_surname_slot_matches_a_first_name():
    # Extraction put "Sunita" (from "Sunita bua") in surname
    candidate = score_family(mention(surname="Sunita", relation="bua"), BUA)
    assert "first name matches" in candidate.reasons
    assert candidate.conflicts == 0


def test_lone_name_in_the_first_name_slot_matches_a_surname():
    candidate = score_family(mention(given_name="Sharma"), RAKESH)
    assert "same surname" in candidate.reasons
    assert candidate.conflicts == 0


def test_lone_name_keeps_its_alias_key_as_said():
    said = mention(surname="Sunita", relation="bua")
    learned = Family(**{**BUA.__dict__, "aliases": [alias_key(said)]})
    assert "described this way before" in score_family(said, learned).reasons


def test_no_evidence_means_no_candidates():
    assert rank(mention(surname="Kapoor"), LEDGER) == []
