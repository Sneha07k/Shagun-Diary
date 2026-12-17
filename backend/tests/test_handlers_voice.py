"""Voice pipeline: upload URL -> S3 event -> Transcribe -> transcript event -> review session."""

import json

import boto3
import pytest

from handlers import transcription, uploads
from conftest_aws import REGION, aws_env, call, store  # noqa: F401 - pytest fixtures

BUCKET = "shagun-audio-test"


@pytest.fixture
def voice(store, monkeypatch):
    monkeypatch.setenv("AUDIO_BUCKET", BUCKET)
    boto3.client("s3", region_name=REGION).create_bucket(
        Bucket=BUCKET, CreateBucketConfiguration={"LocationConstraint": REGION})
    uploads._s3 = None
    transcription._clients.clear()
    hh = store.create_household("user-a", "Joshi parivar")
    return store, hh["household_id"]


def _s3_event(key):
    return {"detail": {"bucket": {"name": BUCKET}, "object": {"key": key}}}


def test_upload_returns_presigned_put(voice):
    store, hh = voice
    status, body = call(uploads.handler, "user-a", {"content_type": "audio/webm;codecs=opus"})
    assert status == 201
    assert body["session"]["status"] == "uploading"
    assert body["upload"]["method"] == "PUT" and BUCKET in body["upload"]["url"]
    assert call(uploads.handler, "user-a", {"content_type": "video/mp4"})[0] == 400


def test_upload_starts_transcription_once(voice):
    store, hh = voice
    session = store.create_session(hh, "user-a", source="voice", status="uploading")
    key = f"audio/{hh}/{session['session_id']}.webm"
    result = transcription.start(_s3_event(key))
    assert result["started"] == transcription.job_name(hh, session["session_id"])
    assert store.get_session(hh, session["session_id"])["status"] == "transcribing"
    # S3 can deliver the same event twice; the second one is ignored
    assert "ignored" in transcription.start(_s3_event(key))
    assert "ignored" in transcription.start(_s3_event("audio/elsewhere/file.webm"))


def test_finished_transcript_becomes_review_session(voice):
    store, hh = voice
    session = store.create_session(hh, "user-a", source="voice", status="transcribing")
    sid = session["session_id"]
    boto3.client("s3", region_name=REGION).put_object(
        Bucket=BUCKET, Key=transcription.transcript_key(hh, sid),
        Body=json.dumps({"results": {"transcripts": [{"transcript": "Rakesh Sharma 2100. Sunita 5100"}]}}))
    event = {"detail": {"TranscriptionJobName": transcription.job_name(hh, sid), "TranscriptionJobStatus": "COMPLETED"}}
    assert transcription.finish(event)["status"] == "ready"
    ready = store.get_session(hh, sid)
    assert ready["transcript"].startswith("Rakesh") and len(ready["entries"]) == 2


def test_failed_transcription_is_shown_to_the_user(voice):
    store, hh = voice
    sid = store.create_session(hh, "user-a", source="voice", status="transcribing")["session_id"]
    transcription.finish({"detail": {"TranscriptionJobName": transcription.job_name(hh, sid),
                                     "TranscriptionJobStatus": "FAILED", "FailureReason": "bad audio"}})
    failed = store.get_session(hh, sid)
    assert failed["status"] == "failed" and "bad audio" in failed["error"]


def test_job_name_round_trip():
    assert transcription.parse_job_name(transcription.job_name("hh_abc", "ses_def")) == ("hh_abc", "ses_def")
    assert transcription.parse_job_name("someone-elses-job") is None
