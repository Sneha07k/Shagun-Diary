"""POST /uploads {"content_type"}: start a voice-note session and get an S3 upload URL.

The app PUTs the audio straight to S3 (the file never passes through Lambda).
S3 then emits an EventBridge event that starts transcription.
Only deployed when the template's EnableTranscribe parameter is "true".
"""

import os

from handlers.http import ApiError, api, store

EXTENSIONS = {
    "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "mp4", "audio/m4a": "m4a",
    "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
    "audio/flac": "flac",
}
URL_SECONDS = 300

_s3 = None


def s3():
    global _s3
    if _s3 is None:
        import boto3
        _s3 = boto3.client("s3")
    return _s3


def audio_key(household_id: str, session_id: str, ext: str) -> str:
    return f"audio/{household_id}/{session_id}.{ext}"


@api
def handler(request):
    content_type = request.require("content_type").split(";")[0].strip().lower()
    ext = EXTENSIONS.get(content_type)
    if ext is None:
        raise ApiError(400, f"unsupported audio type; use one of {sorted(EXTENSIONS)}")
    household_id = request.household_id()
    session = store().create_session(household_id, request.user_id, source="voice", status="uploading")
    key = audio_key(household_id, session["session_id"], ext)
    url = s3().generate_presigned_url(
        "put_object",
        Params={"Bucket": os.environ["AUDIO_BUCKET"], "Key": key, "ContentType": content_type},
        ExpiresIn=URL_SECONDS,
    )
    return 201, {"session": session, "upload": {"url": url, "method": "PUT",
                                                "headers": {"Content-Type": content_type},
                                                "expires_in": URL_SECONDS}}
