// Grava a CLASSIFICAÇÃO OFICIAL do CFO 2026 (T3, 183 alunos) na tabela ClassificacaoOficial
// e liga cada posição ao aluno do portal (User turma 3) pelo nome completo.
// Entrada: JSON [{ posicao, resto: "NOME COMPLETO NOME DE GUERRA", pm }] extraído do PDF
// "CLASSIFICAÇÃO CFO 2026.pdf" (pdftotext -raw). CPF, inscrição e nascimento NÃO entram no banco.
// Uso: npx tsx scripts/gravar-classificacao-oficial.ts <arquivo.json> [--gravar]
import "dotenv/config"
import { readFileSync } from "node:fs"
import { PrismaClient } from "../lib/generated/prisma/client"
import { PrismaNeon } from "@prisma/adapter-neon"
import { neonConfig } from "@neondatabase/serverless"
import ws from "ws"

neonConfig.webSocketConstructor = ws
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) })

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z ]/g, " ").replace(/\s+/g, " ").trim()

type Entrada = { posicao: number; resto: string; pm: boolean }

// Nome completo diferente no cadastro do portal (conferido à mão): posição → matrícula no portal
const MANUAL: Record<number, number> = { 14: 197, 85: 200, 98: 160, 125: 8, 148: 195 }
const MANUAIS = new Set(Object.values(MANUAL))

async function main() {
  const [arq] = process.argv.slice(2).filter(a => !a.startsWith("--"))
  const gravar = process.argv.includes("--gravar")
  const lista = JSON.parse(readFileSync(arq, "utf8")) as Entrada[]
  const users = await prisma.user.findMany({ where: { turma: 3 }, select: { id: true, matricula: true, nomeGuerra: true, nomeCompleto: true } })

  // nome completo mais longo primeiro (evita "JOSÉ SILVA" casar dentro de "JOSÉ SILVA SANTOS")
  const porNome = users.map(u => ({ ...u, n: norm(u.nomeCompleto) })).filter(u => u.n).sort((a, b) => b.n.length - a.n.length)
  const usados = new Set<string>()
  const linhas = lista.map(e => {
    const r = norm(e.resto)
    const manual = MANUAL[e.posicao] != null ? porNome.find(u => u.matricula === MANUAL[e.posicao]) : undefined
    const u = manual ?? porNome.find(u => !usados.has(u.id) && !MANUAIS.has(u.matricula) && (r === u.n || r.startsWith(u.n + " ")))
    if (u) usados.add(u.id)
    // no ajuste manual o nome do PDF vale (o do portal está errado); guerra = a do portal
    const nomeCompleto = u && !manual ? u.nomeCompleto.toUpperCase() : e.resto
    const nomeGuerra = u ? (manual ? u.nomeGuerra : r.slice(u.n.length).trim()) : ""
    return { posicao: e.posicao, nomeCompleto, nomeGuerra, pm: e.pm, userId: u?.id ?? null, mat: u?.matricula }
  })

  const casados = linhas.filter(l => l.userId)
  console.log(`${lista.length} na classificação · ${users.length} usuários turma 3 · ${casados.length} casados`)
  const semClass = users.filter(u => !usados.has(u.id))
  console.log("Classificados SEM usuário:", linhas.filter(l => !l.userId).map(l => `${l.posicao}º ${l.nomeCompleto}`).join("; "))
  console.log("Usuários do portal SEM classificação:", semClass.map(u => `${u.matricula} ${u.nomeGuerra} (${u.nomeCompleto})`).join("; ") || "nenhum")

  if (!gravar) { console.log("(simulação — use --gravar)"); return }
  await prisma.$transaction([
    prisma.classificacaoOficial.deleteMany({}),
    prisma.classificacaoOficial.createMany({ data: linhas.map(({ mat: _m, ...l }) => l) }),
  ])
  console.log("gravado")
}

main().finally(() => prisma.$disconnect())
