from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import get_current_user, require_archivista
from pydantic import BaseModel

router = APIRouter(prefix="/comuni", tags=["comuni"])


class ComuneCreate(BaseModel):
    nome: str
    provincia: str
    regione: str
    codice_catastale: Optional[str] = None
    note: Optional[str] = None


@router.get("")
def elenco_comuni(
    search: Optional[str] = Query(None),
    provincia: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    conn=Depends(get_db),
    user=Depends(get_current_user),
):
    filters = []
    params: list = []

    if search:
        filters.append("nome ILIKE %s")
        params.append(f"%{search}%")
    if provincia:
        filters.append("provincia = %s")
        params.append(provincia)

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT c.id, c.nome, c.provincia, c.regione, c.codice_catastale,
                   COUNT(DISTINCT p.id) AS num_partite
            FROM comune c
            LEFT JOIN partita p ON p.comune_id = c.id
            {where}
            GROUP BY c.id, c.nome, c.provincia, c.regione, c.codice_catastale
            ORDER BY c.nome
            OFFSET %s LIMIT %s
            """,
            params + [skip, limit],
        )
        rows = cur.fetchall()

        cur.execute(f"SELECT COUNT(*) AS tot FROM comune c {where}", params)
        total = cur.fetchone()["tot"]

    return {"total": total, "items": [dict(r) for r in rows]}


@router.get("/{comune_id}")
def get_comune(comune_id: int, conn=Depends(get_db), user=Depends(get_current_user)):
    with get_cursor(conn) as cur:
        cur.execute("SELECT * FROM comune WHERE id = %s", (comune_id,))
        row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Comune non trovato")
    return dict(row)


@router.post("", status_code=201)
def create_comune(body: ComuneCreate, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            INSERT INTO comune (nome, provincia, regione, codice_catastale, note)
            VALUES (%s, %s, %s, %s, %s) RETURNING id
            """,
            (body.nome, body.provincia, body.regione, body.codice_catastale, body.note),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    return {"id": new_id, **body.model_dump()}


@router.put("/{comune_id}")
def update_comune(
    comune_id: int,
    body: ComuneCreate,
    conn=Depends(get_db),
    user=Depends(require_archivista),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            UPDATE comune SET nome=%s, provincia=%s, regione=%s,
            codice_catastale=%s, note=%s WHERE id=%s
            """,
            (body.nome, body.provincia, body.regione, body.codice_catastale, body.note, comune_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Comune non trovato")
        conn.commit()
    return {"id": comune_id, **body.model_dump()}


@router.delete("/{comune_id}", status_code=204)
def delete_comune(comune_id: int, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute("DELETE FROM comune WHERE id = %s", (comune_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Comune non trovato")
        conn.commit()
