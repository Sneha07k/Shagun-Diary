from models import Family, Mention
from resolver import learn_alias, resolve

RAKESH = Family("fam_rakesh", "Rakesh Sharma", surname="Sharma", given_names=["Rakesh"], locality="Rohini")
SUNIL = Family("fam_sunil", "Sunil Sharma", surname="Sharma", given_names=["Sunil"], locality="Dwarka")
BUA = Family("fam_bua", "Sunita Bua", given_names=["Sunita"], relation="bua", locality="Meerut")

LEDGER = [RAKESH, SUNIL, BUA]


def mention(**fields) -> Mention:
    return Mention(raw_text="", **fields)


def test_full_description_links_automatically():
    result = resolve(mention(given_name="Rakesh", surname="Sharma", locality="Rohini"), LEDGER)
    assert result.decision == "auto_link"
    assert result.candidates[0].family_id == "fam_rakesh"


def test_two_sharmas_with_no_detail_asks_the_user():
    result = resolve(mention(surname="Sharma ji"), LEDGER)
    assert result.decision == "ask_user"
    assert {c.family_id for c in result.candidates[:2]} == {"fam_rakesh", "fam_sunil"}


def test_plausible_but_not_certain_asks_the_user():
    result = resolve(mention(surname="Sharma", locality="Rohini wale"), LEDGER)
    assert result.decision == "ask_user"
    assert result.candidates[0].family_id == "fam_rakesh"


def test_unknown_family_is_new():
    result = resolve(mention(surname="Kapoor", locality="Karol Bagh"), LEDGER)
    assert result.decision == "new_family"
    assert result.candidates == []


def test_weak_but_uncontradicted_match_is_offered():
    # One clue only, but nothing contradicts it: show "Is this Rakesh Sharma?"
    result = resolve(mention(given_name="Rakesh"), LEDGER)
    assert result.decision == "ask_user"
    assert result.candidates[0].family_id == "fam_rakesh"


def test_weak_and_contradicted_match_is_new():
    # Same surname and locality, but a different first name: a new Sharma in Rohini
    result = resolve(mention(given_name="Suresh", surname="Sharma", locality="Rohini"), LEDGER)
    assert result.decision == "new_family"


def test_empty_ledger_is_new():
    assert resolve(mention(surname="Sharma"), []).decision == "new_family"


def test_strong_match_without_clear_lead_still_asks():
    twin = Family("fam_rakesh_2", "Rakesh Sharma (cousin)", surname="Sharma", given_names=["Rakesh"], locality="Rohini")
    result = resolve(mention(given_name="Rakesh", surname="Sharma", locality="Rohini"), [RAKESH, twin])
    assert result.decision == "ask_user"


def test_confirming_once_makes_next_time_automatic():
    said = mention(surname="Sharma", locality="Rohini wale")
    assert resolve(said, LEDGER).decision == "ask_user"

    # User confirms "that's Rakesh"
    learned = learn_alias(RAKESH, said)
    next_time = resolve(mention(surname="शर्मा", locality="Rohini"), [learned, SUNIL, BUA])

    assert next_time.decision == "auto_link"
    assert next_time.candidates[0].family_id == "fam_rakesh"
    assert "described this way before" in next_time.candidates[0].reasons


def test_learn_alias_does_not_duplicate():
    said = mention(surname="Sharma", locality="Rohini")
    once = learn_alias(RAKESH, said)
    assert learn_alias(once, said).aliases == once.aliases
    assert RAKESH.aliases == []  # original is not mutated
