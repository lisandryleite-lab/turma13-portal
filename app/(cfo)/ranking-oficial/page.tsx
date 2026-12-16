import Link from "next/link"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { FormNotaFinal, ApagarNotaAdmin } from "./form-nota-final"

export const dynamic = "force-dynamic"

// Ranking oficial do CFO 2026: cada aluno lança a nota final oficial divulgada e
// todos veem a classificação com nome de guerra, matrícula e pelotão.
// Abrange todo o CFO no portal (turma: 3). Empates dividem a mesma posição.
export default async function RankingOficialPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")
  const userId = session.user.id!
  const isAdmin = !!session.user.isAdmin

  let lancamentos: { userId: string; valor: number; nomeGuerra: string; matricula: number; pelotao: number | null }[] = []
  let tabelaPronta = true
  try {
    const regs = await prisma.notaFinalOficial.findMany({
      where: { user: { turma: 3 } },
      select: { userId: true, valor: true, user: { select: { nomeGuerra: true, matricula: true, pelotao: true } } },
      orderBy: [{ valor: "desc" }],
    })
    lancamentos = regs.map(r => ({ userId: r.userId, valor: r.valor, ...r.user }))
  } catch {
    // tabela ainda não criada no banco (falta `npm run db:push`)
    tabelaPronta = false
  }

  // posição com empate: mesma nota → mesma posição (1, 2, 2, 4…)
  const linhas = lancamentos
    .sort((a, b) => b.valor - a.valor || a.matricula - b.matricula)
    .map((l, i, arr) => ({ ...l, posicao: arr.findIndex(x => x.valor === l.valor) + 1, _i: i }))
  const minha = linhas.find(l => l.userId === userId)

  const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 4 })

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 20px 40px" }}>
      <div style={{ width: "100%", maxWidth: 560 }}>
        <Link href="/inicio" style={{ fontSize: 13, fontWeight: 600, color: "var(--olive)", textDecoration: "none" }}>← Início</Link>
        <h1 style={{ fontFamily: "var(--serif-cfo)", color: "var(--olive)", fontSize: 28, fontWeight: 600, margin: "12px 0 4px" }}>
          Ranking oficial
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-60)", lineHeight: 1.45 }}>
          Lance a sua <strong>nota final oficial</strong>, exatamente como foi divulgada. A classificação fica visível
          para todo o CFO no portal, com nome de guerra, matrícula e pelotão.
        </p>

        {!tabelaPronta ? (
          <p style={{ marginTop: 20, padding: 14, borderRadius: 12, background: "rgba(181,147,63,0.12)", fontSize: 14 }}>
            O ranking oficial está sendo ativado. Tente novamente em instantes.
          </p>
        ) : (
          <>
            <FormNotaFinal valorAtual={minha?.valor ?? null} posicao={minha?.posicao ?? null} total={linhas.length} />

            <h2 style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "28px 0 8px" }}>
              Classificação · {linhas.length} {linhas.length === 1 ? "lançamento" : "lançamentos"}
            </h2>
            {linhas.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--ink-60)" }}>Ninguém lançou a nota ainda. Seja o primeiro.</p>
            ) : (
              <ol style={{ listStyle: "none", margin: 0, padding: 0, background: "#fff", borderRadius: 16, border: "1px solid rgba(181,147,63,0.45)", overflow: "hidden" }}>
                {linhas.map(l => {
                  const eu = l.userId === userId
                  const podio = l.posicao <= 3
                  return (
                    <li key={l.userId} style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                      borderTop: l._i === 0 ? "none" : "1px solid rgba(58,74,58,0.1)",
                      background: eu ? "rgba(181,147,63,0.14)" : undefined,
                    }}>
                      <span style={{
                        width: 34, height: 34, borderRadius: 999, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 700, fontSize: 14, fontVariantNumeric: "tabular-nums",
                        background: podio ? "var(--gold)" : "rgba(58,74,58,0.08)", color: podio ? "#fff" : "var(--ink)",
                      }}>{l.posicao}º</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontWeight: 700, fontSize: 14.5, color: "var(--ink)" }}>
                          {l.matricula} {l.nomeGuerra}{eu && <span style={{ color: "var(--gold)", fontWeight: 600 }}> · você</span>}
                        </span>
                        <span style={{ display: "block", fontSize: 12, color: "var(--ink-60)" }}>
                          {l.pelotao ? `${l.pelotao}º Pelotão` : "Pelotão não informado"}
                        </span>
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "var(--olive)", fontVariantNumeric: "tabular-nums" }}>{fmt(l.valor)}</span>
                      {isAdmin && !eu && <ApagarNotaAdmin userId={l.userId} nome={l.nomeGuerra} />}
                    </li>
                  )
                })}
              </ol>
            )}
            <p style={{ marginTop: 12, fontSize: 12, color: "var(--ink-60)" }}>
              As notas são lançadas pelos próprios alunos. Em caso de divergência, vale a publicação oficial.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
