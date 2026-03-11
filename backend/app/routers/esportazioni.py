from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from typing import Optional
from io import BytesIO, StringIO
import pandas as pd
from app.database import get_db, get_cursor
from app.dependencies import get_current_user

router = APIRouter(prefix="/esportazioni", tags=["esportazioni"])


def _stream_excel(df: pd.DataFrame, filename: str) -> StreamingResponse:
    buf = BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False)
    buf.seek(0)
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )


def _stream_csv(df: pd.DataFrame, filename: str) -> StreamingResponse:
    buf = StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(buf, media_type="text/csv; charset=utf-8", headers=headers)


@router.get("/partite")
def esporta_partite(
    formato: str = Query("excel", pattern="^(excel|csv)$"),
    comune_id: Optional[int] = Query(None),
    stato: Optional[str] = Query(None),
    conn=Depends(get_db),
    user=Depends(get_current_user),
):
    filters = []
    params: list = []
    if comune_id:
        filters.append("p.comune_id = %s")
        params.append(comune_id)
    if stato:
        filters.append("p.stato = %s")
        params.append(stato)
    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT p.id, p.numero_partita, p.tipo, p.stato, p.data_impianto,
                   c.nome AS comune, c.provincia, p.note
            FROM partita p
            JOIN comune c ON c.id = p.comune_id
            {where}
            ORDER BY c.nome, p.numero_partita
            """,
            params,
        )
        rows = cur.fetchall()

    df = pd.DataFrame([dict(r) for r in rows])
    if formato == "csv":
        return _stream_csv(df, "partite.csv")
    return _stream_excel(df, "partite.xlsx")


@router.get("/possessori")
def esporta_possessori(
    formato: str = Query("excel", pattern="^(excel|csv)$"),
    search: Optional[str] = Query(None),
    comune_id: Optional[int] = Query(None),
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
                   c.nome AS comune,
                   COUNT(DISTINCT pp.partita_id) AS num_partite
            FROM possessore pos
            LEFT JOIN comune c ON c.id = pos.comune_id
            LEFT JOIN possessore_partita pp ON pp.possessore_id = pos.id
            {where}
            GROUP BY pos.id, pos.cognome_nome, pos.nome_completo, pos.paternita, c.nome
            ORDER BY pos.cognome_nome
            """,
            params,
        )
        rows = cur.fetchall()

    df = pd.DataFrame([dict(r) for r in rows])
    if formato == "csv":
        return _stream_csv(df, "possessori.csv")
    return _stream_excel(df, "possessori.xlsx")


@router.get("/immobili")
def esporta_immobili(
    formato: str = Query("excel", pattern="^(excel|csv)$"),
    comune_id: Optional[int] = Query(None),
    natura: Optional[str] = Query(None),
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
    where = ("WHERE " + " AND ".join(filters)) if filters else ""

    with get_cursor(conn) as cur:
        cur.execute(
            f"""
            SELECT i.id, i.natura, i.localita_nome, i.numero_mappa,
                   i.classe, i.consistenza, i.classificazione,
                   p.numero_partita, c.nome AS comune
            FROM immobile i
            JOIN partita p ON p.id = i.partita_id
            JOIN comune c ON c.id = p.comune_id
            {where}
            ORDER BY c.nome, p.numero_partita
            """,
            params,
        )
        rows = cur.fetchall()

    df = pd.DataFrame([dict(r) for r in rows])
    if formato == "csv":
        return _stream_csv(df, "immobili.csv")
    return _stream_excel(df, "immobili.xlsx")
