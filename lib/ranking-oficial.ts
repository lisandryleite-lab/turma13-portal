// Ranking oficial + controle de vagas por batalhão (dados compartilhados por
// /ranking-oficial e /ranking-oficial/[slug]).
//
// Fonte das vagas de cada OME, nesta ordem:
//   1. `OPM.vagasPrevistas` — número digitado pelo admin (quadro oficial da turma,
//      quando sair);
//   2. estimativa: quadro da escolha da T2 proporcional ao tamanho da turma
//      (lib/simulacao-batalhao), somando FORMANDOS_A_MAIS ao efetivo.
// Quem já foi militar informa onde serviu (PreferenciaOPM.serviuEm): é vedado
// servir lá como aspirante, então a simulação tira esse batalhão das opções dele.
// A simulação percorre o ranking (nota maior primeiro) e cada aluno fica com a
// primeira das suas 3 opções que ainda tiver vaga. Só entra quem lançou nota E
// opções, então o quadro é parcial enquanto faltar gente.
import { prisma } from "@/lib/prisma"
import { efetivoRanking } from "@/lib/escalas-cia"
import { historicoDe, simularAlocacao } from "@/lib/simulacao-batalhao"
import { baseDaSigla } from "@/lib/batalhoes-base"

export type LinhaRanking = {
  userId: string
  valor: number
  nomeGuerra: string
  matricula: number
  pelotao: number | null
  /** posição com empate (1, 2, 2, 4…) */
  posicao: number
  /** índice sequencial no ranking (0-based) */
  idx: number
  /** siglas das opções, em ordem (sem as "especiais") */
  opcoes: string[]
  /** resultado da simulação: batalhão e qual opção o levou lá; null = sem vaga nas 3 */
  sim: { sigla: string; opcao: number } | null
  /** já foi militar: sigla da OPM onde serviu (vedada), "OUTRA" ou null */
  serviuEm: string | null
  /** a nota não alcançou: "parcial" = ficou com a 2ª/3ª opção; "nenhuma" = sem vaga nas opções */
  barradoPelaNota: "parcial" | "nenhuma" | null
}

/** `serviuEm` para OPM fora da lista do ranking */
export const OUTRA_OPM = "OUTRA"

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
  /** nota do último que entrou (null = ainda há vaga, ou ninguém entrou) */
  corte: number | null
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
  /** efetivo usado na estimativa de vagas (tamanhoTurma + FORMANDOS_A_MAIS) */
  turmaVagas: number
  /** quantos lançaram nota */
  lancaram: number
  /** quantos lançaram nota E opções (entram na simulação) */
  simulados: number
}

export const slugDaSigla = (sigla: string) =>
  baseDaSigla(sigla)?.slug ?? sigla.toLowerCase().replace(/[^a-z0-9]+/g, "")

export const fmtNota = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 4 })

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

// A turma que forma é maior que o efetivo do mapa de equipes: 6 formandos a
// mais. Só entra na estimativa de vagas, não no total do ranking.
export const FORMANDOS_A_MAIS = 6

type PrefBruta = {
  userId: string
  jaMilitar: boolean
  serviuEm: string | null
  opcao1: { sigla: string; especial: boolean }
  opcao2: { sigla: string; especial: boolean } | null
  opcao3: { sigla: string; especial: boolean } | null
}

async function carregarPrefs(): Promise<PrefBruta[]> {
  const opcoes = {
    userId: true,
    opcao1: { select: { sigla: true, especial: true } },
    opcao2: { select: { sigla: true, especial: true } },
    opcao3: { select: { sigla: true, especial: true } },
  } as const
  try {
    return await prisma.preferenciaOPM.findMany({ where: { user: { turma: 3 } }, select: { ...opcoes, jaMilitar: true, serviuEm: true } })
  } catch {
    // colunas jaMilitar/serviuEm ainda não criadas (prisma/sql/preferencia-ja-militar.sql roda no build)
    const r = await prisma.preferenciaOPM.findMany({ where: { user: { turma: 3 } }, select: opcoes })
    return r.map(p => ({ ...p, jaMilitar: false, serviuEm: null }))
  }
}

export async function carregarRankingOficial(): Promise<DadosRankingOficial> {
  const tamanhoTurma = efetivoRanking()
  const turmaVagas = tamanhoTurma + FORMANDOS_A_MAIS

  let notas: { userId: string; valor: number; nomeGuerra: string; matricula: number; pelotao: number | null }[] = []
  let pronto = true
  try {
    const regs = await prisma.notaFinalOficial.findMany({
      where: { user: { turma: 3 } },
      select: { userId: true, valor: true, user: { select: { nomeGuerra: true, matricula: true, pelotao: true } } },
    })
    notas = regs.map(r => ({ userId: r.userId, valor: r.valor, ...r.user }))
  } catch {
    pronto = false
  }

  const [opmsBrutas, prefs] = await Promise.all([carregarOpms(), carregarPrefs()])
  const vedadoDe = new Map(prefs.map(p => [p.userId, p.jaMilitar ? p.serviuEm : null]))
  // Tira das opções o batalhão onde a pessoa já serviu (vedado como aspirante).
  const opcoesDe = new Map(prefs.map(p => [p.userId,
    [p.opcao1, p.opcao2, p.opcao3]
      .filter((o): o is { sigla: string; especial: boolean } => !!o && !o.especial)
      .map(o => o.sigla)
      .filter(sg => sg !== vedadoDe.get(p.userId))]))

  // vagas por batalhão
  const vagas: Record<string, number> = {}
  const meta = new Map<string, { fonte: "oficial" | "estimada"; vagasT2: number | null; vagasEstimadas: number | null }>()
  for (const o of opmsBrutas) {
    const h = historicoDe(o.sigla, turmaVagas)
    const oficial = o.vagasPrevistas != null
    vagas[o.sigla] = oficial ? o.vagasPrevistas! : (h.vagasEstimadas ?? 0)
    meta.set(o.sigla, { fonte: oficial ? "oficial" : "estimada", vagasT2: h.vagasT2, vagasEstimadas: h.vagasEstimadas })
  }

  // ranking + simulação
  const ordenadas = notas.sort((a, b) => b.valor - a.valor || a.matricula - b.matricula)
  const participantes = ordenadas
    .filter(n => (opcoesDe.get(n.userId)?.length ?? 0) > 0)
    .map(n => ({ userId: n.userId, opcoes: opcoesDe.get(n.userId)! }))
  const alocacao = simularAlocacao(participantes, vagas)

  const linhas: LinhaRanking[] = ordenadas.map((n, idx, arr) => {
    const a = alocacao.get(n.userId)
    return {
      ...n,
      posicao: arr.findIndex(x => x.valor === n.valor) + 1,
      idx,
      opcoes: opcoesDe.get(n.userId) ?? [],
      sim: a?.sigla ? { sigla: a.sigla, opcao: a.opcao! } : null,
      serviuEm: vedadoDe.get(n.userId) ?? null,
      barradoPelaNota: !a ? null : !a.sigla ? "nenhuma" : a.opcao! > 1 ? "parcial" : null,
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
      corte: alocados.length >= v && alocados.length > 0 ? alocados[alocados.length - 1].valor : null,
      alocados, fila,
    }
  })

  return {
    pronto, linhas, porUser,
    opms: opmsBrutas.map(o => ({ id: o.id, sigla: o.sigla })),
    quadro, tamanhoTurma, turmaVagas,
    lancaram: linhas.length,
    simulados: participantes.length,
  }
}
