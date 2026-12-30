import os
import sqlite3
import time
from collections.abc import Iterator
from contextlib import contextmanager

DATABASE = os.environ.get("REPORTS_DATABASE", "reports.db")
REMEMBER_SECONDS = 15 * 60

SCHEMA = """
CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    title TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_organization ON reports (organization_id);
CREATE TABLE IF NOT EXISTS idempotency_keys (
    organization_id TEXT NOT NULL,
    key TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    answer TEXT,
    PRIMARY KEY (organization_id, key)
);
CREATE TABLE IF NOT EXISTS seen_webhook_ids (
    id TEXT PRIMARY KEY,
    expires_at REAL NOT NULL
);
"""


@contextmanager
def transaction() -> Iterator[sqlite3.Connection]:
    db = sqlite3.connect(DATABASE, isolation_level=None)
    db.row_factory = sqlite3.Row
    try:
        db.execute("BEGIN IMMEDIATE")
        yield db
        db.execute("COMMIT")
    finally:
        db.close()


def create_tables() -> None:
    db = sqlite3.connect(DATABASE)
    db.executescript(SCHEMA)
    db.close()


def remember_webhook_id(webhook_id: str) -> bool:
    now = time.time()
    with transaction() as db:
        db.execute("DELETE FROM seen_webhook_ids WHERE expires_at < ?", (now,))
        added = db.execute(
            "INSERT INTO seen_webhook_ids VALUES (?, ?) ON CONFLICT DO NOTHING",
            (webhook_id, now + REMEMBER_SECONDS),
        )
        return added.rowcount == 1
