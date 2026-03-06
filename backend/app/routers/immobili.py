from fastapi import APIRouter, Depends, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import get_current_user

router = APIRouter(prefix="/immobili", tags=["immobili"])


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
