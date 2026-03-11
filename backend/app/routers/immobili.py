from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import get_current_user, require_archivista
from pydantic import BaseModel

router = APIRouter(prefix="/immobili", tags=["immobili"])


class ImmobileCreate(BaseModel):
    partita_id: int
    natura: Optional[str] = None
    localita_nome: Optional[str] = None
    numero_mappa: Optional[str] = None
    classe: Optional[str] = None
    consistenza: Optional[str] = None
    classificazione: Optional[str] = None


@router.get("")
def ricerca_immobili(
    comune_id: Optional[int] = Query(None),
    natura: Optional[str] = Query(None),
    localita: Optional[str] = Query(None),
    classificazione: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    conn=Depends(get_db),
    user=Depends(get_current_user),
):
    filters = []
    params: list = []

    if comune_id:
        filters.append("p.comune_id = %s")
        params.append(comune_id)
    if natura:
        filters.append("i.natura ILIKE %s")
        params.append(f"%{natura}%")
    if localita:
        filters.append("i.localita_nome ILIKE %s")
        params.append(f"%{localita}%")
    if classificazione:
        filters.append("i.classificazione ILIKE %s")
        params.append(f"%{classificazione}%")

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT i.id, i.natura, i.localita_nome, i.numero_mappa,
                   i.classe, i.consistenza, i.classificazione,
                   p.numero_partita, c.nome AS comune_nome
            FROM immobile i
            JOIN partita p ON p.id = i.partita_id
            JOIN comune c ON c.id = p.comune_id
            {where}
            ORDER BY c.nome, p.numero_partita
            OFFSET %s LIMIT %s
            """,
            params + [skip, limit],
        )
        rows = cur.fetchall()

        cur.execute(
            f"""
            SELECT COUNT(*) AS tot FROM immobile i
            JOIN partita p ON p.id = i.partita_id
            JOIN comune c ON c.id = p.comune_id
            {where}
            """,
            params,
        )
        total = cur.fetchone()["tot"]

    return {"total": total, "items": [dict(r) for r in rows]}


@router.post("", status_code=201)
def create_immobile(body: ImmobileCreate, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            INSERT INTO immobile (partita_id, natura, localita_nome, numero_mappa,
                                  classe, consistenza, classificazione)
            VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id
            """,
            (body.partita_id, body.natura, body.localita_nome, body.numero_mappa,
             body.classe, body.consistenza, body.classificazione),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    return {"id": new_id, **body.model_dump()}


@router.put("/{immobile_id}")
def update_immobile(
    immobile_id: int,
    body: ImmobileCreate,
    conn=Depends(get_db),
    user=Depends(require_archivista),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            UPDATE immobile SET partita_id=%s, natura=%s, localita_nome=%s,
            numero_mappa=%s, classe=%s, consistenza=%s, classificazione=%s
            WHERE id=%s
            """,
            (body.partita_id, body.natura, body.localita_nome, body.numero_mappa,
             body.classe, body.consistenza, body.classificazione, immobile_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Immobile non trovato")
        conn.commit()
    return {"id": immobile_id, **body.model_dump()}


@router.delete("/{immobile_id}", status_code=204)
def delete_immobile(immobile_id: int, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute("DELETE FROM immobile WHERE id = %s", (immobile_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Immobile non trovato")
        conn.commit()
