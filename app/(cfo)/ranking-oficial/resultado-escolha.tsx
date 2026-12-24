import { RESULTADO_ESCOLHA } from "@/lib/resultado-escolha"

export function ResultadoEscolha() {
  const total = RESULTADO_ESCOLHA.reduce((n, u) => n + u.nomes.length, 0)
  const vagas = RESULTADO_ESCOLHA.reduce((n, u) => n + u.vagas, 0)
  return (
    <section>
      <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--ink-60)", lineHeight: 1.45 }}>
        <strong>Resultado da escolha de unidades</strong> (23/12/2026): {total} escolhas em {vagas} vagas. Toque no batalhão para ver os nomes.
      </p>
      {RESULTADO_ESCOLHA.map(u => {
        const sobra = u.vagas - u.nomes.length
        return (
          <details key={u.ome} style={{ marginBottom: 8, padding: "0 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(181,147,63,0.45)" }}>
            <summary style={{ cursor: "pointer", padding: "12px 0", fontSize: 15, fontWeight: 700, color: "var(--olive)" }}>
              {u.ome}
              <span style={{ fontWeight: 500, fontSize: 12.5, color: "var(--ink-60)" }}>
                {" "}· {u.nomes.length} de {u.vagas}{sobra > 0 ? ` · sobrou ${sobra}` : " · completo"}
              </span>
            </summary>
            <ol style={{ margin: 0, padding: "0 0 12px 22px", fontSize: 14, lineHeight: 1.7, color: "var(--ink)" }}>
              {u.nomes.map(n => <li key={n}>{n}</li>)}
            </ol>
          </details>
        )
      })}
    </section>
  )
}
