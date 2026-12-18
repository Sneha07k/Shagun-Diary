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


def test_strands_tools_record_sources_without_calling_bedrock(ledger):
    pytest.importorskip("strands")
    from strands.models import BedrockModel

    from agent.assistant import build_agent

    found = {}
    agent = build_agent(ledger, found, BedrockModel(model_id="test", region_name="us-east-1"))
    agent.tool.search_families(surname="Sharma", locality="Rohini")
    agent.tool.get_history(family_id="fam_rakesh")
    agent.tool.suggest_amount_for_family(family_id="fam_rakesh")
    assert found["candidates"][0]["family_id"] == "fam_rakesh"
    assert len(found["sources"]) == 3 and found["suggested_amount"] == 2100


@pytest.fixture
def plan_b(monkeypatch):
    """MODEL_PROVIDER=ollama, as start-local sets it. Port 1 has no Ollama, so connecting fails fast."""
    pytest.importorskip("ollama", reason="needs strands-agents[ollama]")
    monkeypatch.delenv("FAKE_AGENT", raising=False)
    monkeypatch.setenv("MODEL_PROVIDER", "ollama")
    monkeypatch.setenv("OLLAMA_HOST", "http://127.0.0.1:1")
    monkeypatch.setenv("OLLAMA_MODEL", "llama3.2:3b")


def test_plan_b_uses_the_ollama_model_from_env(plan_b):
    from strands.models.ollama import OllamaModel

    from agent.assistant import default_model

    model = default_model()
    assert isinstance(model, OllamaModel)
    assert model.host == "http://127.0.0.1:1" and model.get_config()["model_id"] == "llama3.2:3b"


def test_plan_b_without_a_model_name_says_so(plan_b, monkeypatch, ledger):
    from agent.assistant import answer_with_agent
    from agent.service import ModelUnavailable

    monkeypatch.setenv("OLLAMA_MODEL", "")
    with pytest.raises(ModelUnavailable, match="OLLAMA_MODEL"):
        answer_with_agent("Sunita bua ko kitna dena hai?", ledger)


def test_ask_says_when_ollama_is_not_running(plan_b, ledger, monkeypatch):
    from handlers import ask

    monkeypatch.setattr(ask, "StoreLedger", lambda household_id: ledger)
    monkeypatch.setattr("handlers.http.Request.household_id", lambda self: "hh_test")

    response = ask.handler({"body": json.dumps({"question": "Sunita bua ko kitna dena hai?"})})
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
