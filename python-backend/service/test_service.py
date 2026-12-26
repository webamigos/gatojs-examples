import base64
import json
import os
import tempfile
import uuid
from datetime import datetime, timezone

import pytest
import time_machine
from fastapi.testclient import TestClient
from standardwebhooks import Webhook

SECRET = "whsec_AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE="
os.environ["REPORTS_SERVICE_SECRET"] = SECRET
os.environ["REPORTS_DATABASE"] = os.path.join(tempfile.mkdtemp(), "test.db")

from database import transaction  # noqa: E402
from gato_auth import signed_text  # noqa: E402
from main import app  # noqa: E402

ACME = "0190a000-0000-7000-8000-000000000001"
GLOBEX = "0190a000-0000-7000-8000-000000000003"

client = TestClient(app)

VECTOR_TIME = 1797930000
VECTOR_URL = "/api/v1/reports/%C5%82%C3%B3d%C5%BA%201?tag=x+y&tag=z"
VECTOR_BODY = '{"title":"Zażółć","year":2026}'.encode()
VECTOR_HEADERS = {
    "webhook-id": "0190a000-0000-7000-8000-00000000000a",
    "webhook-timestamp": "1797930000",
    "webhook-signature": "v1,HlcB/FGn8wO9Ao3sIdHYOOFgntXksKc6RgipBzwb3Rc=",
    "idempotency-key": "create-report-1",
    "gato-context": (
        "eyJ2IjoxLCJzZXJ2aWNlIjoicmVwb3J0cyIsIm9yZ2FuaXphdGlvbklkIjoiMDE5MGEw"
        "MDAtMDAwMC03MDAwLTgwMDAtMDAwMDAwMDAwMDAxIiwiYWN0b3IiOnsidHlwZSI6InVz"
        "ZXIiLCJ1c2VySWQiOiIwMTkwYTAwMC0wMDAwLTcwMDAtODAwMC0wMDAwMDAwMDAwMDIi"
        "fSwic2VydmljZU1vZGUiOmZhbHNlLCJpbXBlcnNvbmF0ZWRCeSI6bnVsbH0"
    ),
}


def send(method, path, organization_id, body=None, key=None):
    fields = {
        "v": 1,
        "service": "reports",
        "organizationId": organization_id,
        "actor": {"type": "system"},
        "serviceMode": False,
    }
    context = base64.urlsafe_b64encode(json.dumps(fields).encode())
    context = context.decode().rstrip("=")
    content = b"" if body is None else json.dumps(body).encode()
    webhook_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    text = signed_text(method, path.encode(), b"", context, key, content)
    headers = {
        "webhook-id": webhook_id,
        "webhook-timestamp": str(int(now.timestamp())),
        "webhook-signature": Webhook(SECRET).sign(webhook_id, now, text),
        "gato-context": context,
        "content-type": "application/json",
    }
    if key is not None:
        headers["idempotency-key"] = key
    return client.request(method, path, content=content, headers=headers)


@pytest.fixture(autouse=True)
def empty_database():
    with transaction() as db:
        for table in ("reports", "idempotency_keys", "seen_webhook_ids"):
            db.execute(f"DELETE FROM {table}")


def send_published_request(seconds_later=0):
    with time_machine.travel(VECTOR_TIME + seconds_later, tick=False):
        return client.post(VECTOR_URL, content=VECTOR_BODY, headers=VECTOR_HEADERS)


def test_accepts_the_published_request():
    # The service has no such route, so 404 means that the signature was accepted.
    assert send_published_request().status_code == 404


def test_refuses_an_old_request():
    assert send_published_request(seconds_later=301).status_code == 401


def test_refuses_a_repeated_webhook_id():
    send_published_request()
    assert send_published_request().status_code == 401


@pytest.mark.parametrize("path", ["/v1/reports", "/v1/no-such-route"])
def test_refuses_an_unsigned_request(path):
    answer = client.get(path)
    assert answer.status_code == 401
    assert answer.json() == {"error": {"code": "unauthorized"}}


def test_keeps_organizations_apart():
    report = send("POST", "/v1/reports", GLOBEX, {"title": "Sales"}, "key-1").json()
    assert send("GET", "/v1/reports", ACME).json() == []
    assert send("GET", f"/v1/reports/{report['id']}", ACME).status_code == 404
    assert send("GET", f"/v1/reports/{report['id']}", GLOBEX).json() == report


def test_does_the_work_once_per_key():
    first = send("POST", "/v1/reports", ACME, {"title": "Sales"}, "key-1")
    again = send("POST", "/v1/reports", ACME, {"title": "Sales"}, "key-1")
    assert (first.status_code, again.status_code) == (201, 201)
    assert again.json() == first.json()
    assert send("GET", "/v1/reports", ACME).json() == [first.json()]

    other_body = send("POST", "/v1/reports", ACME, {"title": "Costs"}, "key-1")
    assert other_body.status_code == 409

    other_organization = send("POST", "/v1/reports", GLOBEX, {"title": "Sales"}, "key-1")
    assert other_organization.json()["id"] != first.json()["id"]


def test_deletes_only_the_organization_of_the_context():
    send("POST", "/v1/reports", ACME, {"title": "Sales"}, "key-1")
    kept = send("POST", "/v1/reports", GLOBEX, {"title": "Sales"}, "key-1").json()
    assert send("DELETE", "/v1/organization-data", ACME, key="key-2").status_code == 204
    assert send("GET", "/v1/reports", ACME).json() == []
    assert send("GET", "/v1/reports", GLOBEX).json() == [kept]
