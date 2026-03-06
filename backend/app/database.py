from psycopg2 import pool
from psycopg2.extras import RealDictCursor
from contextlib import contextmanager
from app.config import settings
import logging

logger = logging.getLogger(__name__)

_pool: pool.ThreadedConnectionPool | None = None


def init_pool() -> None:
    global _pool
    _pool = pool.ThreadedConnectionPool(
        minconn=2,
        maxconn=20,
        host=settings.db_host,
        port=settings.db_port,
        dbname=settings.db_name,
        user=settings.db_user,
        password=settings.db_password,
        options=f"-c search_path={settings.db_schema}",
    )
    logger.info(f"Pool DB inizializzato: {settings.db_name}@{settings.db_host}:{settings.db_port}")


def close_pool() -> None:
    global _pool
    if _pool:
        _pool.closeall()
        _pool = None


def get_db():
    """FastAPI dependency — restituisce una connessione con RealDictCursor."""
    if _pool is None:
        raise RuntimeError("Pool DB non inizializzato")
    conn = _pool.getconn()
    try:
        yield conn
    finally:
        conn.rollback()
        _pool.putconn(conn)


@contextmanager
def get_cursor(conn):
    """Helper per aprire un cursore che restituisce dict."""
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        yield cur
