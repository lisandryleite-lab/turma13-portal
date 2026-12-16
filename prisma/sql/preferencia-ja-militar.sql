-- Quem já foi militar e onde serviu (vedado servir lá como aspirante). Usado no /ranking-oficial.
-- Idempotente: roda a cada build.
ALTER TABLE "PreferenciaOPM" ADD COLUMN IF NOT EXISTS "jaMilitar" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PreferenciaOPM" ADD COLUMN IF NOT EXISTS "serviuEm" TEXT;
