-- ============================================================
-- SEED DATI DI DEMO — catasto_storico
-- Esegui con: psql -U postgres -d catasto_storico -f seed_demo.sql
-- ============================================================

-- Assicura le tabelle esistano (DDL minimo)
CREATE TABLE IF NOT EXISTS comune (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    provincia VARCHAR(50),
    regione VARCHAR(50),
    codice_catastale VARCHAR(10),
    note TEXT
);

CREATE TABLE IF NOT EXISTS partita (
    id SERIAL PRIMARY KEY,
    comune_id INTEGER NOT NULL REFERENCES comune(id) ON DELETE CASCADE,
    numero_partita INTEGER NOT NULL,
    tipo VARCHAR(20) DEFAULT 'principale' CHECK (tipo IN ('principale','secondaria')),
    stato VARCHAR(20) DEFAULT 'attiva' CHECK (stato IN ('attiva','inattiva')),
    data_impianto DATE,
    note TEXT,
    UNIQUE (comune_id, numero_partita)
);

CREATE TABLE IF NOT EXISTS possessore (
    id SERIAL PRIMARY KEY,
    cognome_nome VARCHAR(200) NOT NULL,
    nome_completo VARCHAR(200),
    paternita VARCHAR(200),
    comune_id INTEGER REFERENCES comune(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS possessore_partita (
    possessore_id INTEGER NOT NULL REFERENCES possessore(id) ON DELETE CASCADE,
    partita_id INTEGER NOT NULL REFERENCES partita(id) ON DELETE CASCADE,
    tipo_diritto VARCHAR(50) DEFAULT 'proprietà',
    quota VARCHAR(20),
    PRIMARY KEY (possessore_id, partita_id)
);

CREATE TABLE IF NOT EXISTS immobile (
    id SERIAL PRIMARY KEY,
    partita_id INTEGER NOT NULL REFERENCES partita(id) ON DELETE CASCADE,
    natura VARCHAR(100),
    localita_nome VARCHAR(200),
    numero_mappa VARCHAR(20),
    classe VARCHAR(10),
    consistenza VARCHAR(50),
    classificazione VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS utente (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(200) NOT NULL,
    nome_completo VARCHAR(100),
    ruolo VARCHAR(20) DEFAULT 'consultatore' CHECK (ruolo IN ('admin','archivista','consultatore')),
    email VARCHAR(100),
    attivo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id INTEGER REFERENCES utente(id) ON DELETE SET NULL,
    action VARCHAR(50),
    table_name VARCHAR(50),
    record_id INTEGER,
    details JSONB
);

-- ============================================================
-- COMUNI (se non esistono già, inserisce comuni di esempio)
-- ============================================================
INSERT INTO comune (nome, provincia, regione, codice_catastale) VALUES
  ('Napoli',    'NA', 'Campania',  'F839'),
  ('Avellino',  'AV', 'Campania',  'A509'),
  ('Salerno',   'SA', 'Campania',  'H703'),
  ('Caserta',   'CE', 'Campania',  'B963'),
  ('Benevento', 'BN', 'Campania',  'A783')
ON CONFLICT DO NOTHING;

-- ============================================================
-- POSSESSORI
-- ============================================================
INSERT INTO possessore (cognome_nome, nome_completo, paternita, comune_id) VALUES
  ('Russo Antonio',      'Antonio Russo',      'fu Giuseppe',     (SELECT id FROM comune WHERE nome='Napoli' LIMIT 1)),
  ('Esposito Maria',     'Maria Esposito',     'fu Luigi',        (SELECT id FROM comune WHERE nome='Napoli' LIMIT 1)),
  ('De Luca Giovanni',   'Giovanni De Luca',   'fu Francesco',    (SELECT id FROM comune WHERE nome='Avellino' LIMIT 1)),
  ('Ferrara Carmela',    'Carmela Ferrara',    'fu Salvatore',    (SELECT id FROM comune WHERE nome='Salerno' LIMIT 1)),
  ('Marino Luigi',       'Luigi Marino',       'fu Pasquale',     (SELECT id FROM comune WHERE nome='Caserta' LIMIT 1)),
  ('Sorrentino Rosa',    'Rosa Sorrentino',    'fu Carmine',      (SELECT id FROM comune WHERE nome='Napoli' LIMIT 1)),
  ('Vitale Gennaro',     'Gennaro Vitale',     'fu Domenico',     (SELECT id FROM comune WHERE nome='Benevento' LIMIT 1)),
  ('Conte Filomena',     'Filomena Conte',     'fu Antonio',      (SELECT id FROM comune WHERE nome='Salerno' LIMIT 1)),
  ('Bruno Raffaele',     'Raffaele Bruno',     'fu Nicola',       (SELECT id FROM comune WHERE nome='Avellino' LIMIT 1)),
  ('Ricci Teresa',       'Teresa Ricci',       'fu Vincenzo',     (SELECT id FROM comune WHERE nome='Caserta' LIMIT 1))
ON CONFLICT DO NOTHING;

-- ============================================================
-- PARTITE
-- ============================================================
INSERT INTO partita (comune_id, numero_partita, tipo, stato, data_impianto, note) VALUES
  ((SELECT id FROM comune WHERE nome='Napoli' LIMIT 1),    1,  'principale',  'attiva',   '1900-01-15', 'Prima partita storica'),
  ((SELECT id FROM comune WHERE nome='Napoli' LIMIT 1),    2,  'principale',  'attiva',   '1902-03-20', NULL),
  ((SELECT id FROM comune WHERE nome='Napoli' LIMIT 1),    3,  'secondaria',  'inattiva', '1905-07-10', 'Partita chiusa per trasferimento'),
  ((SELECT id FROM comune WHERE nome='Napoli' LIMIT 1),    4,  'principale',  'attiva',   '1910-11-05', NULL),
  ((SELECT id FROM comune WHERE nome='Avellino' LIMIT 1),  1,  'principale',  'attiva',   '1898-06-01', 'Fondo agricolo'),
  ((SELECT id FROM comune WHERE nome='Avellino' LIMIT 1),  2,  'principale',  'attiva',   '1901-09-14', NULL),
  ((SELECT id FROM comune WHERE nome='Avellino' LIMIT 1),  3,  'secondaria',  'attiva',   '1915-02-28', NULL),
  ((SELECT id FROM comune WHERE nome='Salerno' LIMIT 1),   1,  'principale',  'attiva',   '1900-04-03', NULL),
  ((SELECT id FROM comune WHERE nome='Salerno' LIMIT 1),   2,  'principale',  'inattiva', '1903-12-12', 'Eredità contestata'),
  ((SELECT id FROM comune WHERE nome='Caserta' LIMIT 1),   1,  'principale',  'attiva',   '1897-08-22', 'Terreno boschivo'),
  ((SELECT id FROM comune WHERE nome='Caserta' LIMIT 1),   2,  'principale',  'attiva',   '1912-05-17', NULL),
  ((SELECT id FROM comune WHERE nome='Benevento' LIMIT 1), 1,  'principale',  'attiva',   '1904-10-30', NULL),
  ((SELECT id FROM comune WHERE nome='Benevento' LIMIT 1), 2,  'secondaria',  'inattiva', '1908-03-08', NULL)
ON CONFLICT (comune_id, numero_partita) DO NOTHING;

-- ============================================================
-- IMMOBILI
-- ============================================================
INSERT INTO immobile (partita_id, natura, localita_nome, numero_mappa, classe, consistenza, classificazione) VALUES
  -- Napoli partita 1
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=1),
   'Fabbricato', 'Borgo Marinari', '42/A', '3', '8 vani', 'A/2'),
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=1),
   'Corte', 'Borgo Marinari', '42/B', '1', '120 mq', NULL),

  -- Napoli partita 2
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=2),
   'Fabbricato', 'Posillipo', '87', '2', '6 vani', 'A/3'),

  -- Napoli partita 4
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=4),
   'Magazzino', 'Porto', '15', '1', '200 mq', 'C/2'),

  -- Avellino partita 1
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=1),
   'Terreno', 'Contrada Fontana', '101', '2', '3.5 ha', 'D/10'),
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=1),
   'Terreno', 'Contrada Fontana', '102', '1', '1.2 ha', 'D/10'),

  -- Avellino partita 2
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=2),
   'Fabbricato', 'Via Roma', '55', '3', '4 vani', 'A/4'),

  -- Salerno partita 1
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Salerno' AND p.numero_partita=1),
   'Fabbricato', 'Lungomare', '23', '4', '10 vani', 'A/1'),
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Salerno' AND p.numero_partita=1),
   'Terreno', 'Frazioni', '200', '3', '0.8 ha', NULL),

  -- Caserta partita 1
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Caserta' AND p.numero_partita=1),
   'Bosco', 'Bosco Reale', '300', NULL, '12 ha', NULL),

  -- Caserta partita 2
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Caserta' AND p.numero_partita=2),
   'Fabbricato', 'Centro Storico', '10', '2', '5 vani', 'A/3'),

  -- Benevento partita 1
  ((SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Benevento' AND p.numero_partita=1),
   'Terreno', 'Contrada Torrione', '450', '2', '2.1 ha', NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- LEGAMI POSSESSORE <-> PARTITA
-- ============================================================
INSERT INTO possessore_partita (possessore_id, partita_id, tipo_diritto, quota) VALUES
  -- Russo Antonio → Napoli 1 e 2
  ((SELECT id FROM possessore WHERE cognome_nome='Russo Antonio' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=1),
   'proprietà', '1/2'),
  ((SELECT id FROM possessore WHERE cognome_nome='Russo Antonio' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=2),
   'proprietà', '1/1'),

  -- Esposito Maria → Napoli 1 (comproprietaria)
  ((SELECT id FROM possessore WHERE cognome_nome='Esposito Maria' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=1),
   'proprietà', '1/2'),

  -- Esposito Maria → Napoli 4
  ((SELECT id FROM possessore WHERE cognome_nome='Esposito Maria' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Napoli' AND p.numero_partita=4),
   'usufrutto', '1/1'),

  -- De Luca Giovanni → Avellino 1 e 2
  ((SELECT id FROM possessore WHERE cognome_nome='De Luca Giovanni' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=1),
   'proprietà', '1/1'),
  ((SELECT id FROM possessore WHERE cognome_nome='De Luca Giovanni' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=2),
   'proprietà', '2/3'),

  -- Bruno Raffaele → Avellino 2 (comproprietario)
  ((SELECT id FROM possessore WHERE cognome_nome='Bruno Raffaele' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Avellino' AND p.numero_partita=2),
   'proprietà', '1/3'),

  -- Ferrara Carmela → Salerno 1
  ((SELECT id FROM possessore WHERE cognome_nome='Ferrara Carmela' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Salerno' AND p.numero_partita=1),
   'proprietà', '1/1'),

  -- Marino Luigi → Caserta 1 e 2
  ((SELECT id FROM possessore WHERE cognome_nome='Marino Luigi' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Caserta' AND p.numero_partita=1),
   'proprietà', '1/1'),
  ((SELECT id FROM possessore WHERE cognome_nome='Marino Luigi' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Caserta' AND p.numero_partita=2),
   'proprietà', '1/2'),

  -- Ricci Teresa → Caserta 2 (comproprietaria)
  ((SELECT id FROM possessore WHERE cognome_nome='Ricci Teresa' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Caserta' AND p.numero_partita=2),
   'proprietà', '1/2'),

  -- Vitale Gennaro → Benevento 1
  ((SELECT id FROM possessore WHERE cognome_nome='Vitale Gennaro' LIMIT 1),
   (SELECT p.id FROM partita p JOIN comune c ON p.comune_id=c.id WHERE c.nome='Benevento' AND p.numero_partita=1),
   'proprietà', '1/1')
ON CONFLICT (possessore_id, partita_id) DO NOTHING;

-- ============================================================
-- UTENTE ADMIN (password: admin123)
-- Hash bcrypt di 'admin123'
-- ============================================================
INSERT INTO utente (username, password_hash, nome_completo, ruolo, email, attivo) VALUES
  ('admin',
   '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
   'Amministratore',
   'admin',
   'admin@catasto.it',
   TRUE),
  ('archivista',
   '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
   'Mario Archivista',
   'archivista',
   'archivista@catasto.it',
   TRUE),
  ('consultatore',
   '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
   'Lucia Consultatore',
   'consultatore',
   'consultatore@catasto.it',
   TRUE)
ON CONFLICT (username) DO NOTHING;

-- ============================================================
-- RIEPILOGO
-- ============================================================
DO $$
BEGIN
  RAISE NOTICE 'Seed completato:';
  RAISE NOTICE '  Comuni:      %', (SELECT COUNT(*) FROM comune);
  RAISE NOTICE '  Possessori:  %', (SELECT COUNT(*) FROM possessore);
  RAISE NOTICE '  Partite:     %', (SELECT COUNT(*) FROM partita);
  RAISE NOTICE '  Immobili:    %', (SELECT COUNT(*) FROM immobile);
  RAISE NOTICE '  Utenti:      %', (SELECT COUNT(*) FROM utente);
END $$;
