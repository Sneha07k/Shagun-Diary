"""Shared plumbing for API Gateway (HTTP API, payload v2) handlers."""

import functools
import json
import logging
import os
from typing import Any, Callable, Optional

from storage import ConflictError, NotFoundError, Store

log = logging.getLogger()
log.setLevel(logging.INFO)

_store: Optional[Store] = None


def store() -> Store:
    """One Store per Lambda container (reused across warm invocations)."""
    global _store
    if _store is None:
        _store = Store()
    return _store


def set_store(value: Optional[Store]) -> None:
    """For tests: swap in a Store backed by a fake table."""
    global _store
    _store = value


class ApiError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status, self.message = status, message


class RawResponse:
    """A non-JSON response, e.g. a calendar file. Return it from an @api handler."""

    def __init__(self, body: str, content_type: str, filename: Optional[str] = None, status: int = 200):
        self.body, self.content_type, self.filename, self.status = body, content_type, filename, status


class Request:
    def __init__(self, event: dict):
        self.event = event
        self.path_params = event.get("pathParameters") or {}
        raw = event.get("body") or ""
        if event.get("isBase64Encoded") and raw:
            import base64
            raw = base64.b64decode(raw).decode()
        try:
            self.body: dict = json.loads(raw) if raw else {}
        except json.JSONDecodeError as err:
            raise ApiError(400, "body must be JSON") from err
        if not isinstance(self.body, dict):
            raise ApiError(400, "body must be a JSON object")

    @property
    def claims(self) -> dict:
        return ((self.event.get("requestContext") or {}).get("authorizer") or {}).get("jwt", {}).get("claims") or {}

    @property
    def user_id(self) -> str:
        sub = self.claims.get("sub")
        if sub:
            return sub
        # Local development without Cognito (sam local / tests): trust a header.
        if os.environ.get("AUTH_MODE") == "dev":
            headers = {k.lower(): v for k, v in (self.event.get("headers") or {}).items()}
            if headers.get("x-user-id"):
                return headers["x-user-id"]
        raise ApiError(401, "not signed in")

    @property
    def email(self) -> Optional[str]:
        return self.claims.get("email")

    def household_id(self) -> str:
        household_id = store().household_of(self.user_id)
        if not household_id:
            raise ApiError(403, "create or join a household first")
        return household_id

    def require(self, key: str, kind: type = str) -> Any:
        value = self.body.get(key)
        if not isinstance(value, kind) or (kind is str and not value.strip()):
            raise ApiError(400, f"'{key}' is required")
        return value.strip() if kind is str else value


def respond(status: int, body: Any) -> dict:
    return {"statusCode": status, "headers": {"Content-Type": "application/json"},
            "body": json.dumps(body, ensure_ascii=False, default=str)}


def api(fn: Callable[[Request], Any]) -> Callable[[dict, Any], dict]:
    """Wrap a handler: parse the request, turn errors into HTTP status codes."""

    @functools.wraps(fn)
    def handler(event: dict, context: Any = None) -> dict:
        try:
            result = fn(Request(event))
            if isinstance(result, RawResponse):
                headers = {"Content-Type": result.content_type}
                if result.filename:
                    headers["Content-Disposition"] = f'attachment; filename="{result.filename}"'
                return {"statusCode": result.status, "headers": headers, "body": result.body}
            status, body = result if isinstance(result, tuple) else (200, result)
            return respond(status, body)
        except ApiError as err:
            return respond(err.status, {"error": err.message})
        except NotFoundError as err:
            return respond(404, {"error": str(err)})
        except ConflictError as err:
            return respond(409, {"error": str(err)})
        except Exception:  # noqa: BLE001 - last line of defence, details go to CloudWatch
            log.exception("unhandled error")
            return respond(500, {"error": "something went wrong"})

    return handler
