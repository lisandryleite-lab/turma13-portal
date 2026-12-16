// Roda no build da Vercel.
// 1) Garante as tabelas novas com SQL idempotente (CREATE ... IF NOT EXISTS),
//    sem depender do `prisma db push`: o banco de produção tem tabelas antigas
//    que o schema não declara mais, e o push recusa por "perda de dados".
// 2) Tenta o `prisma db push` (sem --accept-data-loss) para o resto; se recusar,
//    só avisa — o build segue.
// Sem DATABASE_URL (ex.: build local), não faz nada.
import { spawnSync } from "node:child_process"
import { readdirSync } from "node:fs"

if (!process.env.DATABASE_URL) {
  console.log("[db-push-build] DATABASE_URL ausente — pulando")
  process.exit(0)
}

const npx = (args) => spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" }).status

for (const f of readdirSync("prisma/sql").filter(n => n.endsWith(".sql")).sort()) {
  const st = npx(["prisma", "db", "execute", "--file", `prisma/sql/${f}`])
  console.log(`[db-push-build] ${f}: ${st === 0 ? "ok" : "FALHOU"}`)
}

if (npx(["prisma", "db", "push"]) !== 0) {
  console.warn("[db-push-build] ⚠️ prisma db push não foi aplicado (veja acima). O build continua.")
}
process.exit(0)
