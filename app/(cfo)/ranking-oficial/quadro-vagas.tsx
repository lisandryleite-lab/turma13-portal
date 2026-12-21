import Link from "next/link"
import type { BatalhaoQuadro, DadosRankingOficial, LinhaRanking } from "@/lib/ranking-oficial"
import { fmtNota } from "@/lib/ranking-oficial"
import { TOTAL_T2 } from "@/lib/simulacao-batalhao"
import { VagasAdmin } from "./vagas-admin"

// Quadro público de vagas por batalhão, ao lado da classificação. Uma linha por
// OME: ocupação na simulação e um selo calculado com a nota de quem está vendo
// ("entra", "no limite", "não entra hoje"). Cada linha abre /ranking-oficial/<slug>.
type Selo = { texto: string; detalhe: string; cor: string; fundo: string }

/** Com a minha nota, eu entraria neste batalhão? Conta só quem está na minha frente no ranking e foi alocado nele. */
function seloDe(b: BatalhaoQuadro, minha: LinhaRanking): Selo {
  const naFrente = b.alocados.filter(l => l.idx < minha.idx).length
  if (naFrente >= b.vagas) {
    return { texto: "Não entra hoje", detalhe: `${naFrente} na sua frente para ${b.vagas} ${b.vagas === 1 ? "vaga" : "vagas"}`, cor: "#8b1a1a", fundo: "rgba(178,34,34,0.10)" }
  }
  if (b.vagas - naFrente === 1) {
    return { texto: "No limite", detalhe: `você pegaria a última das ${b.vagas} vagas`, cor: "#6b5200", fundo: "rgba(255,226,122,0.55)" }
  }
  return { texto: "Sua nota entra", detalhe: `você seria o ${naFrente + 1}º de ${b.vagas}`, cor: "#2f4a2f", fundo: "rgba(58,74,58,0.12)" }
}

export function QuadroVagas({ dados, isAdmin, minha }: { dados: DadosRankingOficial; isAdmin: boolean; minha: LinhaRanking | null }) {
  const { quadro, tamanhoTurma, lancaram, simulados } = dados
  const oficiais = quadro.filter(b => b.fonte === "oficial").length
  const tudoOficial = oficiais === quadro.length && quadro.length > 0

  return (
    <section>
      {/* de onde vêm os números — sempre visível, antes do quadro */}
      <div style={{ padding: "10px 12px", borderRadius: 12, background: "rgba(255,226,122,0.35)", border: "1px solid rgba(181,147,63,0.5)", fontSize: 12.5, lineHeight: 1.45, color: "var(--ink)" }}>
        <strong>{tudoOficial ? "Vagas oficiais." : "Vagas são estimativa, não o quadro oficial."}</strong>{" "}
        {tudoOficial
          ? "Os números foram digitados a partir do quadro oficial da turma."
          : oficiais > 0
            ? `${oficiais} ${oficiais === 1 ? "batalhão já tem" : "batalhões já têm"} número oficial; o resto é projeção da escolha da T2 (${TOTAL_T2} vagas) para a nossa turma (${tamanhoTurma}).`
            : `Projeção da escolha da T2 (${TOTAL_T2} vagas) para a nossa turma (${tamanhoTurma}).`}
        <span style={{ display: "block", marginTop: 4 }}>
          A ocupação usa só as <strong>notas oficiais já lançadas</strong>: {simulados} de {tamanhoTurma} alunos
          {lancaram > simulados ? ` (${lancaram - simulados} lançaram nota sem escolher batalhão)` : ""}. Muda a cada novo lançamento.
        </span>
      </div>

      {!minha && (
        <p style={{ margin: "10px 0 0", fontSize: 12.5, color: "var(--ink-60)" }}>
          Lance a sua nota oficial para ver, em cada batalhão, se ela entra.
        </p>
      )}

      <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, background: "#fff", borderRadius: 16, border: "1px solid rgba(181,147,63,0.45)", overflow: "hidden" }}>
        {quadro.map((b, i) => {
          const pct = b.vagas > 0 ? Math.min(100, Math.round((b.ocupadas / b.vagas) * 100)) : 0
          const lotado = b.vagas > 0 && b.restantes === 0
          const selo = minha ? seloDe(b, minha) : null
          const minhaOpcao = minha ? minha.opcoes.indexOf(b.sigla) + 1 : 0
          return (
            <li key={b.sigla} style={{ padding: "10px 14px", borderTop: i === 0 ? "none" : "1px solid rgba(58,74,58,0.1)", background: minhaOpcao ? "rgba(181,147,63,0.10)" : undefined }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                <span style={{ minWidth: 0 }}>
                  <Link href={`/ranking-oficial/${b.slug}`} style={{ fontWeight: 700, fontSize: 14.5, color: "var(--olive)", textDecoration: "none" }}>{b.sigla} →</Link>
                  {minhaOpcao > 0 && <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--gold)" }}> · sua {minhaOpcao}ª opção</span>}
                  <span style={{ display: "block", fontSize: 12, color: "var(--ink-60)", fontVariantNumeric: "tabular-nums" }}>
                    <strong style={{ color: lotado ? "var(--red)" : "var(--ink)" }}>{b.ocupadas} de {b.vagas}</strong> {lotado ? "· lotado" : "ocupadas"}
                    {" · "}{b.primeira} como 1ª opção
                  </span>
                </span>
                {selo && (
                  <span style={{ flexShrink: 0, textAlign: "right" }}>
                    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 11.5, fontWeight: 700, color: selo.cor, background: selo.fundo, whiteSpace: "nowrap" }}>{selo.texto}</span>
                    <span style={{ display: "block", fontSize: 10.5, color: "var(--ink-60)", marginTop: 2 }}>{selo.detalhe}</span>
                  </span>
                )}
              </div>
              <div aria-hidden style={{ height: 5, borderRadius: 999, background: "rgba(58,74,58,0.10)", marginTop: 6, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: lotado ? "var(--red)" : "var(--olive)" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 5, fontSize: 11, color: "var(--ink-60)", fontVariantNumeric: "tabular-nums" }}>
                <span>
                  {b.fonte === "oficial" ? <strong style={{ color: "var(--olive)" }}>vagas oficiais</strong> : <>vagas estimadas (T2 teve {b.vagasT2 ?? "—"})</>}
                  {" · "}{b.ultimo
                    ? <>{b.corte != null ? "corte" : "sobra vaga · último até agora"}: <strong style={{ color: "var(--ink)" }}>{`${b.ultimo.posicao != null ? `${b.ultimo.estimada ? "~" : ""}${b.ultimo.posicao}º` : "—"}${b.ultimo.nota != null ? ` · nota ${b.ultimo.exata ? "" : "≈ "}${fmtNota(b.ultimo.nota)}` : " · nota não lançada"}`}</strong></>
                    : "ainda sobra vaga"}
                </span>
                {isAdmin && <VagasAdmin sigla={b.sigla} valor={b.fonte === "oficial" ? b.vagas : null} estimada={b.vagasEstimadas} />}
              </div>
            </li>
          )
        })}
      </ul>

      <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--ink-60)", lineHeight: 1.45 }}>
        O selo compara a sua nota só com quem está na sua frente e foi para aquele batalhão na simulação. Quem ainda não lançou a nota
        não entra na conta, então o resultado pode mudar. Toque no batalhão para ver os nomes e a fila de espera.
        {isAdmin && " Admin: o campo ao lado de cada batalhão grava o número oficial de vagas; vazio volta para a estimativa."}
      </p>
    </section>
  )
}
