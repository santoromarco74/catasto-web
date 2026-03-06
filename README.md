# Meridiana Web — v1.5.0

Web app per Meridiana - Archivio Catastale Storico.  
Stack: **FastAPI** (backend) + **React 18 + TypeScript + Vite** (frontend).  
Condivide il database PostgreSQL con l'applicazione desktop.

---

## Prerequisiti

- Python 3.12+
- Node.js 20+
- PostgreSQL 14+ con DB `catasto_storico` già inizializzato dal desktop app

---

## Setup Backend

```bash
cd backend

# Crea e attiva virtualenv
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/Mac

# Installa dipendenze
pip install -r requirements.txt

# Configura variabili d'ambiente
copy .env.example .env          # Windows
# cp .env.example .env          # Linux/Mac
# Modifica .env con le tue credenziali DB e un JWT_SECRET sicuro

# Avvia il server (porta 8000)
uvicorn main:app --reload
```

Documentazione API interattiva: http://localhost:8000/docs

---

## Setup Frontend

```bash
cd frontend

# Installa dipendenze
npm install

# Avvia in sviluppo (porta 5173, proxy verso :8000)
npm run dev

# Build produzione
npm run build
```

App disponibile su: http://localhost:5173

---

## Struttura

```
catasto-web/
├── backend/
│   ├── main.py                  # FastAPI app entry point
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── config.py            # Settings (pydantic-settings)
│       ├── database.py          # Pool psycopg2 + get_db dependency
│       ├── auth.py              # JWT + bcrypt (compatibile con desktop)
│       ├── dependencies.py      # get_current_user, require_admin, ...
│       ├── schemas/auth.py      # Pydantic models
│       └── routers/
│           ├── auth.py          # POST /api/auth/login, GET /api/auth/me
│           ├── comuni.py        # CRUD comuni
│           ├── partite.py       # CRUD + ricerca partite
│           ├── possessori.py    # CRUD + ricerca possessori
│           ├── immobili.py      # Ricerca immobili
│           ├── statistiche.py   # GET /api/statistiche/dashboard
│           └── admin.py         # Utenti + audit log (admin only)
└── frontend/
    ├── package.json
    ├── vite.config.ts           # Proxy /api → localhost:8000
    ├── tailwind.config.js
    └── src/
        ├── main.tsx
        ├── App.tsx              # Router + route guards
        ├── index.css            # Tailwind + classi utility
        ├── api/client.ts        # Axios con JWT interceptor + auto-logout 401
        ├── store/authStore.ts   # Zustand (token + user, persistito in localStorage)
        ├── components/
        │   ├── layout/
        │   │   ├── AppLayout.tsx
        │   │   ├── TopBar.tsx
        │   │   └── Sidebar.tsx  # Navigazione role-aware
        │   └── ui/
        │       └── DataTable.tsx # Tabella con sorting (TanStack Table)
        └── pages/
            ├── LoginPage.tsx
            ├── DashboardPage.tsx
            ├── ComuniPage.tsx
            ├── PartitePage.tsx
            ├── ImmobiliPage.tsx
            ├── PossessoriPage.tsx
            └── admin/
                ├── UtentiPage.tsx
                └── AuditPage.tsx
```

---

## Autenticazione

- Login: `POST /api/auth/login` → JWT Bearer token
- Stessa tabella `utente` e hash bcrypt del desktop app — gli utenti esistenti funzionano subito
- Token scadenza: 8 ore (configurabile via `JWT_EXPIRE_MINUTES`)
- Auto-logout al 401 (token scaduto o revocato)
- 3 ruoli: `admin`, `archivista`, `consultatore`

---

## Prossimi step suggeriti

- [ ] Pagine inserimento/modifica (Comune, Possessore, Partita, Località)
- [ ] Pagina Operazioni partita (voltura, duplica, trasferimento immobili)
- [ ] Esportazione CSV / PDF dalle pagine di ricerca
- [ ] Pagina Reportistica (genealogia partita, report possessore)
- [ ] Pagina Statistiche con grafici avanzati
- [ ] Backup DB dalla web app
- [ ] Deploy con Docker Compose (nginx + fastapi + postgres)
