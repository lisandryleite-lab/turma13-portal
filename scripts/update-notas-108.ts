/**
 * Lança no Ranking (NotaCFO) as notas da Ficha Parcial de Aproveitamento oficial
 * da matrícula 108 (LISANDRY) — 1ª VC → "P1", 2ª VC → "P2", AF → "AF" (ehAF).
 * NFDC fica em 10 (a ficha traz 4,90; por decisão da aluna, 10 por enquanto).
 * Sem nota: EASE e GC ("AG. DEMANDA JUDICIAL").
 *
 *   npx tsx scripts/update-notas-108.ts                  → só mostra o que mudaria
 *   npx tsx scripts/update-notas-108.ts --gravar         → grava
 *   npx tsx scripts/update-notas-108.ts --gravar --apagar-extras
 *        → também apaga notas da 108 que não estão na ficha (ex.: MFIC declarada)
 *
 * Toda criação/edição gera HistoricoNotaCFO, como a API /api/notas-cfo.
 */
import "dotenv/config"
import { PrismaClient } from "../lib/generated/prisma/client"
import { PrismaNeon } from "@prisma/adapter-neon"
import { neonConfig } from "@neondatabase/serverless"
import ws from "ws"

neonConfig.webSocketConstructor = ws
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) })

const MATRICULA = 108
const NFDC = 10

// sigla: [1ª VC, 2ª VC?, AF?]  — ordem da ficha (itens 1–49, 53)
const FICHA: Record<string, [number, number?, number?]> = {
  HPMPE: [9.40],
  OU1: [9.80, 9.70],
  IG: [5.35, 6.45, 8.90],
  GPSEI: [7.90],
  TFM1: [9.75, 9.25],
  SMQV: [9.70],
  DADM: [6.70, 9.80],
  FPC: [9.90],
  ECRI: [9.10],
  DHAAPM: [10],
  DPP1: [10],
  CMSCM2: [10],
  TGA: [9.30],
  GLOFP: [8.90, 9.60],
  EPCR: [7.00],
  TCEM: [7.50, 7.70],
  // EASE: AG. DEMANDA JUDICIAL
  PS: [10],
  OU2: [10, 10],
  TFM2: [9.50, 10],
  PA: [8.50],
  ACE: [9.60],
  SSP: [8.70],
  QAGV: [7.87],
  DPP2: [10],
  UDF: [10, 9.25],
  APHT: [9.30],
  TIC: [7.00, 8.30],
  GRAPP: [10],
  TPE: [8.00, 10],
  // GC: AG. DEMANDA JUDICIAL
  DPPM: [8.35, 8.80],
  LPMO: [8.80, 9.05],
  GPGA: [9.30],
  GPCL: [9.05],
  AP: [10, 10],
  AV: [10, 10],
  AM: [8.37, 6.70],
  MPC: [9.50],
  PO: [7.50, 8.20],
  TDV: [9.33, 8.62],
  PJM: [8.60, 10],
  PE: [8.80],
  POE: [10, 9.00],
  PU: [10, 10],
  AE: [10, 10],
  INTSISP: [9.50],
  TP: [10, 4.00],
  ABAA: [9.70],
}
const APTO = ["MAP1", "MAP2"]
const TCC = 9.80

type Alvo = { disciplina: string; avaliacao: string; valor: number; ehAF: boolean; apto: boolean }

function montarAlvos(): Alvo[] {
  const alvos: Alvo[] = []
  for (const [disciplina, [p1, p2, af]] of Object.entries(FICHA)) {
    alvos.push({ disciplina, avaliacao: "P1", valor: p1, ehAF: false, apto: false })
    if (p2 != null) alvos.push({ disciplina, avaliacao: "P2", valor: p2, ehAF: false, apto: false })
    if (af != null) alvos.push({ disciplina, avaliacao: "AF", valor: af, ehAF: true, apto: false })
  }
  for (const disciplina of APTO) alvos.push({ disciplina, avaliacao: "P1", valor: 10, ehAF: false, apto: true })
  alvos.push({ disciplina: "TCC", avaliacao: "TCC", valor: TCC, ehAF: false, apto: false })
  return alvos
}

async function main() {
  const gravar = process.argv.includes("--gravar")
  const apagarExtras = process.argv.includes("--apagar-extras")

  const user = await prisma.user.findUnique({ where: { matricula: MATRICULA }, select: { id: true, nomeGuerra: true, nfdc: true } })
  if (!user) throw new Error(`Matrícula ${MATRICULA} não encontrada`)
  console.log(`Aluno: ${MATRICULA} ${user.nomeGuerra} — ${gravar ? "GRAVANDO" : "SIMULAÇÃO (use --gravar)"}\n`)

  const alvos = montarAlvos()
  const siglas = new Set((await prisma.disciplina.findMany({ select: { sigla: true } })).map(d => d.sigla))
  const faltando = [...new Set(alvos.map(a => a.disciplina))].filter(s => !siglas.has(s))
  if (faltando.length) console.log(`⚠ Siglas fora da tabela Disciplina (gravadas mesmo assim): ${faltando.join(", ")}\n`)

  const existentes = await prisma.notaCFO.findMany({ where: { userId: user.id } })
  const chave = (d: string, a: string) => `${d}|${a}`
  const mapa = new Map(existentes.map(n => [chave(n.disciplina, n.avaliacao), n]))

  let criar = 0, editar = 0, iguais = 0
  for (const a of alvos) {
    const ex = mapa.get(chave(a.disciplina, a.avaliacao))
    if (ex && ex.valor === a.valor && ex.ehAF === a.ehAF && ex.apto === a.apto) { iguais++; continue }
    console.log(`${ex ? "editar" : "criar "}  ${a.disciplina.padEnd(8)} ${a.avaliacao.padEnd(4)} ${ex ? `${ex.valor} → ` : ""}${a.valor}${a.apto ? " (APTO)" : ""}`)
    ex ? editar++ : criar++
    if (!gravar) continue
    await prisma.$transaction(async tx => {
      const r = await tx.notaCFO.upsert({
        where: { userId_disciplina_avaliacao: { userId: user.id, disciplina: a.disciplina, avaliacao: a.avaliacao } },
        update: { valor: a.valor, ehAF: a.ehAF, apto: a.apto },
        create: { userId: user.id, ...a, autodeclarada: true },
      })
      await tx.historicoNotaCFO.create({
        data: {
          notaCfoId: r.id, alteradoPorId: user.id, tipo: ex ? "edicao" : "criacao",
          valorAnterior: ex ? String(ex.valor) : null, valorNovo: String(a.valor),
          disciplina: a.disciplina, avaliacao: a.avaliacao,
        },
      })
    })
  }

  const alvoChaves = new Set(alvos.map(a => chave(a.disciplina, a.avaliacao)))
  const extras = existentes.filter(n => !alvoChaves.has(chave(n.disciplina, n.avaliacao)))
  if (extras.length) {
    console.log(`\nNotas que NÃO estão na ficha (${apagarExtras ? "serão apagadas" : "mantidas; use --apagar-extras para apagar"}):`)
    for (const n of extras) console.log(`  ${n.disciplina.padEnd(8)} ${n.avaliacao.padEnd(4)} ${n.valor}`)
    if (extras.some(n => n.disciplina === "MFIC")) console.log("  ⚠ A MFIC declarada substitui a MFIC calculada pelas notas — convém apagar.")
    if (gravar && apagarExtras) await prisma.notaCFO.deleteMany({ where: { id: { in: extras.map(n => n.id) } } })
  }

  if (user.nfdc !== NFDC) {
    console.log(`\nNFDC: ${user.nfdc} → ${NFDC}`)
    if (gravar) await prisma.user.update({ where: { id: user.id }, data: { nfdc: NFDC } })
  }

  console.log(`\nResumo: ${criar} a criar, ${editar} a editar, ${iguais} já iguais, ${extras.length} fora da ficha.`)
}

main().catch(e => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
