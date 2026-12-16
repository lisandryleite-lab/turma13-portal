import Link from "next/link"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { FormNotaFinal, ApagarNotaAdmin } from "./form-nota-final"
import { FormOpcoes } from "./form-opcoes"
import { QuadroVagas } from "./quadro-vagas"
import { carregarRankingOficial, fmtNota, OUTRA_OPM } from "@/lib/ranking-oficial"

// Destaque de quem a nota não leva às opções: amarelo = perdeu a 1ª; vermelho = nenhuma.
const AVISO = {
  parcial: { background: "rgba(234,179,8,0.18)", color: "#8a6100" },
  nenhuma: { background: "rgba(200,40,40,0.10)", color: "var(--red)" },
} as const
import { historicoDe, corteNaTurma, TOTAL_T1, TOTAL_T2 } from "@/lib/simulacao-batalhao"

export const dynamic = "force-dynamic"

// Ranking oficial do CFO 2026: cada aluno lança a nota final oficial divulgada e
// todos veem a classificação com nome de guerra, matrícula, pelotão e opções de
// batalhão. Abrange todo o CFO no portal (turma: 3). Empates dividem a posição.
// Dados e simulação em lib/ranking-oficial.ts.
export default async function RankingOficialPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")
  const userId = session.user.id!
  const isAdmin = !!session.user.isAdmin

  const [dados, minhaPref] = await Promise.all([
    carregarRankingOficial(),
    prisma.preferenciaOPM.findUnique({ where: { userId }, select: { opcao1Id: true, opcao2Id: true, opcao3Id: true } }),
  ])
  const { linhas, quadro, tamanhoTurma } = dados
  const minha = dados.porUser.get(userId) ?? null
  // quem ainda não lançou nota não está em `linhas`: lê direto (coluna pode não existir ainda)
  const meuServiu = minha ? null : await prisma.preferenciaOPM
    .findUnique({ where: { userId }, select: { jaMilitar: true, serviuEm: true } })
    .then(p => (p?.jaMilitar ? p.serviuEm : null), () => null)
  const minhasOpcoes = minha?.opcoes ?? []
  const idsValidos = new Set(dados.opms.map(o => o.id))
  const porSigla = new Map(quadro.map(b => [b.sigla, b]))

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 20px 40px" }}>
      <div style={{ width: "100%", maxWidth: 560 }}>
        <Link href="/inicio" style={{ fontSize: 13, fontWeight: 600, color: "var(--olive)", textDecoration: "none" }}>← Início</Link>
        <h1 style={{ fontFamily: "var(--serif-cfo)", color: "var(--olive)", fontSize: 28, fontWeight: 600, margin: "12px 0 4px" }}>
          Ranking oficial
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-60)", lineHeight: 1.45 }}>
          Lance a sua <strong>nota final oficial</strong>, exatamente como foi divulgada, e as suas 3 opções de batalhão.
          A classificação e o quadro de vagas ficam visíveis para todo o CFO no portal.
        </p>

        {!dados.pronto ? (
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
              <FormOpcoes opms={dados.opms} jaMilitarAtual={!!minha?.serviuEm || !!meuServiu} serviuEmAtual={minha?.serviuEm ?? meuServiu} atuais={[minhaPref?.opcao1Id ?? null, minhaPref?.opcao2Id ?? null, minhaPref?.opcao3Id ?? null].map(id => (id && idsValidos.has(id) ? id : null))} />

              {!minha ? (
                <p style={{ margin: "12px 0 0", fontSize: 13.5, color: "var(--ink-60)" }}>Lance sua nota final acima para ver a simulação.</p>
              ) : minhasOpcoes.length === 0 ? (
                <p style={{ margin: "12px 0 0", fontSize: 13.5, color: "var(--ink-60)" }}>Escolha suas opções para ver a simulação.</p>
              ) : (
                <div style={{ marginTop: 14 }}>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--olive)" }}>
                    {minha.sim
                      ? <>Simulação: <Link href={`/ranking-oficial/${porSigla.get(minha.sim.sigla)?.slug ?? ""}`} style={{ color: "var(--olive)" }}>{minha.sim.sigla}</Link> ({minha.sim.opcao}ª opção)</>
                      : "Simulação: sem vaga nas suas opções"}
                  </p>
                  {minha.barradoPelaNota && (
                    <p style={{ margin: "6px 0 0", padding: "6px 10px", borderRadius: 8, fontSize: 12.5, fontWeight: 600, ...AVISO[minha.barradoPelaNota] }}>
                      {minha.barradoPelaNota === "parcial"
                        ? `Pela nota, você não alcança a 1ª opção (${minhasOpcoes[0]}).`
                        : "Pela nota, você não alcança nenhuma das suas opções."}
                    </p>
                  )}
                  <div style={{ overflowX: "auto", marginTop: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, lineHeight: 1.35 }}>
                      <thead>
                        <tr style={{ color: "var(--ink-60)", fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "left" }}>
                          <th style={{ padding: "4px 6px 6px 0" }}>Opção</th>
                          <th style={{ padding: "4px 6px 6px" }}>Vagas</th>
                          <th style={{ padding: "4px 6px 6px" }}>Ocupadas antes de você</th>
                          <th style={{ padding: "4px 6px 6px" }}>Corte agora</th>
                          <th style={{ padding: "4px 0 6px 6px" }}>Corte T1 / T2</th>
                        </tr>
                      </thead>
                      <tbody>
                        {minhasOpcoes.map((sigla, i) => {
                          const b = porSigla.get(sigla)
                          const h = historicoDe(sigla, tamanhoTurma)
                          const antes = b ? b.alocados.filter(l => l.valor > minha.valor || (l.valor === minha.valor && l.idx < minha.idx)).length : 0
                          const corteHist = [h.corteT1 != null ? `${corteNaTurma(h.corteT1, TOTAL_T1, tamanhoTurma)}º` : "—", h.corteT2 != null ? `${corteNaTurma(h.corteT2, TOTAL_T2, tamanhoTurma)}º` : "—"].join(" / ")
                          const cabe = b ? antes < b.vagas : false
                          return (
                            <tr key={sigla} style={{ borderTop: "1px solid rgba(58,74,58,0.1)", fontVariantNumeric: "tabular-nums" }}>
                              <td style={{ padding: "6px 6px 6px 0", fontWeight: 700 }}>
                                {i + 1}ª · {b ? <Link href={`/ranking-oficial/${b.slug}`} style={{ color: "var(--olive)" }}>{sigla}</Link> : sigla}
                              </td>
                              <td style={{ padding: 6 }}>{b?.vagas ?? "—"}<span style={{ color: "var(--ink-60)", fontSize: 10.5 }}> {b?.fonte === "oficial" ? "oficial" : "est."}</span></td>
                              <td style={{ padding: 6, fontWeight: 700, color: cabe ? "var(--olive)" : "var(--red)" }}>{antes}{b ? ` / ${b.vagas}` : ""}{cabe ? " · cabe" : " · não cabe"}</td>
                              <td style={{ padding: 6 }}>{b?.corte != null ? fmtNota(b.corte) : "aberto"}</td>
                              <td style={{ padding: "6px 0 6px 6px" }}>{corteHist}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--ink-60)", lineHeight: 1.45 }}>
                    “Ocupadas antes de você” conta só quem tem nota maior que a sua e foi alocado naquele batalhão; “cabe” quando sobra vaga
                    para você. Corte T1/T2 = pior posição de quem foi para o batalhão nas turmas anteriores (amostra das designações
                    publicadas), convertida para o tamanho da nossa turma. É estimativa, não resultado oficial.
                  </p>
                </div>
              )}
            </section>

            <QuadroVagas dados={dados} isAdmin={isAdmin} minhaNota={minha?.valor ?? null} />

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
                      borderTop: l.idx === 0 ? "none" : "1px solid rgba(58,74,58,0.1)",
                      background: l.barradoPelaNota ? AVISO[l.barradoPelaNota].background : eu ? "rgba(181,147,63,0.14)" : undefined,
                      boxShadow: eu && l.barradoPelaNota ? "inset 4px 0 0 var(--gold)" : undefined,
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
                        {l.opcoes.length === 0
                          ? <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)", fontStyle: "italic" }}>sem opções de batalhão</span>
                          : (
                            <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)", marginTop: 1 }}>
                              {l.opcoes.map((sg, i) => {
                                const ganhou = l.sim?.sigla === sg
                                const slug = porSigla.get(sg)?.slug
                                return (
                                  <span key={sg}>
                                    {i > 0 && " · "}{i + 1}ª{" "}
                                    <Link href={`/ranking-oficial/${slug ?? ""}`} style={{ color: ganhou ? "var(--olive)" : "inherit", fontWeight: ganhou ? 700 : undefined, textDecoration: "none" }}>
                                      {sg}{ganhou ? " ✓" : ""}
                                    </Link>
                                  </span>
                                )
                              })}
                              {!l.sim && <span> · sem vaga na simulação</span>}
                            </span>
                          )}
                        {l.barradoPelaNota === "parcial" && (
                          <span style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: AVISO.parcial.color }}>⚠ pela nota, não alcança a 1ª opção ({l.opcoes[0]})</span>
                        )}
                        {l.barradoPelaNota === "nenhuma" && (
                          <span style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: AVISO.nenhuma.color }}>⚠ pela nota, não alcança nenhuma das opções</span>
                        )}
                        {l.serviuEm && (
                          <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)" }}>
                            ex-militar{l.serviuEm !== OUTRA_OPM ? ` · vedado ${l.serviuEm} (serviu lá)` : ""}
                          </span>
                        )}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "var(--olive)", fontVariantNumeric: "tabular-nums" }}>{fmtNota(l.valor)}</span>
                      {isAdmin && !eu && <ApagarNotaAdmin userId={l.userId} nome={l.nomeGuerra} />}
                    </li>
                  )
                })}
              </ol>
            )}
            <p style={{ marginTop: 12, fontSize: 12, color: "var(--ink-60)" }}>
              As notas e as opções são lançadas pelos próprios alunos; o ✓ marca o batalhão que a simulação deu a cada um.
              Em amarelo, quem pela nota não alcança a 1ª opção; em vermelho, quem não alcança nenhuma. Quem já foi militar
              não entra no batalhão onde serviu (vedação), e a vaga fica para o próximo.
              Em caso de divergência, vale a publicação oficial.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
