// Ranking oficial + controle de vagas por batalhão (dados compartilhados por
// /ranking-oficial e /ranking-oficial/[slug]).
//
// Fonte das vagas de cada OME, nesta ordem:
//   1. `OPM.vagasPrevistas` — número digitado pelo admin (quadro oficial da turma,
//      quando sair);
//   2. estimativa: quadro da escolha da T2 proporcional ao tamanho da turma
//      (lib/simulacao-batalhao).
// Ordem: CLASSIFICAÇÃO OFICIAL do CFO (tabela ClassificacaoOficial, PDF de dez/2026);
// quem não está nela (ex.: aguardando a nota final) mas lançou nota é ENCAIXADO
// pela nota: fica antes do primeiro classificado que lançou nota menor que a dele
// (posição marcada como estimada). Sem nota e sem classificação = fim da fila. A simulação percorre
// essa ordem e cada aluno fica com a primeira das suas 3 opções que ainda tiver vaga.
// Só entra quem marcou opções, então o quadro é parcial enquanto faltar gente.
// Item 4.2 do edital (BG nº 233): quem já era PM não pode escolher a OME em que
// serviu antes do CFO (PreferenciaOPM.omeAnteriorId) — essa opção é ignorada.
import { prisma } from "@/lib/prisma"
import { efetivoRanking } from "@/lib/escalas-cia"
import { historicoDe, simularAlocacao } from "@/lib/simulacao-batalhao"
import { baseDaSigla } from "@/lib/batalhoes-base"

export type LinhaRanking = {
  userId: string
  /** nota final lançada pelo aluno (null = não lançou) */
  valor: number | null
  nomeGuerra: string
  matricula: number
  pelotao: number | null
  /** posição na classificação oficial; se `estimada`, posição aproximada pela nota lançada (null = sem nota e sem classificação) */
  posicao: number | null
  /** true = fora da classificação oficial, posição estimada pela nota */
  estimada: boolean
  /** já era PMPE antes do CFO (classificação oficial) */
  pm: boolean
  /** índice sequencial no ranking (0-based) */
  idx: number
  /** siglas das opções, em ordem (sem as "especiais") */
  opcoes: string[]
  /** resultado da simulação: batalhão e qual opção o levou lá; null = sem vaga nas 3 */
  sim: { sigla: string; opcao: number } | null
}

export type BatalhaoQuadro = {
  id: string
  sigla: string
  slug: string
  nome: string
  /** vagas usadas na simulação */
  vagas: number
  fonte: "oficial" | "estimada"
  vagasT2: number | null
  vagasEstimadas: number | null
  /** quantos o têm como 1ª opção */
  primeira: number
  /** quantos o têm em qualquer das 3 opções */
  qualquerOpcao: number
  ocupadas: number
  restantes: number
  /** classificação oficial do último que entrou (null = ainda há vaga, ou ninguém entrou / sem classificação) */
  corte: number | null
  /** último que entrou até agora (mesmo com vaga sobrando): classificação e nota lançada.
   *  nota = a do último que lançou nota entre os alocados; exata = foi o próprio último. */
  ultimo: { posicao: number | null; estimada: boolean; nota: number | null; exata: boolean } | null
  alocados: LinhaRanking[]
  /** queriam este batalhão mas ficaram com outra opção (ou sem vaga), em ordem de nota */
  fila: LinhaRanking[]
}

export type DadosRankingOficial = {
  /** false = tabela NotaFinalOficial ainda não existe no banco */
  pronto: boolean
  linhas: LinhaRanking[]
  porUser: Map<string, LinhaRanking>
  opms: { id: string; sigla: string }[]
  quadro: BatalhaoQuadro[]
  tamanhoTurma: number
  /** quantos lançaram nota */
  lancaram: number
  /** quantos estão na classificação oficial (0 = ainda não carregada) */
  classificados: number
  /** quantos lançaram nota E opções (entram na simulação) */
  simulados: number
}

export const slugDaSigla = (sigla: string) =>
  baseDaSigla(sigla)?.slug ?? sigla.toLowerCase().replace(/[^a-z0-9]+/g, "")

export const fmtNota = (v: number | null) => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 4 })

type OpmBruta = { id: string; sigla: string; nome: string; vagasPrevistas: number | null }

async function carregarOpms(): Promise<OpmBruta[]> {
  try {
    return await prisma.oPM.findMany({
      where: { especial: false },
      select: { id: true, sigla: true, nome: true, vagasPrevistas: true },
      orderBy: [{ ordem: "asc" }, { sigla: "asc" }],
    })
  } catch {
    // coluna vagasPrevistas ainda não criada (prisma/sql/opm-vagas-previstas.sql roda no build)
    const r = await prisma.oPM.findMany({ where: { especial: false }, select: { id: true, sigla: true, nome: true }, orderBy: [{ ordem: "asc" }, { sigla: "asc" }] })
    return r.map(o => ({ ...o, vagasPrevistas: null }))
  }
}

/** userId → sigla da OME em que serviu antes do CFO (item 4.2 do edital). Vazio se a coluna ainda não existe. */
async function omesAnteriores(): Promise<Map<string, string>> {
  try {
    const rs = await prisma.preferenciaOPM.findMany({ where: { omeAnteriorId: { not: null } }, select: { userId: true, omeAnteriorId: true } })
    if (rs.length === 0) return new Map()
    const opms = await prisma.oPM.findMany({ where: { id: { in: rs.map(r => r.omeAnteriorId!) } }, select: { id: true, sigla: true } })
    const sig = new Map(opms.map(o => [o.id, o.sigla]))
    return new Map(rs.filter(r => sig.has(r.omeAnteriorId!)).map(r => [r.userId, sig.get(r.omeAnteriorId!)!]))
  } catch {
    return new Map()
  }
}

function ultimoDe(alocados: LinhaRanking[]): BatalhaoQuadro["ultimo"] {
  if (alocados.length === 0) return null
  const u = alocados[alocados.length - 1]
  const comNota = [...alocados].reverse().find(l => l.valor != null)
  return { posicao: u.posicao, estimada: u.estimada, nota: comNota?.valor ?? null, exata: comNota === u }
}

type Membro = { userId: string; nomeGuerra: string; matricula: number; pelotao: number | null; valor: number | null; posicao: number | null; pm: boolean }

/** Classificados na ordem oficial; quem está fora dela e lançou nota entra antes do primeiro
 *  classificado com nota lançada menor (posição estimada = a dele). */
function encaixarPelaNota(membros: Membro[]): (Membro & { estimada: boolean })[] {
  const classificados = membros.filter(m => m.posicao != null).sort((a, b) => a.posicao! - b.posicao!)
  const fora = membros.filter(m => m.posicao == null)
  const comNota = fora.filter(m => m.valor != null).sort((a, b) => b.valor! - a.valor! || a.matricula - b.matricula)
  const semNada = fora.filter(m => m.valor == null).sort((a, b) => a.matricula - b.matricula)
  const ultimo = classificados.length ? classificados[classificados.length - 1].posicao! : 0

  const res: (Membro & { estimada: boolean })[] = []
  let j = 0
  for (const c of classificados) {
    while (j < comNota.length && c.valor != null && comNota[j].valor! > c.valor) res.push({ ...comNota[j++], posicao: c.posicao, estimada: true })
    res.push({ ...c, estimada: false })
  }
  while (j < comNota.length) res.push({ ...comNota[j++], posicao: ultimo + 1, estimada: true })
  for (const m of semNada) res.push({ ...m, estimada: false })
  return res
}

export async function carregarRankingOficial(): Promise<DadosRankingOficial> {
  const tamanhoTurma = efetivoRanking()

  const notaDe = new Map<string, number>()
  let pronto = true
  try {
    const regs = await prisma.notaFinalOficial.findMany({ where: { user: { turma: 3 } }, select: { userId: true, valor: true } })
    for (const r of regs) notaDe.set(r.userId, r.valor)
  } catch {
    pronto = false
  }

  const classDe = new Map<string, { posicao: number; pm: boolean }>()
  try {
    const cls = await prisma.classificacaoOficial.findMany({ where: { userId: { not: null } }, select: { userId: true, posicao: true, pm: true } })
    for (const c of cls) classDe.set(c.userId!, { posicao: c.posicao, pm: c.pm })
  } catch {
    // tabela ainda não criada (prisma/sql/classificacao-oficial.sql roda no build)
  }

  const ids = [...new Set([...notaDe.keys(), ...classDe.keys()])]
  const users = await prisma.user.findMany({ where: { id: { in: ids }, turma: 3 }, select: { id: true, nomeGuerra: true, matricula: true, pelotao: true } })
  const notas = users.map(u => ({
    userId: u.id, nomeGuerra: u.nomeGuerra, matricula: u.matricula, pelotao: u.pelotao,
    valor: notaDe.get(u.id) ?? null, posicao: classDe.get(u.id)?.posicao ?? null, pm: classDe.get(u.id)?.pm ?? false,
  }))

  const [opmsBrutas, prefs] = await Promise.all([
    carregarOpms(),
    prisma.preferenciaOPM.findMany({
      where: { user: { turma: 3 } },
      select: {
        userId: true,
        opcao1: { select: { sigla: true, especial: true } },
        opcao2: { select: { sigla: true, especial: true } },
        opcao3: { select: { sigla: true, especial: true } },
      },
    }),
  ])
  const vedadaDe = await omesAnteriores()
  const opcoesDe = new Map(prefs.map(p => [p.userId,
    [p.opcao1, p.opcao2, p.opcao3]
      .filter((o): o is { sigla: string; especial: boolean } => !!o && !o.especial && o.sigla !== vedadaDe.get(p.userId))
      .map(o => o.sigla)]))

  // vagas por batalhão
  const vagas: Record<string, number> = {}
  const meta = new Map<string, { fonte: "oficial" | "estimada"; vagasT2: number | null; vagasEstimadas: number | null }>()
  for (const o of opmsBrutas) {
    const h = historicoDe(o.sigla, tamanhoTurma)
    const oficial = o.vagasPrevistas != null
    vagas[o.sigla] = oficial ? o.vagasPrevistas! : (h.vagasEstimadas ?? 0)
    meta.set(o.sigla, { fonte: oficial ? "oficial" : "estimada", vagasT2: h.vagasT2, vagasEstimadas: h.vagasEstimadas })
  }

  // ranking + simulação
  const ordenadas = encaixarPelaNota(notas)
  const participantes = ordenadas
    .filter(n => (opcoesDe.get(n.userId)?.length ?? 0) > 0)
    .map(n => ({ userId: n.userId, opcoes: opcoesDe.get(n.userId)! }))
  const alocacao = simularAlocacao(participantes, vagas)

  const linhas: LinhaRanking[] = ordenadas.map((n, idx) => {
    const a = alocacao.get(n.userId)
    return {
      ...n,
      idx,
      opcoes: opcoesDe.get(n.userId) ?? [],
      sim: a?.sigla ? { sigla: a.sigla, opcao: a.opcao! } : null,
    }
  })
  const porUser = new Map(linhas.map(l => [l.userId, l]))

  const quadro: BatalhaoQuadro[] = opmsBrutas.map(o => {
    const m = meta.get(o.sigla)!
    const alocados = linhas.filter(l => l.sim?.sigla === o.sigla)
    const fila = linhas.filter(l => l.opcoes.includes(o.sigla) && l.sim?.sigla !== o.sigla)
    const v = vagas[o.sigla] ?? 0
    return {
      id: o.id, sigla: o.sigla, slug: slugDaSigla(o.sigla), nome: o.nome,
      vagas: v, fonte: m.fonte, vagasT2: m.vagasT2, vagasEstimadas: m.vagasEstimadas,
      primeira: linhas.filter(l => l.opcoes[0] === o.sigla).length,
      qualquerOpcao: linhas.filter(l => l.opcoes.includes(o.sigla)).length,
      ocupadas: alocados.length,
      restantes: Math.max(0, v - alocados.length),
      corte: alocados.length >= v && alocados.length > 0 ? alocados[alocados.length - 1].posicao : null,
      ultimo: ultimoDe(alocados),
      alocados, fila,
    }
  })

  return {
    pronto, linhas, porUser,
    opms: opmsBrutas.map(o => ({ id: o.id, sigla: o.sigla })),
    quadro, tamanhoTurma,
    lancaram: linhas.filter(l => l.valor != null).length,
    classificados: classDe.size,
    simulados: participantes.length,
  }
}
