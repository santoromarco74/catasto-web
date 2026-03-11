from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.database import init_pool, close_pool
from app.routers import auth, comuni, partite, possessori, immobili, statistiche, admin, esportazioni, proprieta


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_pool()
    yield
    close_pool()


app = FastAPI(
    title="Meridiana Web API",
    version="1.5.0",
    description="API REST per Meridiana — Archivio Catastale Storico",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PREFIX = "/api"
app.include_router(auth.router,        prefix=PREFIX)
app.include_router(comuni.router,      prefix=PREFIX)
app.include_router(partite.router,     prefix=PREFIX)
app.include_router(possessori.router,  prefix=PREFIX)
app.include_router(immobili.router,    prefix=PREFIX)
app.include_router(statistiche.router, prefix=PREFIX)
app.include_router(admin.router,       prefix=PREFIX)
app.include_router(esportazioni.router, prefix=PREFIX)
app.include_router(proprieta.router,   prefix=PREFIX)


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.5.0"}