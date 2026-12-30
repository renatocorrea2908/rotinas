-- Sincronização do Be Your Hero. Sem tabela de usuários: cada par de códigos é uma conta anônima.
-- Os códigos nunca são guardados; só o SHA-256 deles.
CREATE TABLE IF NOT EXISTS conta (
  id TEXT PRIMARY KEY,
  escrita TEXT NOT NULL UNIQUE,
  leitura TEXT NOT NULL UNIQUE,
  criado INTEGER NOT NULL,
  visto INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS evento (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  conta TEXT NOT NULL,
  event_id TEXT NOT NULL,
  corpo TEXT NOT NULL,
  recebido INTEGER NOT NULL,
  UNIQUE (conta, event_id)
);
CREATE INDEX IF NOT EXISTS evento_conta ON evento (conta, seq);
CREATE TABLE IF NOT EXISTS foto (
  conta TEXT NOT NULL,
  parte INTEGER NOT NULL,
  corpo TEXT NOT NULL,
  recebido INTEGER NOT NULL,
  PRIMARY KEY (conta, parte)
);
CREATE TABLE IF NOT EXISTS limite (
  chave TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  expira INTEGER NOT NULL
);
-- versão do texto de consentimento aceito e quando (apagada junto com a conta)
CREATE TABLE IF NOT EXISTS aceite (
  conta TEXT PRIMARY KEY,
  versao TEXT NOT NULL,
  ato TEXT NOT NULL, -- identifica a confirmação na tela: repetir o envio não muda a data
  em INTEGER NOT NULL
);
-- contas que já mandaram alguma foto (as que nunca mandaram somem em 7 dias)
CREATE TABLE IF NOT EXISTS com_foto (
  conta TEXT PRIMARY KEY
);
-- contas que o outro app já leu (as que não forem lidas em 48 h somem)
CREATE TABLE IF NOT EXISTS lida (
  conta TEXT PRIMARY KEY
);
-- contas cujos hábitos já estão no objeto próprio. As tabelas evento e foto acima só servem às que faltam
CREATE TABLE IF NOT EXISTS movida (
  conta TEXT PRIMARY KEY
);
