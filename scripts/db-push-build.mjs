// Roda no build da Vercel: sincroniza o schema com o banco (`prisma db push`).
// Só aplica mudanças sem perda de dados: se o Prisma acusar perda (drop de tabela
// ou coluna), o push é recusado, o aviso fica no log e o build segue. Sem
// DATABASE_URL (ex.: build local), não faz nada.
import { spawnSync } from "node:child_process"

if (!process.env.DATABASE_URL) {
  console.log("[db-push-build] DATABASE_URL ausente — pulando prisma db push")
  process.exit(0)
}

const r = spawnSync("npx", ["prisma", "db", "push"], { stdio: "inherit", shell: process.platform === "win32" })
if (r.status !== 0) {
  console.warn("[db-push-build] ⚠️ prisma db push não foi aplicado (veja acima). O build continua; rode `npm run db:push` manualmente.")
}
process.exit(0)
