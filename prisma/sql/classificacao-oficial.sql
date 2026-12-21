-- Classificação oficial do CFO (T3) e vedação do item 4.2 do edital (BG nº 233, 21/12/2026).
-- Idempotente: roda a cada build.
CREATE TABLE IF NOT EXISTS "ClassificacaoOficial" (
  "posicao" INTEGER PRIMARY KEY,
  "nomeCompleto" TEXT NOT NULL,
  "nomeGuerra" TEXT NOT NULL,
  "pm" BOOLEAN NOT NULL DEFAULT false,
  "userId" TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS "ClassificacaoOficial_userId_key" ON "ClassificacaoOficial"("userId");
-- OME em que o aluno (já PM) serviu antes do CFO: não pode ser escolhida (item 4.2).
ALTER TABLE "PreferenciaOPM" ADD COLUMN IF NOT EXISTS "omeAnteriorId" TEXT;
