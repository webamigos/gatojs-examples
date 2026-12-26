import base64
import hashlib
import json
import logging
from collections.abc import Callable
from dataclasses import dataclass

from standardwebhooks import Webhook, WebhookVerificationError
from starlette.concurrency import run_in_threadpool
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

MAX_BODY_BYTES = 1_048_576

logger = logging.getLogger("gato_auth")


class Refused(Exception):
    """The request does not come from GatoJS, or is not meant for this service."""


@dataclass(frozen=True)
class GatoCall:
    organization_id: str
    user_id: str | None
    service_mode: bool
    impersonated_by: str | None
    idempotency_key: str | None
    fingerprint: str


def signed_text(
    method: str, path: bytes, query: bytes, context: str, key: str | None, body: bytes
) -> bytes:
    target = path + b"?" + query if query else path
    return b"\n".join(
        [
            b"gato-service-v1",
            method.encode(),
            target,
            context.encode(),
            (key or "").encode(),
            hashlib.sha256(body).hexdigest().encode(),
        ]
    )


def verify(scope: Scope, body: bytes, webhook: Webhook, service: str) -> GatoCall:
    headers = Request(scope).headers
    context = headers.get("gato-context")
    key = headers.get("idempotency-key")
    path = scope.get("raw_path")
    if not path:
        raise Refused("the server does not provide raw_path")
    if context is None:
        raise Refused("no gato-context header")

    text = signed_text(
        scope["method"], path, scope["query_string"], context, key, body
    )
    try:
        webhook.verify(text, dict(headers), json_parse=False)
    except WebhookVerificationError as error:
        raise Refused(str(error)) from error

    padding = "=" * (-len(context) % 4)
    fields = json.loads(base64.urlsafe_b64decode(context + padding))
    if fields["v"] != 1:
        raise Refused("unknown version of gato-context")
    if fields["service"] != service:
        raise Refused("signed for another service")
    if fields["organizationId"] is None:
        raise Refused("this service has no system calls")

    operation = b"\n".join([scope["method"].encode(), path, body])
    return GatoCall(
        organization_id=fields["organizationId"],
        user_id=fields["actor"].get("userId"),
        service_mode=fields["serviceMode"],
        impersonated_by=fields.get("impersonatedBy"),
        idempotency_key=key,
        fingerprint=hashlib.sha256(operation).hexdigest(),
    )


def error_response(status: int, code: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code}}, status_code=status)


class GatoAuth:
    def __init__(
        self,
        app: ASGIApp,
        service: str,
        webhook: Webhook,
        remember: Callable[[str], bool],
    ) -> None:
        self.app = app
        self.service = service
        self.webhook = webhook
        self.remember = remember

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "lifespan":
            await self.app(scope, receive, send)
            return
        if scope["type"] != "http":
            await send({"type": "websocket.close", "code": 1008})
            return

        request = Request(scope, receive)
        body = b""
        async for chunk in request.stream():
            body += chunk
            if len(body) > MAX_BODY_BYTES:
                await error_response(413, "body-too-large")(scope, receive, send)
                return

        try:
            call = verify(scope, body, self.webhook, self.service)
            webhook_id = request.headers["webhook-id"]
            if not await run_in_threadpool(self.remember, webhook_id):
                raise Refused("this webhook-id was already used")
        except Refused as reason:
            logger.warning("Refused a request: %s", reason)
            await error_response(401, "unauthorized")(scope, receive, send)
            return

        scope["gato"] = call
        body_sent = False

        async def replay_body() -> Message:
            nonlocal body_sent
            if body_sent:
                return await receive()
            body_sent = True
            return {"type": "http.request", "body": body, "more_body": False}

        await self.app(scope, replay_body, send)


def gato_call(request: Request) -> GatoCall:
    return request.scope["gato"]
