import { CRONOGRAMA_DERBY, OBS_DERBY, rotuloDia, type TipoAtividade, type Turno } from "@/lib/cronograma-derby"
import { hojeRecifeISO } from "@/lib/calendario-provas"

// Cronograma de treinamentos da formatura (Derby, 14–30/12/2026) na página
// inicial. Server component com <details> nativo: o resumo mostra o dia de
// hoje (ou o próximo) e a lista completa abre ao tocar. Some depois de 30/12.
const COR: Record<TipoAtividade, { fundo: string; texto: string }> = {
  normal: { fundo: "transparent", texto: "var(--ink)" },
  guarda: { fundo: "#FFE27A", texto: "#5a4600" },
  foto: { fundo: "rgba(181,147,63,0.14)", texto: "var(--ink)" },
  solenidade: { fundo: "rgba(181,147,63,0.22)", texto: "var(--ink)" },
  feriado: { fundo: "rgba(178,34,34,0.12)", texto: "#8b1a1a" },
}

function Celula({ turno }: { turno: Turno }) {
  if (!turno) return <span style={{ color: "var(--ink-60)" }}>—</span>
  const cor = COR[turno.tipo ?? "normal"]
  const marcado = turno.tipo && turno.tipo !== "normal"
  return (
    <span style={{
      display: "inline-block", color: cor.texto, background: cor.fundo, fontWeight: marcado ? 700 : 500,
      padding: marcado ? "1px 6px" : 0, borderRadius: 6,
    }}>
      {turno.tipo === "solenidade" && "★ "}{turno.texto}
    </span>
  )
}

function resumoTurnos(t: { manha: Turno; tarde: Turno }) {
  return [t.manha && `manhã: ${t.manha.texto}`, t.tarde && `tarde: ${t.tarde.texto}`].filter(Boolean).join(" · ") || "sem atividade"
}

export function CronogramaDerby() {
  const hoje = hojeRecifeISO()
  const ultimo = CRONOGRAMA_DERBY[CRONOGRAMA_DERBY.length - 1].data
  if (hoje > ultimo) return null

  const diaHoje = CRONOGRAMA_DERBY.find(d => d.data === hoje)
  const proximo = CRONOGRAMA_DERBY.find(d => d.data > hoje)
  const resumo = diaHoje
    ? `Hoje — ${resumoTurnos(diaHoje)}`
    : proximo ? `${rotuloDia(proximo.data)} — ${resumoTurnos(proximo)}` : ""

  return (
    <details className="marcos-cfo" style={{ width: "100%", padding: "0 18px", borderRadius: 16, background: "#fff",
      border: "1px solid rgba(181,147,63,0.45)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
      <summary style={{ listStyle: "none", cursor: "pointer", padding: "13px 0", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Treinamentos · Derby (14 a 30/12)
          </span>
          <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--olive)", marginTop: 2 }}>{resumo}</span>
        </span>
        <span className="marcos-cfo-seta" aria-hidden style={{ fontSize: 13, color: "var(--ink-60)", flexShrink: 0 }}>▾</span>
      </summary>
      <div style={{ overflowX: "auto", paddingBottom: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, lineHeight: 1.35 }}>
          <thead>
            <tr style={{ color: "var(--ink-60)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "left" }}>
              <th style={{ padding: "4px 6px 6px 0", fontWeight: 700 }}>Dia</th>
              <th style={{ padding: "4px 6px 6px", fontWeight: 700 }}>Manhã</th>
              <th style={{ padding: "4px 0 6px 6px", fontWeight: 700 }}>Tarde</th>
            </tr>
          </thead>
          <tbody>
            {CRONOGRAMA_DERBY.map(d => {
              const passado = d.data < hoje
              const ehHoje = d.data === hoje
              return (
                <tr key={d.data} style={{
                  borderTop: "1px solid rgba(58,74,58,0.1)", opacity: passado ? 0.45 : 1,
                  background: ehHoje ? "rgba(181,147,63,0.12)" : undefined,
                }}>
                  <td style={{ padding: "6px 6px 6px 0", whiteSpace: "nowrap", fontWeight: ehHoje ? 700 : 600, fontVariantNumeric: "tabular-nums", verticalAlign: "top" }}>
                    {rotuloDia(d.data)}
                    {ehHoje && <span style={{ display: "block", fontSize: 10.5, color: "var(--gold)" }}>hoje</span>}
                  </td>
                  <td style={{ padding: "6px", verticalAlign: "top" }}><Celula turno={d.manha} /></td>
                  <td style={{ padding: "6px 0 6px 6px", verticalAlign: "top" }}><Celula turno={d.tarde} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--ink-60)" }}>
          {OBS_DERBY} QCG = Quartel do Comando Geral · APMP = Academia de Polícia Militar de Pernambuco · GI = Gabinete de Identificação.
        </p>
      </div>
    </details>
  )
}
