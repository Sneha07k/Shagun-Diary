import pytest

from models import Family
from storage import ConflictError, NotFoundError
from conftest_aws import aws_env, store  # noqa: F401 - pytest fixtures


def test_household_create_and_join(store):
    created = store.create_household("u1", "Joshi parivar")
    assert len(created["invite_code"]) == 6
    joined = store.join_household("u2", created["invite_code"].lower())  # codes are case-insensitive
    assert joined["household_id"] == created["household_id"]
    assert {m["user_id"] for m in joined["members"]} == {"u1", "u2"}
    assert store.household_of("u2") == created["household_id"]


def test_cannot_join_twice_or_with_bad_code(store):
    hh = store.create_household("u1", "A")
    with pytest.raises(ConflictError):
        store.create_household("u1", "B")
    with pytest.raises(NotFoundError):
        store.join_household("u2", "ZZZZZZ")
    with pytest.raises(ConflictError):
        store.join_household("u1", hh["invite_code"])


def test_concurrent_family_edit_is_rejected(store):
    store.create_family("hh_1", Family(family_id="fam_a", display_name="Sharma ji"), "u1")
    family, version = store.get_family("hh_1", "fam_a")
    assert version == 1
    store.update_family("hh_1", Family(**{**family.__dict__, "aliases": ["s=SARMA"]}), version)
    # A second writer who also read version 1 must not overwrite the first one's change
    with pytest.raises(ConflictError):
        store.update_family("hh_1", Family(**{**family.__dict__, "locality": "Rohini"}), version)
    assert store.get_family("hh_1", "fam_a") == (Family(**{**family.__dict__, "aliases": ["s=SARMA"]}), 2)


def test_households_are_isolated(store):
    store.create_family("hh_1", Family(family_id="fam_a", display_name="A"), "u1")
    store.add_entry("hh_1", {"family_id": "fam_a", "amount": 1100, "direction": "received"}, "u1")
    assert store.list_families("hh_2") == []
    assert store.list_entries("hh_2") == []
    with pytest.raises(NotFoundError):
        store.get_family("hh_2", "fam_a")


def test_merge_moves_entries_and_deletes_duplicate(store):
    store.create_family("hh_1", Family(family_id="fam_a", display_name="Rakesh Sharma", given_names=["Rakesh"]), "u")
    store.create_family("hh_1", Family(family_id="fam_b", display_name="Sharma ji", aliases=["s=SARMA"],
                                       locality="Rohini"), "u")
    store.add_entry("hh_1", {"family_id": "fam_b", "amount": 2100, "direction": "received"}, "u")
    keep, kv = store.get_family("hh_1", "fam_a")
    gone, gv = store.get_family("hh_1", "fam_b")
    merged = store.merge_families("hh_1", keep, kv, gone, gv)
    assert merged.aliases == ["s=SARMA"] and merged.locality == "Rohini"
    assert [e["family_id"] for e in store.list_entries("hh_1")] == ["fam_a"]
    assert [f.family_id for f in store.list_families("hh_1")] == ["fam_a"]


def test_session_status_guard(store):
    session = store.create_session("hh_1", "u1", source="text", status="ready")
    store.update_session("hh_1", session["session_id"], status="confirming", expect_status="ready")
    with pytest.raises(ConflictError):
        store.update_session("hh_1", session["session_id"], status="confirming", expect_status="ready")
