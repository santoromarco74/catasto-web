from fastapi import APIRouter, Depends
from app.database import get_db, get_cursor
from app.dependencies import get_current_user

router = APIRouter(prefix="/statistiche", tags=["statistiche"])


@router.get("/dashboard")
def dashboard_stats(conn=Depends(get_db), user=Depends(get_current_user)):
    with get_cursor(conn) as cur:
        cur.execute("SELECT COUNT(*) AS tot FROM comune")
        n_comuni = cur.fetchone()["tot"]

        cur.execute("SELECT COUNT(*) AS tot FROM partita")
        n_partite = cur.fetchone()["tot"]

        cur.execute("SELECT COUNT(*) AS tot FROM partita WHERE stato = 'attiva'")
        n_attive = cur.fetchone()["tot"]

        cur.execute("SELECT COUNT(*) AS tot FROM possessore")
        n_possessori = cur.fetchone()["tot"]

        cur.execute("SELECT COUNT(*) AS tot FROM immobile")
        n_immobili = cur.fetchone()["tot"]

        cur.execute(
            """
            SELECT c.nome, COUNT(p.id) AS num_partite
            FROM comune c
            LEFT JOIN partita p ON p.comune_id = c.id
            GROUP BY c.nome ORDER BY num_partite DESC LIMIT 10
            """
        )
        top_comuni = [dict(r) for r in cur.fetchall()]

    return {
        "n_comuni": n_comuni,
        "n_partite": n_partite,
        "n_partite_attive": n_attive,
        "n_possessori": n_possessori,
        "n_immobili": n_immobili,
        "top_comuni": top_comuni,
    }
