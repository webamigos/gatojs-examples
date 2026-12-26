import json
import sqlite3
import uuid
from collections.abc import Callable

from gato_auth import GatoCall

MAX_REPORTS = 100


class ApiError(Exception):
    def __init__(self, status: int, code: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code


class Reports:
    """The reports of one organization. No method takes an organization id."""

    def __init__(self, db: sqlite3.Connection, call: GatoCall) -> None:
        self.db = db
        self.organization_id = call.organization_id

    def list(self) -> list[dict]:
        rows = self.db.execute(
            "SELECT id, title FROM reports WHERE organization_id = ? ORDER BY title",
            (self.organization_id,),
        )
        return [dict(row) for row in rows]

    def get(self, report_id: str) -> dict:
        row = self.db.execute(
            "SELECT id, title FROM reports WHERE organization_id = ? AND id = ?",
            (self.organization_id, report_id),
        ).fetchone()
        if row is None:
            raise ApiError(404, "report-not-found")
        return dict(row)

    def create(self, title: str) -> dict:
        if len(self.list()) >= MAX_REPORTS:
            raise ApiError(422, "quota-exceeded")
        report = {"id": str(uuid.uuid4()), "title": title}
        self.db.execute(
            "INSERT INTO reports (id, organization_id, title) VALUES (?, ?, ?)",
            (report["id"], self.organization_id, title),
        )
        return report

    def delete_everything(self) -> None:
        for table in ("reports", "idempotency_keys"):
            self.db.execute(
                f"DELETE FROM {table} WHERE organization_id = ?",
                (self.organization_id,),
            )


def once(db: sqlite3.Connection, call: GatoCall, work: Callable[[], dict]) -> dict:
    """Do the work once per idempotency key, then repeat the stored answer."""
    if call.idempotency_key is None:
        raise ApiError(400, "idempotency-key-required")

    row_id = (call.organization_id, call.idempotency_key)
    added = db.execute(
        "INSERT INTO idempotency_keys (organization_id, key, fingerprint)"
        " VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
        (*row_id, call.fingerprint),
    )
    if added.rowcount == 0:
        stored = db.execute(
            "SELECT fingerprint, answer FROM idempotency_keys"
            " WHERE organization_id = ? AND key = ?",
            row_id,
        ).fetchone()
        if stored["fingerprint"] != call.fingerprint:
            raise ApiError(409, "idempotency-key-reused")
        return json.loads(stored["answer"])

    answer = work()
    db.execute(
        "UPDATE idempotency_keys SET answer = ? WHERE organization_id = ? AND key = ?",
        (json.dumps(answer), *row_id),
    )
    return answer
