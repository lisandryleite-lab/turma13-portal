import Link from "next/link"
import type { DadosRankingOficial } from "@/lib/ranking-oficial"
import { fmtNota } from "@/lib/ranking-oficial"
import { TOTAL_T2 } from "@/lib/simulacao-batalhao"
import { VagasAdmin } from "./vagas-admin"

// Quadro público de vagas por batalhão: vagas previstas, procura, ocupação na
// simulação e nota de corte. Cada linha abre /ranking-oficial/<slug> (quem vai).
export function QuadroVagas({ dados, isAdmin, minhaNota }: { dados: DadosRankingOficial; isAdmin: boolean; minhaNota: number | null }) {
  const { quadro, tamanhoTurma, turmaVagas, lancaram, simulados } = dados
  const totalVagas = quadro.reduce((n, b) => n + b.vagas, 0)
  const oficiais = quadro.filter(b => b.fonte === "oficial").length
  const th: React.CSSProperties = { padding: "4px 6px 6px", fontWeight: 700, whiteSpace: "nowrap" }
  const td: React.CSSProperties = { padding: "7px 6px", verticalAlign: "middle", fontVariantNumeric: "tabular-nums" }

  return (
    <section style={{ marginTop: 20, padding: 16, borderRadius: 16, background: "#fff", border: "1px solid rgba(181,147,63,0.45)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
      <h2 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
        Vagas por batalhão · simulação
      </h2>
      <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--ink-60)", lineHeight: 1.45 }}>
        {simulados} de {tamanhoTurma} alunos entram na simulação ({lancaram} lançaram nota; {simulados} também as opções).
        {" "}{totalVagas} vagas no total{oficiais > 0 ? `, ${oficiais} ${oficiais === 1 ? "batalhão" : "batalhões"} com número oficial` : ", todas estimadas pelo quadro da T2"}.
        {minhaNota != null && <> Sua nota: <strong style={{ color: "var(--olive)" }}>{fmtNota(minhaNota)}</strong> — compare com a coluna “Corte”.</>}
      </p>

      <div style={{ overflowX: "auto", marginTop: 10 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, lineHeight: 1.35 }}>
          <thead>
            <tr style={{ color: "var(--ink-60)", fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "left" }}>
              <th style={{ ...th, paddingLeft: 0 }}>Batalhão</th>
              <th style={th}>Vagas</th>
              <th style={th}>1ª opção</th>
              <th style={th}>Ocupadas</th>
              <th style={th}>Restam</th>
              <th style={{ ...th, paddingRight: 0 }}>Corte</th>
            </tr>
          </thead>
          <tbody>
            {quadro.map(b => {
              const lotado = b.restantes === 0 && b.vagas > 0
              const disputa = b.primeira > b.vagas
              const abaixoDoCorte = minhaNota != null && b.corte != null && minhaNota < b.corte
              return (
                <tr key={b.sigla} style={{ borderTop: "1px solid rgba(58,74,58,0.1)", background: lotado ? "rgba(122,46,46,0.05)" : undefined }}>
                  <td style={{ ...td, paddingLeft: 0 }}>
                    <Link href={`/ranking-oficial/${b.slug}`} style={{ fontWeight: 700, color: "var(--olive)", textDecoration: "none" }}>{b.sigla} →</Link>
                    <span style={{ display: "block", fontSize: 10.5, color: "var(--ink-60)" }}>{b.qualquerOpcao} {b.qualquerOpcao === 1 ? "pessoa o quer" : "pessoas o querem"}</span>
                  </td>
                  <td style={td}>
                    {isAdmin
                      ? <VagasAdmin sigla={b.sigla} valor={b.fonte === "oficial" ? b.vagas : null} estimada={b.vagasEstimadas} />
                      : <strong>{b.vagas}</strong>}
                    <span style={{ display: "block", fontSize: 10.5, color: b.fonte === "oficial" ? "var(--olive)" : "var(--ink-60)" }}>
                      {b.fonte === "oficial" ? "oficial" : `est. (T2: ${b.vagasT2 ?? "—"})`}
                    </span>
                  </td>
                  <td style={{ ...td, color: disputa ? "var(--red)" : undefined, fontWeight: disputa ? 700 : undefined }}>{b.primeira}</td>
                  <td style={td}>{b.ocupadas}</td>
                  <td style={{ ...td, fontWeight: 700, color: lotado ? "var(--red)" : "var(--olive)" }}>{lotado ? "lotado" : b.restantes}</td>
                  <td style={{ ...td, paddingRight: 0, fontWeight: abaixoDoCorte ? 700 : undefined, color: abaixoDoCorte ? "var(--red)" : undefined }}>
                    {b.corte != null ? fmtNota(b.corte) : <span style={{ color: "var(--ink-60)" }}>aberto</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--ink-60)", lineHeight: 1.45 }}>
        <strong>1ª opção</strong> em vermelho = mais gente o quer como 1ª do que há vagas. <strong>Corte</strong> = nota do último que entrou
        na simulação; “aberto” = ainda sobra vaga. Vagas “est.” vêm do quadro da escolha da T2 ({TOTAL_T2} vagas) proporcional
        à nossa turma ({turmaVagas} formandos: {tamanhoTurma} do efetivo + {turmaVagas - tamanhoTurma} a mais); quando o quadro oficial sair, o admin digita os números e a simulação passa a usá-los.
        É estimativa, não resultado oficial.
      </p>
    </section>
  )
}
