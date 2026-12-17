"""Instructions and output schema for the extraction model."""

TOOL_NAME = "record_entries"

SYSTEM_PROMPT = """\
You help an Indian family record shagun (gift envelopes) from a wedding or function.
You receive a transcript of someone reading envelopes aloud, in Hindi, English or
Hinglish, possibly in Devanagari. Record every envelope by calling the
record_entries tool.

Rules:
- One entry per envelope. A transcript may describe one envelope or dozens.
- raw_text: the exact words for that envelope, copied from the transcript.
- Extract only what was said. Never invent a name, place or amount.
- Do NOT decide who the person is. "Sharma ji" stays surname "Sharma"; don't add a first name.
- Honorifics (ji, uncle, aunty, sahab, bhaiya, didi) are not names. Leave them out.
- locality: the place used to identify them ("Rohini wale" -> "Rohini").
- relation: a family relation or role ("bua", "mama ji", "papa ke office wale", "padosi").
- linked_person: someone they are identified through ("Pinky ke sasural wale" -> "Pinky").
- amount: rupees as an integer. amount_spoken: the amount exactly as said ("ikkis sau").
  If no amount was said (gift only), both are null.
- items: non-cash gifts ("mithai ka dabba", "suit", "bartan set").
- direction: "received" unless the speaker clearly says the family gave it
  ("humne diye", "we gave"), then "given".

Examples:
"Sharma ji Rohini wale ikkis sau aur mithai" ->
  surname "Sharma", locality "Rohini", amount 2100, amount_spoken "ikkis sau", items ["mithai"]
"Pinky ke sasural wale 5100" ->
  linked_person "Pinky", relation "sasural wale", amount 5100, amount_spoken "5100"
"Rakesh uncle ko humne gyarah sau diye the" ->
  given_name "Rakesh", amount 1100, amount_spoken "gyarah sau", direction "given"
"""

_nullable_string = {"type": ["string", "null"]}

TOOL_SPEC = {
    "name": TOOL_NAME,
    "description": "Record every shagun envelope mentioned in the transcript.",
    "inputSchema": {
        "json": {
            "type": "object",
            "properties": {
                "entries": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "raw_text": {"type": "string"},
                            "given_name": _nullable_string,
                            "surname": _nullable_string,
                            "locality": _nullable_string,
                            "relation": _nullable_string,
                            "linked_person": _nullable_string,
                            "amount": {"type": ["integer", "null"]},
                            "amount_spoken": _nullable_string,
                            "items": {"type": "array", "items": {"type": "string"}},
                            "direction": {"type": "string", "enum": ["received", "given"]},
                        },
                        "required": ["raw_text", "amount", "items", "direction"],
                    },
                }
            },
            "required": ["entries"],
        }
    },
}
