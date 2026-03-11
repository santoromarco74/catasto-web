from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.database import get_db, get_cursor
from app.dependencies import get_current_user, require_archivista
from pydantic import BaseModel

router = APIRouter(prefix="/partite", tags=["partite"])


class PartitaCreate(BaseModel):
    comune_id: int
    numero_partita: int
    tipo: Optional[str] = "principale"
    stato: Optional[str] = "attiva"
    data_impianto: Optional[str] = None
    note: Optional[str] = None


@router.get("")
def ricerca_partite(
    comune_id: Optional[int] = Query(None),
    numero: Optional[int] = Query(None),
    stato: Optional[str] = Query(None),
    possessore: Optional[str] = Query(None),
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
    if numero:
        filters.append("p.numero_partita = %s")
        params.append(numero)
    if stato:
        filters.append("p.stato = %s")
        params.append(stato)
    if possessore:
        filters.append("pos.cognome_nome ILIKE %s")
        params.append(f"%{possessore}%")

    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT DISTINCT p.id, p.numero_partita, p.tipo, p.stato,
                   p.data_impianto, c.nome AS comune_nome
            FROM partita p
            JOIN comune c ON c.id = p.comune_id
            LEFT JOIN possessore_partita pp ON pp.partita_id = p.id
            LEFT JOIN possessore pos ON pos.id = pp.possessore_id
            {where}
            ORDER BY c.nome, p.numero_partita
            OFFSET %s LIMIT %s
            """,
            params + [skip, limit],
        )
        rows = cur.fetchall()

        cur.execute(
            f"""
            SELECT COUNT(DISTINCT p.id) AS tot
            FROM partita p
            JOIN comune c ON c.id = p.comune_id
            LEFT JOIN possessore_partita pp ON pp.partita_id = p.id
            LEFT JOIN possessore pos ON pos.id = pp.possessore_id
            {where}
            """,
            params,
        )
        total = cur.fetchone()["tot"]

    return {"total": total, "items": [dict(r) for r in rows]}


@router.get("/{partita_id}")
def get_partita(partita_id: int, conn=Depends(get_db), user=Depends(get_current_user)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT p.*, c.nome AS comune_nome
            FROM partita p JOIN comune c ON c.id = p.comune_id
            WHERE p.id = %s
            """,
            (partita_id,),
        )
        partita = cur.fetchone()
        if not partita:
            raise HTTPException(status_code=404, detail="Partita non trovata")

        cur.execute(
            """
            SELECT pos.id, pos.cognome_nome, pos.nome_completo, pos.paternita,
                   pp.tipo_diritto, pp.quota
            FROM possessore pos
            JOIN possessore_partita pp ON pp.possessore_id = pos.id
            WHERE pp.partita_id = %s
            """,
            (partita_id,),
        )
        possessori = cur.fetchall()

        cur.execute(
            """
            SELECT i.id, i.natura, i.localita_nome, i.numero_mappa,
                   i.classe, i.consistenza, i.classificazione
            FROM immobile i WHERE i.partita_id = %s
            """,
            (partita_id,),
        )
        immobili = cur.fetchall()

    return {
        **dict(partita),
        "possessori": [dict(p) for p in possessori],
        "immobili": [dict(i) for i in immobili],
    }


@router.post("", status_code=201)
def create_partita(body: PartitaCreate, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            INSERT INTO partita (comune_id, numero_partita, tipo, stato, data_impianto, note)
            VALUES (%s, %s, %s, %s, %s, %s) RETURNING id
            """,
            (body.comune_id, body.numero_partita, body.tipo, body.stato,
             body.data_impianto, body.note),
        )
        new_id = cur.fetchone()["id"]
        conn.commit()
    return {"id": new_id, **body.model_dump()}


class PartitaUpdate(BaseModel):
    numero_partita: int
    tipo: Optional[str] = "principale"
    stato: Optional[str] = "attiva"
    data_impianto: Optional[str] = None
    note: Optional[str] = None


@router.put("/{partita_id}")
def update_partita(
    partita_id: int,
    body: PartitaUpdate,
    conn=Depends(get_db),
    user=Depends(require_archivista),
):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            UPDATE partita SET numero_partita=%s, tipo=%s, stato=%s,
            data_impianto=%s, note=%s WHERE id=%s
            """,
            (body.numero_partita, body.tipo, body.stato,
             body.data_impianto, body.note, partita_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Partita non trovata")
        conn.commit()
    return {"id": partita_id, **body.model_dump()}


@router.delete("/{partita_id}", status_code=204)
def delete_partita(partita_id: int, conn=Depends(get_db), user=Depends(require_archivista)):
    with get_cursor(conn) as cur:
        cur.execute("DELETE FROM partita WHERE id = %s", (partita_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Partita non trovata")
        conn.commit()
