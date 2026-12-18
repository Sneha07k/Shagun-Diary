"""Each case is a real mistake llama3.2:3b made on the eval set."""

from extraction.tidy import tidy_identity


def tidy(raw_text, **fields):
    return tidy_identity({"raw_text": raw_text, **fields})


def test_honorific_is_not_a_relation():
    out = tidy("Sharma ji Rohini wale ikkis sau", surname="Sharma", locality="Rohini", relation="ji")
    assert out["relation"] is None and out["surname"] == "Sharma"


def test_honorific_is_not_a_surname():
    out = tidy("Rakesh uncle 5100", surname="uncle", relation="uncle")
    assert out["surname"] is None and out["relation"] is None


def test_relation_word_moves_out_of_name_slot():
    out = tidy("Anil mama 2100", given_name="Anil", surname="mama")
    assert out["surname"] is None and out["relation"] == "mama" and out["given_name"] == "Anil"


def test_linked_person_pattern():
    out = tidy("Pinky ke sasural wale gyarah hazaar", surname="Pinky", locality="ke sasural wale")
    assert out["linked_person"] == "Pinky"
    assert out["relation"] == "sasural wale"
    assert out["surname"] is None and out["locality"] is None


def test_linked_person_without_a_link_is_a_name():
    out = tidy("Sunil Sharma ji 1100", surname="Sharma", relation="ji", linked_person="Sunil")
    assert out["given_name"] == "Sunil" and out["linked_person"] is None and out["relation"] is None


def test_correct_output_is_left_alone():
    fields = dict(given_name="Kamla", relation="mausi", locality="Jaipur")
    out = tidy("Kamla mausi Jaipur 2100", **fields)
    assert {k: out[k] for k in fields} == fields
    assert out["surname"] is None and out["linked_person"] is None
