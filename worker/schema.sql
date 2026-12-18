-- Una fila por cada vez que alguien entra a un juego. Sin IP.
-- En una base ya creada sin nombre: ALTER TABLE sesiones ADD COLUMN nombre TEXT;
CREATE TABLE IF NOT EXISTS sesiones (
  id       TEXT PRIMARY KEY,
  persona  TEXT NOT NULL,            -- código aleatorio guardado en el navegador
  nombre   TEXT,                     -- nombre que escribió la persona (puede faltar)
  juego    TEXT NOT NULL,
  inicio   INTEGER NOT NULL,         -- milisegundos, reloj del servidor
  ultimo   INTEGER NOT NULL,         -- último aviso recibido
  segundos INTEGER NOT NULL DEFAULT 0 -- tiempo con la pestaña visible
);

-- Ranking de la Ruleta de la Suerte: una fila por partida, con su mejor patrimonio.
CREATE TABLE IF NOT EXISTS ranking (
  partida    TEXT PRIMARY KEY,       -- código aleatorio guardado en el navegador de esa partida
  nombre     TEXT NOT NULL,
  patrimonio REAL NOT NULL,
  fecha      INTEGER NOT NULL        -- milisegundos, reloj del servidor
);

-- Salas online de la Ruleta de la Suerte: una fila por jugador y sala.
CREATE TABLE IF NOT EXISTS salas (
  codigo  TEXT NOT NULL,             -- código de la sala (4 a 8 letras y números)
  partida TEXT NOT NULL,             -- código aleatorio de la partida de ese jugador
  nombre  TEXT NOT NULL,
  dinero  REAL NOT NULL,
  ciudad  TEXT NOT NULL DEFAULT '',
  visto   INTEGER NOT NULL,          -- último aviso, milisegundos del servidor
  PRIMARY KEY (codigo, partida)
);

-- Mensajes a las chicas (IA) por día y partida, para no pasarse del límite gratis.
CREATE TABLE IF NOT EXISTS chat_uso (
  dia     TEXT NOT NULL,             -- AAAA-MM-DD (UTC)
  partida TEXT NOT NULL,
  n       INTEGER NOT NULL,
  PRIMARY KEY (dia, partida)
);

-- Buzón de sugerencias de la Ruleta de la Suerte (todos ven las últimas 50).
CREATE TABLE IF NOT EXISTS sugerencias (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  partida TEXT NOT NULL,             -- código aleatorio de la partida que la escribió
  nombre  TEXT NOT NULL,
  texto   TEXT NOT NULL,
  fecha   INTEGER NOT NULL           -- milisegundos, reloj del servidor
);
