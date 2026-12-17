"""GET /health: the API is up. No auth, no database."""

from handlers.http import api


@api
def handler(request):
    return {"status": "ok", "service": "shagun-diary"}
