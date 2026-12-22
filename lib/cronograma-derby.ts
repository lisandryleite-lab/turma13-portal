// Cronograma geral de treinamentos para a formatura — Derby (14 a 30/12/2026).
// Fontes: card "CRONOGRAMA GERAL DE TREINAMENTOS – DERBY" e, de 22 a 30/12, o card
// "Cronograma de Treinamentos – Aspirantes 2027" + NS 3ª EMG nº 114/2026.
// Exibido na página inicial (/inicio) pelo componente CronogramaDerby.
// Siglas: QCG = Quartel do Comando Geral · APMP = Academia de Polícia Militar
// de Pernambuco · GI = Gabinete de Identificação.

export type TipoAtividade = "normal" | "guarda" | "foto" | "solenidade" | "feriado"

export type Turno = { texto: string; tipo?: TipoAtividade } | null

export type DiaDerby = {
  /** ISO "YYYY-MM-DD" */
  data: string
  manha: Turno
  tarde: Turno
}

const QCG: Turno = { texto: "Treinamento no QCG" }
const GI: Turno = { texto: "Gabinete de Identificação (GI)" }
const GI_APMP: Turno = { texto: "GI e, após a conclusão, treinamento na APMP" }
const NATAL: Turno = { texto: "Natal", tipo: "feriado" }

export const CRONOGRAMA_DERBY: DiaDerby[] = [
  { data: "2026-12-14", manha: null, tarde: { texto: "QCG – Realização da marcação" } },
  { data: "2026-12-15", manha: { texto: "04h – Fotos da formatura", tipo: "foto" }, tarde: QCG },
  { data: "2026-12-16", manha: GI, tarde: GI_APMP },
  { data: "2026-12-17", manha: GI, tarde: GI_APMP },
  { data: "2026-12-18", manha: GI, tarde: GI_APMP },
  { data: "2026-12-19", manha: QCG, tarde: null },
  { data: "2026-12-20", manha: QCG, tarde: null },
  { data: "2026-12-21", manha: QCG, tarde: QCG },
  { data: "2026-12-22", manha: QCG, tarde: { texto: "14h – Treinamento no QCG · guarda completa", tipo: "guarda" } },
  { data: "2026-12-23", manha: { texto: "08h – Escolha das unidades (FCAS) · 09h – Treinamento, guarda completa", tipo: "guarda" }, tarde: QCG },
  { data: "2026-12-24", manha: QCG, tarde: null },
  { data: "2026-12-25", manha: NATAL, tarde: NATAL },
  { data: "2026-12-26", manha: { texto: "Montagem do piso" }, tarde: { texto: "14h – Treinamento para a Solenidade Escolar na Concha Acústica" } },
  { data: "2026-12-27", manha: { texto: "08h – Marcação do piso" }, tarde: { texto: "Treinamento no QCG · guarda completa", tipo: "guarda" } },
  { data: "2026-12-28", manha: { texto: "09h30 – Culto Ecumênico (Concha Acústica)", tipo: "solenidade" }, tarde: { texto: "15h – Solenidade Escolar (Concha Acústica)", tipo: "solenidade" } },
  { data: "2026-12-29", manha: QCG, tarde: null },
  { data: "2026-12-30", manha: null, tarde: { texto: "15h – Solenidade Militar (QCG)", tipo: "solenidade" } },
]

export const OBS_DERBY =
  "Nos dias 16, 17 e 18/12, o treinamento na APMP ocorre após a conclusão das atividades no Gabinete de Identificação."

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]

/** "Qua 16/12" */
export function rotuloDia(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number)
  const dow = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  return `${DIAS_SEMANA[dow]} ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`
}
