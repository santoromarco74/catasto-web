from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import require_admin
from app.auth import verify_password
import bcrypt
from pydantic import BaseModel

router = APIRouter(prefix="/admin", tags=["admin"])


class UserCreate(BaseModel):
    username: str
    password: str
    nome_completo: Optional[str] = None
    ruolo: str = "consultatore"
    email: Optional[str] = None


class UserUpdate(BaseModel):
    nome_completo: Optional[str] = None
    ruolo: Optional[str] = None
    email: Optional[str] = None
    attivo: Optional[bool] = None


class PasswordReset(BaseModel):
    new_password: str


def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


# ── Utenti ──────────────────────────────────────────────────────────────────

@router.get("/utenti")
def list_utenti(
    skip: int = 0,
    limit: int = 50,
    conn=Depends(get_db),
    user=Depends(require_admin),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT id, username, nome_completo, ruolo, email, attivo, created_at
            FROM utente ORDER BY username OFFSET %s LIMIT %s
            """,
            (skip, limit),
        )
        rows = cur.fetchall()
        cur.execute("SELECT COUNT(*) AS tot FROM utente")
        total = cur.fetchone()["tot"]
    return {"total": total, "items": [dict(r) for r in rows]}


@router.post("/utenti", status_code=201)
def create_utente(body: UserCreate, conn=Depends(get_db), user=Depends(require_admin)):
    with get_cursor(conn) as cur:
        cur.execute("SELECT id FROM utente WHERE username = %s", (body.username,))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="Username già esistente")
        cur.execute(
            """
            INSERT INTO utente (username, password_hash, nome_completo, ruolo, email)
            VALUES (%s, %s, %s, %s, %s) RETURNING id
            """,
            (body.username, _hash_password(body.password),
             body.nome_completo, body.ruolo, body.email),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    return {"id": new_id, "username": body.username, "ruolo": body.ruolo}


@router.patch("/utenti/{user_id}")
def update_utente(
    user_id: int, body: UserUpdate, conn=Depends(get_db), user=Depends(require_admin)
):
    fields = {k: v for k, v in body.model_dump().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="Nessun campo da aggiornare")
    set_clause = ", ".join(f"{k} = %s" for k in fields)
    with get_cursor(conn) as cur:
        cur.execute(
            f"UPDATE utente SET {set_clause} WHERE id = %s",
            list(fields.values()) + [user_id],
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Utente non trovato")
        conn.commit()
    return {"id": user_id, **fields}


@router.post("/utenti/{user_id}/reset-password")
def reset_password(
    user_id: int, body: PasswordReset, conn=Depends(get_db), user=Depends(require_admin)
):
    with get_cursor(conn) as cur:
        cur.execute(
            "UPDATE utente SET password_hash = %s WHERE id = %s",
            (_hash_password(body.new_password), user_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Utente non trovato")
        conn.commit()
    return {"ok": True}


# ── Audit Log ────────────────────────────────────────────────────────────────

@router.get("/audit")
def audit_log(
    skip: int = 0,
    limit: int = 100,
    conn=Depends(get_db),
    user=Depends(require_admin),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT al.id, al.timestamp, al.user_id, u.username,
                   al.action, al.table_name, al.record_id, al.details
            FROM audit_log al
            LEFT JOIN utente u ON u.id = al.user_id
            ORDER BY al.timestamp DESC
            OFFSET %s LIMIT %s
            """,
            (skip, limit),
        )
        rows = cur.fetchall()
        cur.execute("SELECT COUNT(*) AS tot FROM audit_log")
        total = cur.fetchone()["tot"]
    return {"total": total, "items": [dict(r) for r in rows]}
