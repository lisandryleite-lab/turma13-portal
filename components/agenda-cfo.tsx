import { CRONOGRAMA_DERBY, OBS_DERBY, rotuloDia, type Turno } from "@/lib/cronograma-derby"
import { MARCOS_LINHA } from "@/lib/marcos-cfo"
import { hojeRecifeISO } from "@/lib/calendario-provas"

// Agenda da reta final na página inicial: o que tem HOJE e só os eventos que
// ainda vão acontecer (cronograma do Derby + marcos como o baile). O que já
// passou some. Server component (<details> nativo); /inicio é force-dynamic,
// então recalcula a cada acesso com a data de Recife.
type Evento = { data: string; manha?: Turno; tarde?: Turno; titulo?: string; nota?: string }

function eventosFuturos(hoje: string): Evento[] {
  const porData = new Map<string, Evento>()
  for (const d of CRONOGRAMA_DERBY) if (d.data >= hoje) porData.set(d.data, { data: d.data, manha: d.manha, tarde: d.tarde })
  for (const m of MARCOS_LINHA) {
    if (!m.data || m.fim || m.data < hoje) continue          // só marcos de dia único ainda por vir
    if (porData.has(m.data)) continue                         // o cronograma do dia já descreve (solenidades, fotos)
    porData.set(m.data, { data: m.data, titulo: m.rotulo, nota: m.nota })
  }
  return [...porData.values()].sort((a, b) => a.data.localeCompare(b.data))
}

const COR: Record<string, React.CSSProperties> = {
  guarda: { background: "#FFE27A", color: "#5a4600", fontWeight: 700, padding: "1px 6px", borderRadius: 6 },
  solenidade: { background: "rgba(181,147,63,0.22)", fontWeight: 700, padding: "1px 6px", borderRadius: 6 },
  foto: { background: "rgba(181,147,63,0.14)", fontWeight: 600, padding: "1px 6px", borderRadius: 6 },
  feriado: { background: "rgba(178,34,34,0.12)", color: "#8b1a1a", fontWeight: 700, padding: "1px 6px", borderRadius: 6 },
}

function Txt({ t }: { t: Turno }) {
  if (!t) return <span style={{ color: "var(--ink-60)" }}>—</span>
  return <span style={COR[t.tipo ?? ""]}>{t.tipo === "solenidade" ? "★ " : ""}{t.texto}</span>
}

/** linha curta de um dia: "manhã · tarde" ou o título do marco */
function resumo(e: Evento): string {
  if (e.titulo) return e.titulo
  const p = [e.manha?.texto, e.tarde?.texto].filter(Boolean)
  return p.length ? p.join(" · ") : "sem atividade"
}

export function AgendaCFO() {
  const hoje = hojeRecifeISO()
  const lista = eventosFuturos(hoje)
  const deHoje = lista.find(e => e.data === hoje) ?? null
  const proximos = lista.filter(e => e.data > hoje)
  if (!deHoje && proximos.length === 0) return null

  const titulo = deHoje
    ? `Hoje · ${resumo(deHoje)}`
    : proximos.length ? `Hoje sem atividade · próximo: ${rotuloDia(proximos[0].data)} — ${resumo(proximos[0])}` : ""

  const rotulo: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em" }

  return (
    <details className="marcos-cfo" style={{ width: "100%", padding: "0 18px", borderRadius: 16, background: "#fff",
      border: "1px solid rgba(181,147,63,0.45)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
      <summary style={{ listStyle: "none", cursor: "pointer", padding: "13px 0", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ ...rotulo, display: "block" }}>Agenda · {rotuloDia(hoje)}</span>
          <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--olive)", marginTop: 2 }}>{titulo}</span>
        </span>
        <span className="marcos-cfo-seta" aria-hidden style={{ fontSize: 13, color: "var(--ink-60)", flexShrink: 0 }}>▾</span>
      </summary>

      <div style={{ paddingBottom: 12, fontSize: 13, lineHeight: 1.4 }}>
        {deHoje && (
          <div style={{ padding: "10px 12px", borderRadius: 12, background: "rgba(181,147,63,0.10)", marginBottom: 12 }}>
            <span style={{ ...rotulo, display: "block", marginBottom: 4 }}>Hoje</span>
            {deHoje.titulo ? (
              <div style={{ fontWeight: 700 }}>★ {deHoje.titulo}{deHoje.nota ? <span style={{ fontWeight: 400, color: "var(--ink-60)" }}> · {deHoje.nota}</span> : null}</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "54px 1fr", rowGap: 4 }}>
                <span style={{ color: "var(--ink-60)", fontWeight: 600 }}>Manhã</span><span><Txt t={deHoje.manha ?? null} /></span>
                <span style={{ color: "var(--ink-60)", fontWeight: 600 }}>Tarde</span><span><Txt t={deHoje.tarde ?? null} /></span>
              </div>
            )}
          </div>
        )}

        {proximos.length > 0 && (
          <>
            <span style={{ ...rotulo, display: "block", marginBottom: 4 }}>Próximos</span>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {proximos.map(e => (
                <li key={e.data} style={{ display: "flex", gap: 10, padding: "6px 0", borderTop: "1px solid rgba(58,74,58,0.1)" }}>
                  <span style={{ width: 74, flexShrink: 0, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: "var(--ink)" }}>{rotuloDia(e.data)}</span>
                  <span style={{ minWidth: 0 }}>
                    {e.titulo
                      ? <span style={COR.solenidade}>★ {e.titulo}</span>
                      : <>{e.manha && <Txt t={e.manha} />}{e.manha && e.tarde && <span style={{ color: "var(--ink-60)" }}> · </span>}{e.tarde && <Txt t={e.tarde} />}</>}
                    {e.nota && <span style={{ color: "var(--ink-60)" }}> · {e.nota}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <p style={{ margin: "10px 0 0", fontSize: 11, color: "var(--ink-60)", lineHeight: 1.45 }}>
          {OBS_DERBY} QCG = Quartel do Comando Geral · APMP = Academia de Polícia Militar · GI = Gabinete de Identificação.
          Fonte: Cronograma Geral de Treinamentos – Derby (14 a 30/12/2026).
        </p>
      </div>
    </details>
  )
}
