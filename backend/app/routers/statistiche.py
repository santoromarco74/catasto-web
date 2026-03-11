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


@router.get("/avanzate")
def statistiche_avanzate(conn=Depends(get_db), user=Depends(get_current_user)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT stato, COUNT(*) AS totale
            FROM partita GROUP BY stato ORDER BY totale DESC
            """
        )
        per_stato = [dict(r) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT tipo, COUNT(*) AS totale
            FROM partita GROUP BY tipo ORDER BY totale DESC
            """
        )
        per_tipo = [dict(r) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT COALESCE(natura, 'Non specificata') AS natura, COUNT(*) AS totale
            FROM immobile GROUP BY natura ORDER BY totale DESC LIMIT 15
            """
        )
        per_natura = [dict(r) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT COALESCE(classificazione, 'Non specificata') AS classificazione,
                   COUNT(*) AS totale
            FROM immobile GROUP BY classificazione ORDER BY totale DESC LIMIT 10
            """
        )
        per_classificazione = [dict(r) for r in cur.fetchall()]

    return {
        "per_stato": per_stato,
        "per_tipo": per_tipo,
        "per_natura": per_natura,
        "per_classificazione": per_classificazione,
    }
