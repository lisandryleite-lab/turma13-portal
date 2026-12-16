import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { calcularMGCSimples, type Verificacao } from "@/lib/ranking"
import { disciplinasComFase } from "@/lib/disciplinas-cache"
import { RankingClient } from "./ranking-client"
import { efetivoRanking } from "@/lib/escalas-cia"

export default async function RankingPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")
  const userId = session.user.id!

  const [minhasNotas, disciplinas, todasNotas, eu] = await Promise.all([
    prisma.notaCFO.findMany({ where: { userId }, orderBy: [{ disciplina: "asc" }, { avaliacao: "asc" }] }),
    disciplinasComFase(),
    // Filtra no SQL: antes puxava a tabela INTEIRA (todas as turmas, todos os
    // campos) e descartava em JS — atravessando a rede à toa a cada abertura.
    prisma.notaCFO.findMany({
      where: { user: { turma: 3 }, NOT: { userId } },
      select: {
        userId: true, disciplina: true, avaliacao: true,
        valor: true, ehAF: true, apto: true,
        user: { select: { nfdc: true } },
      },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { nfdc: true } }),
  ])

  // Total da turma = mapa de equipes mais recente sem o 7º PEL (lib/escalas-cia).
  const turmaSize = efetivoRanking()

  // MGC dos OUTROS alunos T3 que já lançaram notas (para posicionar o ranking)
  const porUser = new Map<string, { nfdc: number; vs: Verificacao[] }>()
  for (const n of todasNotas) {
    const e = porUser.get(n.userId) || { nfdc: n.user.nfdc, vs: [] }
    e.vs.push({ disciplina: n.disciplina, avaliacao: n.avaliacao, nota: n.valor, peso: 1, ehAF: n.ehAF, apto: n.apto })
    porUser.set(n.userId, e)
  }
  // Nota final oficial (lançada no /ranking-oficial) vale no lugar da MGC
  // calculada pelas disciplinas — e conta quem só lançou lá.
  let finaisOficiais: { userId: string; valor: number }[] = []
  try {
    finaisOficiais = await prisma.notaFinalOficial.findMany({
      where: { user: { turma: 3 }, NOT: { userId } },
      select: { userId: true, valor: true },
    })
  } catch { /* tabela ainda não criada no banco */ }
  const oficialDe = new Map(finaisOficiais.map(f => [f.userId, f.valor]))

  const mgcsOutros: number[] = [...oficialDe.values()]
  let pelasDisciplinas = 0
  for (const [uid, e] of porUser) {
    if (oficialDe.has(uid)) continue
    const m = calcularMGCSimples(e.vs, e.nfdc)
    if (m != null) { mgcsOutros.push(m); pelasDisciplinas++ }
  }

  return (
    <RankingClient
      notasIniciais={minhasNotas.map(n => ({ id: n.id, disciplina: n.disciplina, avaliacao: n.avaliacao, valor: n.valor, ehAF: n.ehAF, apto: n.apto }))}
      nfdc={eu?.nfdc ?? 10}
      disciplinas={disciplinas}
      totalDisciplinas={disciplinas.length}
      turmaSize={turmaSize}
      mgcsOutros={mgcsOutros}
      outrosOficiais={oficialDe.size}
      outrosDisciplinas={pelasDisciplinas}
      nomeGuerra={session.user.nomeGuerra}
    />
  )
}
