from fastapi import APIRouter, Depends, HTTPException
from app.auth import verify_password, create_access_token
from app.database import get_db, get_cursor
from app.dependencies import get_current_user
from app.schemas.auth import LoginRequest, TokenResponse, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, conn=Depends(get_db)):
    with get_cursor(conn) as cur:
        cur.execute(
            """
            SELECT id, password_hash, nome_completo, ruolo, email, attivo
            FROM utente WHERE username = %s
            """,
            (body.username,),
        )
        row = cur.fetchone()

    if not row or not row["attivo"]:
        raise HTTPException(status_code=401, detail="Credenziali non valide")

    if not verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")

    token = create_access_token({"sub": str(row["id"]), "ruolo": row["ruolo"]})

    return TokenResponse(
        access_token=token,
        user=UserOut(
            id=row["id"],
            username=body.username,
            nome_completo=row["nome_completo"],
            ruolo=row["ruolo"],
            email=row["email"],
        ),
    )


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(get_current_user)):
    return UserOut(**user)
