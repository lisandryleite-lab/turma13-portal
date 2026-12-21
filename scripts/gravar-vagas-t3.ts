// Grava as vagas OFICIAIS da escolha de lotação inicial da T3 (CFO 2024.3) em OPM.vagasPrevistas.
// Fonte: BG nº 233, de 21/12/2026 — 5.3.1 "Convocação de Alunos do CFO para escolha de OME
// para Lotação Inicial" (escolha em 23/12/2026, 8h, Auditório da FCAS). Total: 202 vagas.
// Uso: npx tsx scripts/gravar-vagas-t3.ts          (só mostra)
//      npx tsx scripts/gravar-vagas-t3.ts --gravar (grava)
import "dotenv/config"
import { PrismaClient } from "../lib/generated/prisma/client"
import { PrismaNeon } from "@prisma/adapter-neon"
import { neonConfig } from "@neondatabase/serverless"
import ws from "ws"

neonConfig.webSocketConstructor = ws
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) })

// número do batalhão → vagas (BPTur à parte)
const VAGAS_BG233: Record<string, number> = {
  "1": 15, "6": 17, "11": 18, "12": 15, "13": 18, "16": 17, "17": 13,
  "18": 17, "19": 18, "20": 13, "25": 17, "26": 14, BPTUR: 10,
}

function chave(sigla: string): string | null {
  const s = sigla.toUpperCase().replace(/\s/g, "")
  if (s.includes("TUR")) return "BPTUR"
  const m = s.match(/^(\d+)/)
  return m ? m[1] : null
}

async function main() {
  const gravar = process.argv.includes("--gravar")
  const opms = await prisma.oPM.findMany({ select: { id: true, sigla: true, vagasPrevistas: true }, orderBy: { sigla: "asc" } })
  const usadas = new Set<string>()
  let total = 0
  for (const o of opms) {
    const k = chave(o.sigla)
    const v = k ? VAGAS_BG233[k] : undefined
    console.log(`${o.sigla.padEnd(10)} atual=${String(o.vagasPrevistas ?? "—").padEnd(4)} BG233=${v ?? "(fora)"}`)
    if (v === undefined || !k) continue
    if (usadas.has(k)) throw new Error(`Duas OPMs casaram com ${k}`)
    usadas.add(k); total += v
    if (gravar) await prisma.oPM.update({ where: { id: o.id }, data: { vagasPrevistas: v } })
  }
  const faltam = Object.keys(VAGAS_BG233).filter(k => !usadas.has(k))
  console.log(`total casado = ${total} (BG: 202)`, faltam.length ? `FALTAM: ${faltam.join(", ")}` : "")
  if (!gravar) console.log("(simulação — use --gravar)")
}

main().finally(() => prisma.$disconnect())
