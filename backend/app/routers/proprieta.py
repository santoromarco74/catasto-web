from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import require_archivista
from pydantic import BaseModel

router = APIRouter(prefix="/proprieta", tags=["proprieta"])


class ProprietaCreate(BaseModel):
    possessore_id: int
    partita_id: int
    tipo_diritto: Optional[str] = None
    quota: Optional[str] = None


@router.post("", status_code=201)
def create_proprieta(
    body: ProprietaCreate, conn=Depends(get_db), user=Depends(require_archivista)
):
    with get_cursor(conn) as cur:
        # Verifica che possessore e partita esistano
        cur.execute("SELECT id FROM possessore WHERE id = %s", (body.possessore_id,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="Possessore non trovato")
        cur.execute("SELECT id FROM partita WHERE id = %s", (body.partita_id,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="Partita non trovata")

        cur.execute(
            """
            INSERT INTO possessore_partita (possessore_id, partita_id, tipo_diritto, quota)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (possessore_id, partita_id) DO UPDATE
              SET tipo_diritto = EXCLUDED.tipo_diritto,
                  quota = EXCLUDED.quota
            RETURNING possessore_id, partita_id
            """,
            (body.possessore_id, body.partita_id, body.tipo_diritto, body.quota),
        )
        conn.commit()
    return body.model_dump()


@router.delete("", status_code=204)
def delete_proprieta(
    possessore_id: int,
    partita_id: int,
    conn=Depends(get_db),
    user=Depends(require_archivista),
):
    with get_cursor(conn) as cur:
        cur.execute(
            "DELETE FROM possessore_partita WHERE possessore_id=%s AND partita_id=%s",
            (possessore_id, partita_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Proprietà non trovata")
        conn.commit()
