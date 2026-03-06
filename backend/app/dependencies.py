from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError
from app.auth import decode_token
from app.database import get_db, get_cursor

bearer = HTTPBearer()


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
    conn=Depends(get_db),
) -> dict:
    """Dependency: verifica JWT e restituisce l'utente corrente."""
    try:
        payload = decode_token(creds.credentials)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Token non valido")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token non valido o scaduto",
            headers={"WWW-Authenticate": "Bearer"},
        )

    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT id, username, nome_completo, ruolo, email, attivo
            FROM utente WHERE id = %s
            """,
            (int(user_id),),
        )
        row = cur.fetchone()

    if not row or not row["attivo"]:
        raise HTTPException(status_code=401, detail="Utente non trovato o disabilitato")

    return {
        "id": row["id"],
        "username": row["username"],
        "nome_completo": row["nome_completo"],
        "ruolo": row["ruolo"],
        "email": row["email"],
    }


def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user["ruolo"] != "admin":
        raise HTTPException(status_code=403, detail="Accesso riservato agli amministratori")
    return user


def require_archivista(user: dict = Depends(get_current_user)) -> dict:
    if user["ruolo"] not in ("admin", "archivista"):
        raise HTTPException(status_code=403, detail="Accesso non autorizzato")
    return user


def require_any_role(user: dict = Depends(get_current_user)) -> dict:
    """Qualsiasi utente autenticato (admin, archivista, consultatore)."""
    return user
