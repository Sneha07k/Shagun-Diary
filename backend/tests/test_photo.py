"""POST /photo through Samidha's handlers, with fake AWS (moto) and fake extraction."""

import base64

import pytest

from conftest_aws import aws_env, call, store  # noqa: F401 - pytest fixtures
from handlers import households, photo

JPEG = base64.b64encode(b"\xff\xd8\xff\xe0 not really a photo").decode()


@pytest.fixture
def household(store, monkeypatch):  # noqa: F811 - fixture from conftest_aws
    monkeypatch.setenv("FAKE_PHOTO", "1")
    status, body = call(households.create, "user-a", {"name": "Joshi parivar"})
    assert status == 201
    return body


def test_photo_becomes_a_review_session(household):
    status, session = call(photo.handler, "user-a", {"image": JPEG, "content_type": "image/jpeg"})
    assert status == 201, session
    assert session["status"] == "ready" and session["source"] == "photo"
    assert session["transcript"] == photo.FAKE_TEXT
    assert session["entries"][0]["mention"]["amount"] == 2100


@pytest.mark.parametrize("body, status", [
    ({"image": JPEG, "content_type": "image/gif"}, 400),
    ({"image": "not base64!", "content_type": "image/jpeg"}, 400),
    ({"content_type": "image/jpeg"}, 400),
    ({"image": base64.b64encode(b"x" * (photo.MAX_BYTES + 1)).decode(), "content_type": "image/png"}, 413),
])
def test_bad_photos_are_rejected(household, body, status):
    assert call(photo.handler, "user-a", body)[0] == status


def test_needs_a_household_before_reading(store, monkeypatch):  # noqa: F811
    read = []
    monkeypatch.setattr(photo, "read_envelope", lambda *args: read.append(args) or "x")
    assert call(photo.handler, "new-user", {"image": JPEG, "content_type": "image/jpeg"})[0] == 403
    assert read == []  # no model call for someone without a household


def test_unreadable_envelope_asks_for_a_clearer_photo(household, monkeypatch):
    monkeypatch.setattr(photo, "read_envelope", lambda *args: photo.UNREADABLE)
    status, body = call(photo.handler, "user-a", {"image": JPEG, "content_type": "image/jpeg"})
    assert status == 422 and "clearer photo" in body["error"]


def test_bedrock_request_sends_image_and_prompt(monkeypatch):
    sent = {}

    class FakeBedrock:
        def converse(self, **kwargs):
            sent.update(kwargs)
            return {"output": {"message": {"content": [{"text": " Sunita bua 5100 \n"}]}}}

    monkeypatch.delenv("FAKE_PHOTO", raising=False)
    monkeypatch.setenv("BEDROCK_MODEL_ID", "text-model")
    monkeypatch.setenv("BEDROCK_VISION_MODEL_ID", "vision-model")
    monkeypatch.setattr("boto3.client", lambda *args, **kwargs: FakeBedrock())

    assert photo.read_envelope(b"jpegbytes", "jpeg") == "Sunita bua 5100"
    assert sent["modelId"] == "vision-model"
    image, prompt = sent["messages"][0]["content"]
    assert image == {"image": {"format": "jpeg", "source": {"bytes": b"jpegbytes"}}}
    assert photo.UNREADABLE in prompt["text"]
