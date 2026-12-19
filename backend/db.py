import os
import sqlite3
import ssl
import urllib.parse
from pathlib import Path
from typing import Any, Optional

BASE_DIR = Path(__file__).resolve().parent
IS_SERVERLESS = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))
LOCAL_DB_PATH = Path("/tmp/scix_ecosystem.db") if IS_SERVERLESS else (BASE_DIR / "scix_ecosystem.db")


def get_postgres_url() -> str:
    for var in ("DATABASE_URL_POOLED", "POSTGRES_URL", "DATABASE_URL"):
        val = os.environ.get(var, "").strip()
        if val.startswith("postgres://") or val.startswith("postgresql://"):
            return val
    return ""


def is_postgres_enabled() -> bool:
    return bool(get_postgres_url())


def get_database_status() -> dict:
    pg_url = get_postgres_url()
    if pg_url:
        parsed = urllib.parse.urlparse(pg_url)
        return {
            "connected": True,
            "engine": "postgres",
            "label": "PostgreSQL (Persistent Cloud DB)",
            "host": parsed.hostname or "cloud",
        }
    return {
        "connected": not IS_SERVERLESS,
        "engine": "sqlite-ephemeral" if IS_SERVERLESS else "sqlite-local",
        "label": "Temporary SQLite (/tmp)" if IS_SERVERLESS else "Local SQLite (scix_ecosystem.db)",
        "host": "local",
    }


def _connect_postgres(pg_url: str):
    import pg8000.dbapi

    parsed = urllib.parse.urlparse(pg_url)
    qs = urllib.parse.parse_qs(parsed.query)
    sslmode = (qs.get("sslmode") or [""])[0].lower()
    host = parsed.hostname or "localhost"
    port = parsed.port or 5432
    database = parsed.path.lstrip("/") or "postgres"
    user = urllib.parse.unquote(parsed.username or "postgres")
    password = urllib.parse.unquote(parsed.password or "")

    use_ssl = sslmode in ("require", "verify-ca", "verify-full", "prefer") or host not in (
        "localhost",
        "127.0.0.1",
    )
    ssl_ctx = ssl.create_default_context() if use_ssl else None

    return pg8000.dbapi.connect(
        user=user,
        password=password,
        host=host,
        port=port,
        database=database,
        ssl_context=ssl_ctx,
        timeout=10,
    )


class DBResult:
    def __init__(self, cursor, is_pg: bool):
        self._cursor = cursor
        self._is_pg = is_pg

    def _to_dict(self, row) -> Optional[dict]:
        if row is None:
            return None
        if not self._is_pg:
            return dict(row)
        cols = [d[0] for d in self._cursor.description]
        return dict(zip(cols, row))

    def fetchall(self) -> list[dict]:
        rows = self._cursor.fetchall()
        if not rows:
            return []
        if not self._is_pg:
            return [dict(r) for r in rows]
        cols = [d[0] for d in self._cursor.description]
        return [dict(zip(cols, r)) for r in rows]

    def fetchone(self) -> Optional[dict]:
        return self._to_dict(self._cursor.fetchone())


class DBConn:
    def __init__(self, raw, is_pg: bool):
        self._raw = raw
        self.is_pg = is_pg

    def _adapt_sql(self, sql: str) -> str:
        if not self.is_pg:
            return sql
        return sql.replace("?", "%s")

    def execute(self, sql: str, params: tuple | list = ()) -> DBResult:
        cur = self._raw.cursor()
        cur.execute(self._adapt_sql(sql), tuple(params) if params else ())
        return DBResult(cur, self.is_pg)

    def executemany(self, sql: str, seq_params: list[tuple]) -> None:
        cur = self._raw.cursor()
        cur.executemany(self._adapt_sql(sql), seq_params)

    def scalar(self, sql: str, params: tuple | list = ()) -> Any:
        cur = self._raw.cursor()
        cur.execute(self._adapt_sql(sql), tuple(params) if params else ())
        row = cur.fetchone()
        return row[0] if row else None

    def commit(self) -> None:
        self._raw.commit()

    def close(self) -> None:
        self._raw.close()


def open_raw_connection() -> DBConn:
    pg_url = get_postgres_url()
    if pg_url:
        return DBConn(_connect_postgres(pg_url), is_pg=True)

    LOCAL_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(LOCAL_DB_PATH)
    conn.row_factory = sqlite3.Row
    return DBConn(conn, is_pg=False)


def kv_get(key: str) -> Optional[str]:
    if not is_postgres_enabled():
        return None
    conn = None
    try:
        conn = open_raw_connection()
        conn.execute("CREATE TABLE IF NOT EXISTS app_kv (k TEXT PRIMARY KEY, v TEXT)")
        conn.commit()
        row = conn.execute("SELECT v FROM app_kv WHERE k = ?", (key,)).fetchone()
        return row["v"] if row else None
    except Exception:
        return None
    finally:
        if conn:
            conn.close()


def kv_set(key: str, value: str) -> bool:
    if not is_postgres_enabled():
        return False
    conn = None
    try:
        conn = open_raw_connection()
        conn.execute("CREATE TABLE IF NOT EXISTS app_kv (k TEXT PRIMARY KEY, v TEXT)")
        conn.execute(
            """
            INSERT INTO app_kv (k, v) VALUES (?, ?)
            ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v
            """,
            (key, value),
        )
        conn.commit()
        return True
    except Exception:
        return False
    finally:
        if conn:
            conn.close()
