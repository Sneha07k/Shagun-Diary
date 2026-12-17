"""POST /photo {"image": <base64>, "content_type": "image/jpeg"}: envelope photo -> review session.

The photo is read into one spoken-style line ("Sharma ji Rohini wale 2100 aur mithai"),
then goes through the same pipeline as POST /entries/text, so extraction, matching and
the review screen are reused. Reading is swappable:

    FAKE_PHOTO=1   fixed sample text, for local runs and the frontend (no AWS)
    default        Amazon Bedrock with a model that accepts images (BEDROCK_VISION_MODEL_ID,
                   else BEDROCK_MODEL_ID). Not run yet: waiting on AWS access.

Owner: Ishita.
"""

import base64
import binascii
import os

from handlers import pipeline
from handlers.http import ApiError, api, store

MAX_BYTES = 4_000_000  # Lambda takes 6 MB per request and base64 adds a third; the app resizes first
FORMATS = {"image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp"}
UNREADABLE = "UNREADABLE"
FAKE_TEXT = "Sharma ji Rohini wale 2100 aur mithai"

READ_PROMPT = (
    "This is a photo of an Indian wedding shagun envelope, or the card inside it. "
    "Write what it says as one line, the way a family member would read it aloud: who gave it "
    "(name, surname, place or relation), the amount, and any gift items. Write Hindi words in "
    f"Latin letters. Do not guess: if you cannot read the name or the amount, reply exactly {UNREADABLE}."
)


def read_envelope(image: bytes, image_format: str) -> str:
    if os.environ.get("FAKE_PHOTO") == "1":
        return FAKE_TEXT
    import boto3  # in Lambda; locally from requirements-dev.txt

    client = boto3.client("bedrock-runtime", region_name=os.environ.get("BEDROCK_REGION") or None)
    response = client.converse(
        modelId=os.environ.get("BEDROCK_VISION_MODEL_ID") or os.environ["BEDROCK_MODEL_ID"],
        messages=[{"role": "user", "content": [
            {"image": {"format": image_format, "source": {"bytes": image}}},
            {"text": READ_PROMPT},
        ]}],
        inferenceConfig={"temperature": 0, "maxTokens": 300},
    )
    return "".join(block.get("text", "") for block in response["output"]["message"]["content"]).strip()


@api
def handler(request):
    image_format = FORMATS.get(request.body.get("content_type"))
    if not image_format:
        raise ApiError(400, "content_type must be image/jpeg, image/png or image/webp")
    try:
        image = base64.b64decode(request.require("image"), validate=True)
    except binascii.Error as err:
        raise ApiError(400, "image must be base64") from err
    if len(image) > MAX_BYTES:
        raise ApiError(413, "photo is too large; send it under 4 MB")
    household_id = request.household_id()  # before reading, so nobody spends model calls without a household

    text = read_envelope(image, image_format)
    if not text or UNREADABLE in text:
        raise ApiError(422, "couldn't read the envelope; try a clearer photo or type it in")
    session = store().create_session(household_id, request.user_id, source="photo", status="processing")
    return 201, pipeline.process(store(), household_id, session["session_id"], text)
