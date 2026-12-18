import json

import pytest

from agent import tools
from agent.__main__ import sample_ledger
from agent.offline import answer_offline, rupees
from agent.suggest import round_to_shagun, suggest_amount
from conftest_aws import aws_env, call, store  # noqa: F401 - pytest fixtures


@pytest.fixture
def ledger():
    return sample_ledger()


def test_rounds_up_to_next_customary_amount():
    assert round_to_shagun(2000) == 2100
    assert round_to_shagun(1100) == 1100
    assert round_to_shagun(4000) == 5100


def test_amount_above_ladder_is_kept():
    assert round_to_shagun(75000) == 75000


def test_suggestion_follows_latest_gift():
    assert suggest_amount([5100, 2000]) == 2100


def test_no_history_gives_no_suggestion():
    assert suggest_amount([]) is None
    assert suggest_amount([0]) is None


def test_rupees_uses_indian_grouping():
    assert rupees(500) == "₹500"
    assert rupees(2100) == "₹2,100"
    assert rupees(150000) == "₹1,50,000"


def test_search_picks_the_family_that_clearly_leads(ledger):
    search = tools.search_families(ledger, surname="Sharma", locality="Rohini")
    assert search["best_family_id"] == "fam_rakesh"
    assert search["candidates"][0]["reasons"]


def test_search_asks_when_two_families_tie(ledger):
    search = tools.search_families(ledger, surname="Sharma")
    assert search["best_family_id"] is None
    assert {c["family_id"] for c in search["candidates"][:2]} == {"fam_rakesh", "fam_sunil"}


def test_history_is_oldest_first_with_totals(ledger):
    history = tools.get_history(ledger, "fam_rakesh")
    assert [e["entry_id"] for e in history["entries"]] == ["ent_1", "ent_2", "ent_3"]
    assert history["total_received"] == 3100 and history["total_given"] == 2100
    assert tools.suggest_for(history) == 2100  # latest received was 2000, not the 2100 we gave


def test_history_of_unknown_family_is_none(ledger):
    assert tools.get_history(ledger, "fam_nobody") is None


def test_offline_answer_names_family_amount_and_sources(ledger):
    out = answer_offline("Sharma ji Rohini wale ko kitna dena hai?", ledger)
    assert out["suggested_amount"] == 2100
    assert out["family"]["display_name"] == "Rakesh Sharma"
    assert "₹2,100" in out["answer"] and "Rakesh Sharma" in out["answer"]
    assert len(out["sources"]) == 3


def test_offline_understands_devanagari(ledger):
    assert answer_offline("शर्मा जी रोहिणी वाले को कितना देना है", ledger)["suggested_amount"] == 2100


def test_offline_asks_which_sharma(ledger):
    out = answer_offline("Sharma ji ko kitna dena hai?", ledger)
    assert out["suggested_amount"] is None
    assert "Rakesh Sharma" in out["answer"] and "Sunil Sharma" in out["answer"]


def test_offline_never_guesses_without_history(ledger):
    assert answer_offline("Mehta ji ko kitna?", ledger)["suggested_amount"] is None
    unknown = answer_offline("Kapoor sahab ko kitna dena hai?", ledger)
    assert unknown["suggested_amount"] is None and "nahi mili" in unknown["answer"]


class ReadsAs:
    """A stand-in model whose structured output is fixed, like Strands' OllamaModel.structured_output."""

    def __init__(self, **fields):
        self.fields = fields

    async def structured_output(self, output_model, messages, system_prompt=None):
        yield {"output": output_model(**self.fields)}


class NeverCalled:
    async def structured_output(self, *args, **kwargs):
        raise AssertionError("the model was asked although the ledger words were enough")
        yield


def test_ledger_words_are_enough_so_the_model_is_not_asked(ledger):
    pytest.importorskip("strands")
    from agent.assistant import answer_with_model

    out = answer_with_model("शर्मा जी रोहिणी वाले को कितना देना है?", ledger, NeverCalled())
    assert out["family"]["family_id"] == "fam_rakesh" and out["suggested_amount"] == 2100
    assert answer_with_model("Sharma ji ko kitna?", ledger, NeverCalled())["answer"].startswith("Kaun se?")


def test_model_reads_what_the_ledger_words_miss(ledger):
    pytest.importorskip("strands")
    from agent.assistant import answer_with_model

    # Words run together, as people type: no ledger word matches, so the model reads it
    out = answer_with_model("Sharmaji Rohiniwale ko kitna?", ledger, ReadsAs(surname="Sharma", locality="Rohini"))
    assert out["mode"] == "model" and out["family"]["family_id"] == "fam_rakesh"
    assert out["suggested_amount"] == 2100 and "₹2,100" in out["answer"]


def test_model_cannot_add_an_amount_the_ledger_does_not_have(ledger):
    pytest.importorskip("strands")
    from agent.assistant import answer_with_model

    out = answer_with_model("Kapoor sahab ko kitna dena hai?", ledger, ReadsAs(surname="Kapoor"))
    assert out["suggested_amount"] is None and not any(ch.isdigit() for ch in out["answer"])


def test_null_written_as_text_counts_as_empty():
    pytest.importorskip("strands")
    from agent.assistant import read_question

    # llama3.2:3b wrote given_name "null"; it must not become part of the name searched for
    read = read_question("Chandigarh wale mama ko kitna?",
                         ReadsAs(given_name="null", surname="None", locality="Chandigarh", relation="mama"))
    assert read["given_name"] is None and read["surname"] is None
    assert read["locality"] == "Chandigarh" and read["relation"] == "mama"


def test_eval_counts_an_amount_made_up_in_the_text_as_wrong_advice():
    from agent.eval.__main__ import classify

    made_up = {"answer": "Kapoor sahab ko 10,000 dena hai.", "suggested_amount": None, "sources": []}
    assert classify({"expect": "unknown"}, made_up) == "invented_in_text"
    from_ledger = {"answer": "₹2,100 dena theek rahega. Rakesh ne 2000 diya tha (2024-02-11).",
                   "suggested_amount": 2100, "family": {"family_id": "fam_rakesh"}, "sources": [{"amount": 2000}]}
    assert classify({"expect": "answer", "family": "fam_rakesh", "amount": 2100}, from_ledger) == "correct"


@pytest.fixture
def plan_b(monkeypatch):
    """MODEL_PROVIDER=ollama, as start-local sets it. Port 1 has no Ollama, so connecting fails fast."""
    pytest.importorskip("ollama", reason="needs strands-agents[ollama]")
    monkeypatch.delenv("FAKE_AGENT", raising=False)
    monkeypatch.setenv("MODEL_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_HOST", "http://127.0.0.1:1")
    monkeypatch.setenv("OLLAMA_MODEL", "llama3.2:3b")


def test_ask_says_when_ollama_is_not_running(plan_b, ledger, monkeypatch):
    from handlers import ask

    monkeypatch.setattr(ask, "StoreLedger", lambda household_id: ledger)
    monkeypatch.setattr("handlers.http.Request.household_id", lambda self: "hh_test")

    response = ask.handler({"body": json.dumps({"question": "Kapoor sahab ko kitna dena hai?"})})
    assert response["statusCode"] == 503
    assert "not reachable at http://127.0.0.1:1" in json.loads(response["body"])["error"]


def test_ask_handler_offline(ledger, monkeypatch):
    ask = pytest.importorskip("handlers.ask", reason="needs Samidha's handlers.http (backend-api PR)")
    monkeypatch.setenv("FAKE_AGENT", "1")
    monkeypatch.setattr(ask, "StoreLedger", lambda household_id: ledger)
    monkeypatch.setattr("handlers.http.Request.household_id", lambda self: "hh_test")

    response = ask.handler({"body": json.dumps({"question": "Sunita bua ko kitna dena hai?"})})
    body = json.loads(response["body"])
    assert response["statusCode"] == 200
    assert body["suggested_amount"] == 5100 and body["question"].startswith("Sunita")

    too_long = ask.handler({"body": json.dumps({"question": "x" * 501})})
    assert too_long["statusCode"] == 400


def test_eval_offline_never_gives_wrong_advice():
    from agent.eval.__main__ import evaluate, summary

    s = summary(evaluate(answer_offline))
    assert s["wrong_advice_rate"] == 0.0, s["counts"]


def test_ask_against_real_store_after_a_counting_night(store, monkeypatch):  # noqa: F811 - conftest_aws fixture
    """Envelopes saved through Samidha's API, then /ask reads them back via StoreLedger."""
    from handlers import ask, entries_text, households, sessions

    monkeypatch.setenv("FAKE_AGENT", "1")
    assert call(households.create, "user-a", {"name": "Joshi parivar"})[0] == 201
    status, session = call(entries_text.handler, "user-a", {"text": "Rakesh Sharma 2000. Sunita Bua 5100"})
    assert status == 201
    decisions = [{"index": 0, "action": "new"}, {"index": 1, "action": "new"}]
    assert call(sessions.confirm, "user-a", {"decisions": decisions}, {"id": session["session_id"]})[0] == 200

    status, body = call(ask.handler, "user-a", {"question": "Rakesh Sharma ko kitna dena hai?"})
    assert status == 200, body
    assert body["suggested_amount"] == 2100 and body["family"]["display_name"] == "Rakesh Sharma"
    assert [s["amount"] for s in body["sources"]] == [2000]

    assert call(ask.handler, "user-a", {"question": "Kapoor ji ko kitna?"})[1]["suggested_amount"] is None
