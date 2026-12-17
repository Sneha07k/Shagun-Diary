"""Voice pipeline, driven by EventBridge (not called over HTTP).

start:  S3 "Object Created" for audio/<hh>/<session>.<ext> -> start a Transcribe job
finish: Transcribe "Job State Change" -> read the transcript -> extraction + matching

The household and session ids ride along in the job name, so no lookup table
is needed between the two steps.
Only deployed when the template's EnableTranscribe parameter is "true".
"""

import json
import logging
import os
import re

from handlers import pipeline
from handlers.http import store
from storage import ConflictError

log = logging.getLogger(__name__)

JOB_PREFIX = "shagun--"
AUDIO_KEY = re.compile(r"^audio/(?P<hh>hh_[0-9a-f]+)/(?P<session>ses_[0-9a-f]+)\.(?P<ext>[a-z0-9]+)$")
MEDIA_FORMATS = {"mp3", "mp4", "wav", "flac", "ogg", "amr", "webm", "m4a"}

_clients = {}


def client(name: str):
    if name not in _clients:
        import boto3
        _clients[name] = boto3.client(name)
    return _clients[name]


def job_name(household_id: str, session_id: str) -> str:
    return f"{JOB_PREFIX}{household_id}--{session_id}"


def parse_job_name(name: str) -> tuple[str, str] | None:
    if not name.startswith(JOB_PREFIX):
        return None
    parts = name[len(JOB_PREFIX):].split("--")
    return (parts[0], parts[1]) if len(parts) == 2 else None


def transcript_key(household_id: str, session_id: str) -> str:
    return f"transcripts/{household_id}/{session_id}.json"


def start(event: dict, context=None) -> dict:
    bucket = event["detail"]["bucket"]["name"]
    key = event["detail"]["object"]["key"]
    found = AUDIO_KEY.match(key)
    if not found or found["ext"] not in MEDIA_FORMATS:
        log.warning("ignoring unexpected upload %s", key)
        return {"ignored": key}
    household_id, session_id = found["hh"], found["session"]
    try:
        store().update_session(household_id, session_id, status="transcribing", expect_status="uploading")
    except ConflictError:
        log.warning("session %s is not waiting for audio; ignoring duplicate event", session_id)
        return {"ignored": key}

    languages = [code.strip() for code in os.environ.get("TRANSCRIBE_LANGUAGES", "en-IN,hi-IN").split(",") if code.strip()]
    request = {
        "TranscriptionJobName": job_name(household_id, session_id),
        "Media": {"MediaFileUri": f"s3://{bucket}/{key}"},
        "MediaFormat": found["ext"],
        "OutputBucketName": bucket,
        "OutputKey": transcript_key(household_id, session_id),
    }
    if len(languages) > 1:
        request |= {"IdentifyLanguage": True, "LanguageOptions": languages}
    else:
        request["LanguageCode"] = languages[0]
    try:
        client("transcribe").start_transcription_job(**request)
    except Exception as err:  # noqa: BLE001 - show the failure in the app instead of hanging
        log.exception("could not start transcription for %s", session_id)
        store().update_session(household_id, session_id, status="failed", error=f"transcription: {err}"[:500])
        raise
    return {"started": request["TranscriptionJobName"]}


def finish(event: dict, context=None) -> dict:
    detail = event["detail"]
    ids = parse_job_name(detail.get("TranscriptionJobName", ""))
    if ids is None:
        return {"ignored": detail.get("TranscriptionJobName")}
    household_id, session_id = ids

    if detail.get("TranscriptionJobStatus") != "COMPLETED":
        reason = detail.get("FailureReason") or detail.get("TranscriptionJobStatus")
        store().update_session(household_id, session_id, status="failed", error=f"transcription: {reason}"[:500])
        return {"failed": session_id}

    obj = client("s3").get_object(Bucket=os.environ["AUDIO_BUCKET"], Key=transcript_key(household_id, session_id))
    result = json.loads(obj["Body"].read())
    transcript = " ".join(t["transcript"] for t in result["results"]["transcripts"]).strip()
    if not transcript:
        store().update_session(household_id, session_id, status="failed",
                               error="no speech was recognised in the recording")
        return {"failed": session_id}
    session = pipeline.process(store(), household_id, session_id, transcript)
    return {"session": session_id, "status": session["status"]}
