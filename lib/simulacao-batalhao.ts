// Simulação da escolha de batalhão a partir do ranking oficial (/ranking-oficial).
// Vagas: quadro oficial da escolha da T2 (28/06/2026, 182 vagas) proporcional ao
// tamanho da nossa turma. Alocação: percorre o ranking em ordem e cada um fica com
// a primeira das suas 3 opções que ainda tiver vaga.
import remuneracao from "./remuneracao-oficiais.json"

type Pos = { n: number; melhor: number; mediana: number; pior: number } | null
type DadosBat = { vagasT2: number; posT1: Pos; posT2: Pos }

const POR_BATALHAO = remuneracao.porBatalhao as unknown as Record<string, DadosBat>
export const TOTAL_T2 = remuneracao.escolhaT2.total // 182
export const TOTAL_T1 = 148

export type Historico = {
  vagasT2: number | null
  /** vagas estimadas para a nossa turma */
  vagasEstimadas: number | null
  /** pior posição (dentro da turma) de quem foi para o batalhão na T1 / T2, se houver amostra */
  corteT1: number | null
  corteT2: number | null
}

export function historicoDe(sigla: string, tamanhoTurma: number): Historico {
  const d = POR_BATALHAO[sigla]
  if (!d) return { vagasT2: null, vagasEstimadas: null, corteT1: null, corteT2: null }
  return {
    vagasT2: d.vagasT2,
    vagasEstimadas: Math.max(1, Math.round((d.vagasT2 * tamanhoTurma) / TOTAL_T2)),
    corteT1: d.posT1?.pior ?? null,
    corteT2: d.posT2?.pior ?? null,
  }
}

/** Corte histórico convertido para a escala da nossa turma (ex.: 107º de 182 → 59º de 100). */
export const corteNaTurma = (pos: number, total: number, tamanhoTurma: number) =>
  Math.max(1, Math.round((pos / total) * tamanhoTurma))

export type Participante = { userId: string; opcoes: string[] /* siglas, em ordem */ }
export type Alocacao = { sigla: string | null; opcao: number | null }

/** `ordem` já vem na ordem do ranking (melhor nota primeiro). */
export function simularAlocacao(ordem: Participante[], vagas: Record<string, number>): Map<string, Alocacao> {
  const restantes = { ...vagas }
  const res = new Map<string, Alocacao>()
  for (const p of ordem) {
    const i = p.opcoes.findIndex(s => (restantes[s] ?? 0) > 0)
    if (i >= 0) {
      restantes[p.opcoes[i]]--
      res.set(p.userId, { sigla: p.opcoes[i], opcao: i + 1 })
    } else {
      res.set(p.userId, { sigla: null, opcao: null })
    }
  }
  return res
}
