import Link from "next/link"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { FormNotaFinal, ApagarNotaAdmin } from "./form-nota-final"
import { FormOpcoes } from "./form-opcoes"
import { efetivoRanking } from "@/lib/escalas-cia"
import { historicoDe, simularAlocacao, corteNaTurma, TOTAL_T1, TOTAL_T2 } from "@/lib/simulacao-batalhao"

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

  // ── Simulação de batalhão ────────────────────────────────────
  const tamanhoTurma = efetivoRanking()
  const [opms, prefs] = await Promise.all([
    prisma.oPM.findMany({ where: { especial: false }, select: { id: true, sigla: true, ordem: true }, orderBy: [{ ordem: "asc" }, { sigla: "asc" }] }),
    prisma.preferenciaOPM.findMany({
      where: { user: { turma: 3 } },
      select: { userId: true, opcao1: { select: { sigla: true, especial: true } }, opcao2: { select: { sigla: true, especial: true } }, opcao3: { select: { sigla: true, especial: true } } },
    }),
  ])
  const siglaPorId = new Map(opms.map(o => [o.id, o.sigla]))
  const opcoesDe = new Map(prefs.map(p => [p.userId,
    [p.opcao1, p.opcao2, p.opcao3].filter((o): o is { sigla: string; especial: boolean } => !!o && !o.especial).map(o => o.sigla)]))
  const minhaPref = await prisma.preferenciaOPM.findUnique({ where: { userId }, select: { opcao1Id: true, opcao2Id: true, opcao3Id: true } })
  const minhasOpcoes = opcoesDe.get(userId) ?? []

  const vagas: Record<string, number> = {}
  for (const o of opms) vagas[o.sigla] = historicoDe(o.sigla, tamanhoTurma).vagasEstimadas ?? 0
  const ordemSim = linhas.filter(l => (opcoesDe.get(l.userId)?.length ?? 0) > 0).map(l => ({ userId: l.userId, opcoes: opcoesDe.get(l.userId)! }))
  const alocacao = simularAlocacao(ordemSim, vagas)
  const meuResultado = alocacao.get(userId)
  // à minha frente (nota maior) que puseram cada sigla como 1ª opção
  const aFrente = minha ? linhas.filter(l => l.valor > minha.valor) : []
  const frentePrimeira = (sigla: string) => aFrente.filter(l => opcoesDe.get(l.userId)?.[0] === sigla).length
  const ocupadasAFrente = (sigla: string) => aFrente.filter(l => alocacao.get(l.userId)?.sigla === sigla).length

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
          para todo o CFO no portal, com nome de guerra, matrícula, pelotão e as 3 opções de batalhão de cada um.
        </p>

        {!tabelaPronta ? (
          <p style={{ marginTop: 20, padding: 14, borderRadius: 12, background: "rgba(181,147,63,0.12)", fontSize: 14 }}>
            O ranking oficial está sendo ativado. Tente novamente em instantes.
          </p>
        ) : (
          <>
            <FormNotaFinal valorAtual={minha?.valor ?? null} posicao={minha?.posicao ?? null} total={linhas.length} />

            <section style={{ marginTop: 20, padding: 16, borderRadius: 16, background: "#fff", border: "1px solid rgba(181,147,63,0.45)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
              <h2 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Minhas 3 opções de batalhão
              </h2>
              <FormOpcoes opms={opms.map(o => ({ id: o.id, sigla: o.sigla }))} atuais={[minhaPref?.opcao1Id ?? null, minhaPref?.opcao2Id ?? null, minhaPref?.opcao3Id ?? null].map(id => (id && siglaPorId.has(id) ? id : null))} />

              {!minha ? (
                <p style={{ margin: "12px 0 0", fontSize: 13.5, color: "var(--ink-60)" }}>Lance sua nota final acima para ver a simulação.</p>
              ) : minhasOpcoes.length === 0 ? (
                <p style={{ margin: "12px 0 0", fontSize: 13.5, color: "var(--ink-60)" }}>Escolha suas opções para ver a simulação.</p>
              ) : (
                <div style={{ marginTop: 14 }}>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--olive)" }}>
                    {meuResultado?.sigla
                      ? `Simulação: ${meuResultado.sigla} (${meuResultado.opcao}ª opção)`
                      : "Simulação: sem vaga nas suas 3 opções"}
                  </p>
                  <div style={{ overflowX: "auto", marginTop: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, lineHeight: 1.35 }}>
                      <thead>
                        <tr style={{ color: "var(--ink-60)", fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "left" }}>
                          <th style={{ padding: "4px 6px 6px 0" }}>Opção</th>
                          <th style={{ padding: "4px 6px 6px" }}>Vagas est.</th>
                          <th style={{ padding: "4px 6px 6px" }}>À frente (1ª opção)</th>
                          <th style={{ padding: "4px 6px 6px" }}>Ocupadas antes de você</th>
                          <th style={{ padding: "4px 0 6px 6px" }}>Corte T1 / T2</th>
                        </tr>
                      </thead>
                      <tbody>
                        {minhasOpcoes.map((sigla, i) => {
                          const h = historicoDe(sigla, tamanhoTurma)
                          const corte = [h.corteT1 != null ? `${corteNaTurma(h.corteT1, TOTAL_T1, tamanhoTurma)}º` : "—", h.corteT2 != null ? `${corteNaTurma(h.corteT2, TOTAL_T2, tamanhoTurma)}º` : "—"].join(" / ")
                          return (
                            <tr key={sigla} style={{ borderTop: "1px solid rgba(58,74,58,0.1)", fontVariantNumeric: "tabular-nums" }}>
                              <td style={{ padding: "6px 6px 6px 0", fontWeight: 700 }}>{i + 1}ª · {sigla}</td>
                              <td style={{ padding: 6 }}>{h.vagasEstimadas ?? "—"}{h.vagasT2 != null && <span style={{ color: "var(--ink-60)" }}> (T2: {h.vagasT2})</span>}</td>
                              <td style={{ padding: 6 }}>{frentePrimeira(sigla)}</td>
                              <td style={{ padding: 6 }}>{ocupadasAFrente(sigla)}</td>
                              <td style={{ padding: "6px 0 6px 6px" }}>{corte}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--ink-60)", lineHeight: 1.45 }}>
                    Vagas estimadas = quadro da escolha da T2 ({TOTAL_T2} vagas, 28/06/2026) proporcional à nossa turma ({tamanhoTurma}).
                    A simulação percorre o ranking oficial e cada um fica com a 1ª opção que ainda tiver vaga; só entra quem lançou nota e opções,
                    então o resultado melhora conforme mais gente participa. Corte T1/T2 = pior posição de quem foi para o batalhão nas turmas
                    anteriores (amostra das designações publicadas), convertida para o tamanho da nossa turma. É estimativa, não resultado oficial.
                  </p>
                </div>
              )}
            </section>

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
                        {(() => {
                          const ops = opcoesDe.get(l.userId) ?? []
                          if (ops.length === 0) return <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)", fontStyle: "italic" }}>sem opções de batalhão</span>
                          const sim = alocacao.get(l.userId)?.sigla ?? null
                          return (
                            <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)", marginTop: 1 }}>
                              {ops.map((sg, i) => (
                                <span key={sg}>
                                  {i > 0 && " · "}{i + 1}ª{" "}
                                  <span style={sg === sim ? { fontWeight: 700, color: "var(--olive)" } : undefined}>{sg}{sg === sim ? " ✓" : ""}</span>
                                </span>
                              ))}
                              {ops.length > 0 && !sim && <span> · sem vaga na simulação</span>}
                            </span>
                          )
                        })()}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "var(--olive)", fontVariantNumeric: "tabular-nums" }}>{fmt(l.valor)}</span>
                      {isAdmin && !eu && <ApagarNotaAdmin userId={l.userId} nome={l.nomeGuerra} />}
                    </li>
                  )
                })}
              </ol>
            )}
            <p style={{ marginTop: 12, fontSize: 12, color: "var(--ink-60)" }}>
              As notas e as opções são lançadas pelos próprios alunos; o ✓ marca o batalhão que a simulação deu a cada um.
              Em caso de divergência, vale a publicação oficial.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
