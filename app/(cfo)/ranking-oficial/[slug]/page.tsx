import Link from "next/link"
import { auth } from "@/lib/auth"
import { notFound, redirect } from "next/navigation"
import { carregarRankingOficial, fmtNota, type LinhaRanking } from "@/lib/ranking-oficial"
import { baseDoSlug } from "@/lib/batalhoes-base"

export const dynamic = "force-dynamic"

// Quem vai para um batalhão pela simulação do ranking oficial + fila de espera.
// Link próprio por OME (ex.: /ranking-oficial/13bpm) para os grupos se reconhecerem.
export default async function BatalhaoRankingPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await auth()
  if (!session?.user) redirect("/login")
  const userId = session.user.id!
  const { slug } = await params

  const dados = await carregarRankingOficial()
  const b = dados.quadro.find(x => x.slug === slug.toLowerCase())
  if (!b) notFound()
  const base = baseDoSlug(b.slug)

  const Pessoa = ({ l, detalhe }: { l: LinhaRanking; detalhe: string }) => {
    const eu = l.userId === userId
    return (
      <li style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 14px", borderTop: "1px solid rgba(58,74,58,0.1)", background: eu ? "rgba(181,147,63,0.14)" : undefined }}>
        <span style={{ width: 34, textAlign: "right", fontWeight: 700, fontSize: 13.5, color: "var(--ink-60)", fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{l.posicao != null ? `${l.estimada ? "~" : ""}${l.posicao}º` : "—"}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontWeight: 700, fontSize: 14.5, color: "var(--ink)" }}>
            {l.matricula} {l.nomeGuerra}{eu && <span style={{ color: "var(--gold)", fontWeight: 600 }}> · você</span>}
          </span>
          <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-60)" }}>
            {l.pelotao ? `${l.pelotao}º Pel · ` : ""}{detalhe}
          </span>
        </span>
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--olive)", fontVariantNumeric: "tabular-nums" }}>{fmtNota(l.valor)}</span>
      </li>
    )
  }

  const lista: React.CSSProperties = { listStyle: "none", margin: 0, padding: 0, background: "#fff", borderRadius: 16, border: "1px solid rgba(181,147,63,0.45)", overflow: "hidden" }
  const h2: React.CSSProperties = { fontSize: 13, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "24px 0 8px" }

  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 20px 40px" }}>
      <div style={{ width: "100%", maxWidth: 560 }}>
        <Link href="/ranking-oficial" style={{ fontSize: 13, fontWeight: 600, color: "var(--olive)", textDecoration: "none" }}>← Ranking oficial</Link>
        <h1 style={{ fontFamily: "var(--serif-cfo)", color: "var(--olive)", fontSize: 28, fontWeight: 600, margin: "12px 0 2px" }}>{b.sigla}</h1>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-60)" }}>
          {b.nome}{base ? ` · ${base.sede}, ${base.municipio}` : ""}
          {base && <> · <Link href={`/batalhoes/${base.slug}`} style={{ color: "var(--olive)" }}>conheça o batalhão</Link></>}
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 16 }}>
          {[
            ["Vagas", String(b.vagas), b.fonte === "oficial" ? "oficial" : "estimada"],
            ["Ocupadas", String(b.ocupadas), "na simulação"],
            ["Restam", b.restantes === 0 && b.vagas > 0 ? "0" : String(b.restantes), b.restantes === 0 && b.vagas > 0 ? "lotado" : "ainda há vaga"],
            ["Corte", b.corte != null ? `${b.corte}º` : "aberto", b.ultimo ? (b.ultimo.nota != null ? `nota ${b.ultimo.exata ? "" : "≈ "}${fmtNota(b.ultimo.nota)}${b.corte != null ? "" : " (último até agora)"}` : "nota não lançada") : "sem corte ainda"],
          ].map(([r, v, s]) => (
            <div key={r} style={{ padding: "10px 8px", borderRadius: 12, background: "#fff", border: "1px solid rgba(181,147,63,0.45)", textAlign: "center" }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{r}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "var(--olive)", fontVariantNumeric: "tabular-nums" }}>{v}</div>
              <div style={{ fontSize: 10.5, color: "var(--ink-60)" }}>{s}</div>
            </div>
          ))}
        </div>

        <h2 style={h2}>Quem vai · {b.alocados.length}</h2>
        {b.alocados.length === 0
          ? <p style={{ fontSize: 14, color: "var(--ink-60)" }}>Ninguém alocado aqui ainda na simulação.</p>
          : <ol style={lista}>{b.alocados.map(l => <Pessoa key={l.userId} l={l} detalhe={`${l.sim!.opcao}ª opção`} />)}</ol>}

        <h2 style={h2}>Fila de espera · {b.fila.length}</h2>
        <p style={{ margin: "-4px 0 8px", fontSize: 12.5, color: "var(--ink-60)" }}>
          Queriam o {b.sigla} mas, pela nota, ficaram com outra opção. Entram se abrir vaga, nesta ordem.
        </p>
        {b.fila.length === 0
          ? <p style={{ fontSize: 14, color: "var(--ink-60)" }}>Ninguém na fila.</p>
          : <ol style={lista}>{b.fila.map(l => {
              const pos = l.opcoes.indexOf(b.sigla) + 1
              const ficou = l.sim ? `ficou com ${l.sim.sigla} (${l.sim.opcao}ª)` : "sem vaga nas 3 opções"
              return <Pessoa key={l.userId} l={l} detalhe={`${b.sigla} era a ${pos}ª opção · ${ficou}`} />
            })}</ol>}

        <p style={{ marginTop: 14, fontSize: 11.5, color: "var(--ink-60)", lineHeight: 1.45 }}>
          Simulação com {dados.simulados} de {dados.tamanhoTurma} alunos (quem lançou nota e opções no ranking oficial).
          Compartilhe este link com quem está na mesma lista: <span style={{ fontFamily: "monospace" }}>portalcfo2026.com.br/ranking-oficial/{b.slug}</span>.
          É estimativa, não resultado oficial.
        </p>
      </div>
    </main>
  )
}
