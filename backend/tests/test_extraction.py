from extraction import extract_entries


class FakeClient:
    """Stands in for Bedrock: returns canned outputs, one per call."""

    def __init__(self, *outputs):
        self.outputs = list(outputs)
        self.calls = 0

    def call(self, system, transcript, tool):
        self.calls += 1
        return self.outputs.pop(0)


def entry(**fields):
    return {"items": [], "direction": "received", "amount": None, **fields}


def test_batch_transcript_becomes_separate_mentions():
    client = FakeClient({"entries": [
        entry(raw_text="Sharma ji Rohini wale ikkis sau aur mithai", surname="Sharma",
              locality="Rohini", amount=2100, amount_spoken="ikkis sau", items=["mithai"]),
        entry(raw_text="Sunita bua 5100", given_name="Sunita", relation="bua",
              amount=5100, amount_spoken="5100"),
    ]})
    mentions = extract_entries("Sharma ji Rohini wale ikkis sau aur mithai. Sunita bua 5100.", client)

    assert [m.amount for m in mentions] == [2100, 5100]
    assert mentions[0].surname == "Sharma" and mentions[0].items == ["mithai"]
    assert mentions[1].relation == "bua"
    assert not any(m.needs_review for m in mentions)


def test_amount_disagreement_is_flagged():
    client = FakeClient({"entries": [
        entry(raw_text="Gupta ji dhai hazaar", surname="Gupta", amount=2000, amount_spoken="dhai hazaar"),
    ]})
    [mention] = extract_entries("Gupta ji dhai hazaar", client)
    assert mention.amount == 2500  # the parser understood every word, so it wins
    assert mention.needs_review


def test_missing_amount_is_filled_from_spoken_words():
    client = FakeClient({"entries": [
        entry(raw_text="Verma ji gyarah sau", surname="Verma", amount=None, amount_spoken="gyarah sau"),
    ]})
    [mention] = extract_entries("Verma ji gyarah sau", client)
    assert mention.amount == 1100
    assert not mention.needs_review


def test_gift_without_cash_is_fine():
    client = FakeClient({"entries": [
        entry(raw_text="Mehta ji bartan set", surname="Mehta", items=["bartan set"]),
    ]})
    [mention] = extract_entries("Mehta ji bartan set", client)
    assert mention.amount is None and not mention.needs_review


def test_entry_with_no_identity_needs_review():
    client = FakeClient({"entries": [entry(raw_text="ek envelope 500", amount=500, amount_spoken="500")]})
    [mention] = extract_entries("ek envelope 500", client)
    assert mention.needs_review


def test_given_direction_is_kept():
    client = FakeClient({"entries": [
        entry(raw_text="Rakesh uncle ko humne gyarah sau diye", given_name="Rakesh",
              amount=1100, amount_spoken="gyarah sau", direction="given"),
    ]})
    [mention] = extract_entries("Rakesh uncle ko humne gyarah sau diye", client)
    assert mention.direction == "given"


def test_bad_output_is_retried_once():
    good = {"entries": [entry(raw_text="Sharma ji 1100", surname="Sharma", amount=1100, amount_spoken="1100")]}
    client = FakeClient({"oops": True}, good)
    mentions = extract_entries("Sharma ji 1100", client)
    assert client.calls == 2
    assert mentions[0].amount == 1100


def test_repeated_failure_keeps_transcript_for_the_user():
    client = FakeClient({"oops": True}, {"entries": [{"no_raw_text": 1}]})
    [mention] = extract_entries("kuch samajh nahi aaya", client)
    assert mention.raw_text == "kuch samajh nahi aaya"
    assert mention.needs_review


class FakeStrandsModel:
    """Mimics a Strands model provider's structured_output (an async generator of events)."""

    def __init__(self, output=None, error=None):
        self.output, self.error = output, error

    async def structured_output(self, output_model, messages, system_prompt=None):
        if self.error:
            raise self.error
        yield {"output": output_model.model_validate(self.output)}


def test_strands_client_returns_entries_through_the_normal_checks():
    from extraction.strands_client import StrandsClient

    model = FakeStrandsModel({"entries": [
        {"raw_text": "Sharma ji ikkis sau", "surname": "Sharma", "amount": 2100, "amount_spoken": "ikkis sau"},
    ]})
    [mention] = extract_entries("Sharma ji ikkis sau", StrandsClient(model))
    assert mention.surname == "Sharma" and mention.amount == 2100
    assert mention.direction == "received" and not mention.needs_review


def test_strands_client_bad_output_falls_back_to_review():
    from extraction.strands_client import StrandsClient

    model = FakeStrandsModel(error=ValueError("Failed to parse or load content into model"))
    [mention] = extract_entries("kuch bhi", StrandsClient(model))
    assert mention.needs_review and mention.raw_text == "kuch bhi"


def test_provider_choice_handles_empty_template_variables(monkeypatch):
    from extraction.strands_client import _provider

    # AWS: the template declares MODEL_PROVIDER as "", and sets a real Bedrock model
    monkeypatch.setenv("MODEL_PROVIDER", "")
    monkeypatch.setenv("BEDROCK_MODEL_ID", "some.bedrock-model")
    assert _provider() == "bedrock"
    # Local: start-local passes BedrockModelId=local
    monkeypatch.setenv("BEDROCK_MODEL_ID", "local")
    assert _provider() == "ollama"
    # Explicit choice always wins
    monkeypatch.setenv("MODEL_PROVIDER", "Ollama")
    monkeypatch.setenv("BEDROCK_MODEL_ID", "some.bedrock-model")
    assert _provider() == "ollama"


def test_empty_transcript_skips_the_model():
    client = FakeClient()
    assert extract_entries("   ", client) == []
    assert client.calls == 0
