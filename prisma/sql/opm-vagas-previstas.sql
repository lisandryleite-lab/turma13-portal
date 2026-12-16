-- Vagas previstas por batalhão para a nossa turma (editável pelo admin em /ranking-oficial).
-- Idempotente: roda a cada build.
ALTER TABLE "OPM" ADD COLUMN IF NOT EXISTS "vagasPrevistas" INTEGER;
