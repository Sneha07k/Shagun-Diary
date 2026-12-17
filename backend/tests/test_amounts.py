import pytest

from extraction.amounts import parse_amount


@pytest.mark.parametrize("spoken, rupees", [
    ("2100", 2100),
    ("₹1,100", 1100),
    ("Rs 501", 501),
    ("ikkis sau", 2100),
    ("ikkees sau", 2100),
    ("gyarah sau", 1100),
    ("ek hazaar ek sau", 1100),
    ("5 hazaar 1 sau", 5100),
    ("paanch hazaar", 5000),
    ("dhai hazaar", 2500),
    ("dedh hazaar", 1500),
    ("sava do sau", 225),
    ("saadhe teen hazaar", 3500),
    ("ek lakh", 100_000),
    ("eleven hundred", 1100),
    ("twenty one hundred", 2100),
    ("21k", 21000),
    ("इक्कीस सौ", 2100),
    ("पाँच हज़ार", 5000),
])
def test_parses_spoken_amounts(spoken, rupees):
    assert parse_amount(spoken) == rupees


@pytest.mark.parametrize("spoken", [None, "", "thoda sa", "do teen sau", "mithai"])
def test_refuses_to_guess(spoken):
    assert parse_amount(spoken) is None
