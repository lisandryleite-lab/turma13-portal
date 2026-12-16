-- Cria a tabela NotaFinalOficial (ranking oficial) sem mexer no resto do banco.
-- Idempotente: pode rodar a cada build. DDL igual ao gerado pelo Prisma.
CREATE TABLE IF NOT EXISTS "NotaFinalOficial" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NotaFinalOficial_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "NotaFinalOficial_userId_key" ON "NotaFinalOficial"("userId");

DO $$
BEGIN
    ALTER TABLE "NotaFinalOficial" ADD CONSTRAINT "NotaFinalOficial_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
