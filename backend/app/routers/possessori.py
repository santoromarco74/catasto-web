from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import get_current_user, require_archivista
from pydantic import BaseModel

router = APIRouter(prefix="/possessori", tags=["possessori"])


class PossessoreCreate(BaseModel):
    cognome_nome: str
    nome_completo: Optional[str] = None
    paternita: Optional[str] = None
    comune_id: int


@router.get("")
def ricerca_possessori(
    search: Optional[str] = Query(None),
    comune_id: Optional[int] = Query(None),
    skip: int = 0,
    limit: int = 50,
    conn=Depends(get_db),
    user=Depends(get_current_user),
):
    filters = []
    params: list = []

    if search:
        filters.append("(pos.cognome_nome ILIKE %s OR pos.nome_completo ILIKE %s)")
        params += [f"%{search}%", f"%{search}%"]
    if comune_id:
        filters.append("pos.comune_id = %s")
        params.append(comune_id)

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT pos.id, pos.cognome_nome, pos.nome_completo, pos.paternita,
                   c.nome AS comune_nome,
                   COUNT(DISTINCT pp.partita_id) AS num_partite
            FROM possessore pos
            LEFT JOIN comune c ON c.id = pos.comune_id
            LEFT JOIN possessore_partita pp ON pp.possessore_id = pos.id
            {where}
            GROUP BY pos.id, pos.cognome_nome, pos.nome_completo, pos.paternita, c.nome
            ORDER BY pos.cognome_nome
            OFFSET %s LIMIT %s
            """,
            params + [skip, limit],
        )
        rows = cur.fetchall()

        cur.execute(
            f"SELECT COUNT(*) AS tot FROM possessore pos {where}", params
        )
        total = cur.fetchone()["tot"]

    return {"total": total, "items": [dict(r) for r in rows]}


@router.post("", status_code=201)
def create_possessore(
    body: PossessoreCreate, conn=Depends(get_db), user=Depends(require_archivista)
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            INSERT INTO possessore (cognome_nome, nome_completo, paternita, comune_id)
            VALUES (%s, %s, %s, %s) RETURNING id
            """,
            (body.cognome_nome, body.nome_completo, body.paternita, body.comune_id),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    return {"id": new_id, **body.model_dump()}


@router.get("/{possessore_id}")
def get_possessore(possessore_id: int, conn=Depends(get_db), user=Depends(get_current_user)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT pos.*, c.nome AS comune_nome
            FROM possessore pos
            LEFT JOIN comune c ON c.id = pos.comune_id
            WHERE pos.id = %s
            """,
            (possessore_id,),
        )
        possessore = cur.fetchone()
        if not possessore:
            raise HTTPException(status_code=404, detail="Possessore non trovato")

        cur.execute(
            """
            SELECT p.id, p.numero_partita, p.tipo, p.stato,
                   c.nome AS comune_nome, pp.tipo_diritto, pp.quota
            FROM partita p
            JOIN comune c ON c.id = p.comune_id
            JOIN possessore_partita pp ON pp.partita_id = p.id
            WHERE pp.possessore_id = %s
            ORDER BY c.nome, p.numero_partita
            """,
            (possessore_id,),
        )
        partite = cur.fetchall()

    return {**dict(possessore), "partite": [dict(p) for p in partite]}


@router.put("/{possessore_id}")
def update_possessore(
    possessore_id: int,
    body: PossessoreCreate,
    conn=Depends(get_db),
    user=Depends(require_archivista),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            UPDATE possessore SET cognome_nome=%s, nome_completo=%s,
            paternita=%s, comune_id=%s WHERE id=%s
            """,
            (body.cognome_nome, body.nome_completo, body.paternita,
             body.comune_id, possessore_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Possessore non trovato")
        conn.commit()
    return {"id": possessore_id, **body.model_dump()}


@router.delete("/{possessore_id}", status_code=204)
def delete_possessore(possessore_id: int, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute("DELETE FROM possessore WHERE id = %s", (possessore_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Possessore non trovato")
        conn.commit()
