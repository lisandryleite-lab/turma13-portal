"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type Opm = { id: string; sigla: string }

const OUTRA = "OUTRA"

export function FormOpcoes({ opms, atuais, jaMilitarAtual, serviuEmAtual }: {
  opms: Opm[]; atuais: (string | null)[]; jaMilitarAtual: boolean; serviuEmAtual: string | null
}) {
  const router = useRouter()
  const [ops, setOps] = useState<string[]>([atuais[0] ?? "", atuais[1] ?? "", atuais[2] ?? ""])
  const [jaMilitar, setJaMilitar] = useState(jaMilitarAtual)
  const [serviuEm, setServiuEm] = useState(serviuEmAtual ?? "")
  // batalhão onde serviu: vedado como aspirante, sai da lista de opções
  const vedadoId = jaMilitar ? opms.find(o => o.sigla === serviuEm)?.id ?? null : null
  const [msg, setMsg] = useState("")
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!ops[0]) return setMsg("✗ Escolha ao menos a 1ª opção.")
    if (jaMilitar && !serviuEm) return setMsg("✗ Informe o batalhão onde serviu.")
    if (vedadoId && ops.includes(vedadoId)) return setMsg(`✗ Você serviu no ${serviuEm}: é vedado escolhê-lo como aspirante.`)
    setSalvando(true)
    const res = await fetch("/api/preferencia-batalhao", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opcao1: ops[0], opcao2: ops[1] || null, opcao3: ops[2] || null, jaMilitar, serviuEm: jaMilitar ? serviuEm : null }),
    })
    setSalvando(false)
    if (!res.ok) { const j = await res.json().catch(() => ({})); return setMsg(`✗ ${j.error || "Erro ao salvar."}`) }
    setMsg("✓ Opções salvas.")
    router.refresh()
  }

  const sel: React.CSSProperties = { width: "100%", padding: "9px 10px", fontSize: 15, borderRadius: 10, border: "1px solid rgba(58,74,58,0.3)", background: "#fff" }

  return (
    <form onSubmit={salvar} style={{ display: "grid", gap: 8, marginTop: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 13.5, fontWeight: 600, color: "var(--ink-60)" }}>
        <span>Já foi militar?</span>
        {([["Não", false], ["Sim", true]] as const).map(([rot, v]) => (
          <label key={rot} style={{ display: "flex", alignItems: "center", gap: 4, fontWeight: jaMilitar === v ? 700 : 500, color: "var(--ink)" }}>
            <input type="radio" name="jaMilitar" checked={jaMilitar === v} onChange={() => { setJaMilitar(v); setMsg("") }} /> {rot}
          </label>
        ))}
      </div>
      {jaMilitar && (
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, fontWeight: 600, color: "var(--ink-60)" }}>
          <span style={{ width: 62, flexShrink: 0 }}>Serviu no</span>
          <select value={serviuEm} style={sel} onChange={e => {
            const sg = e.target.value
            setServiuEm(sg); setMsg("")
            const id = opms.find(o => o.sigla === sg)?.id
            if (id && ops.includes(id)) setOps(ops.map(x => (x === id ? "" : x)))
          }}>
            <option value="">Escolha…</option>
            {opms.map(o => <option key={o.id} value={o.sigla}>{o.sigla}</option>)}
            <option value={OUTRA}>Outra unidade (fora da lista)</option>
          </select>
        </label>
      )}
      {jaMilitar && serviuEm && serviuEm !== OUTRA && (
        <p style={{ margin: 0, fontSize: 12, color: "var(--ink-60)" }}>
          É vedado servir como aspirante onde já serviu: o {serviuEm} sai das suas opções e da simulação.
        </p>
      )}
      {[0, 1, 2].map(i => (
        <label key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, fontWeight: 600, color: "var(--ink-60)" }}>
          <span style={{ width: 62, flexShrink: 0 }}>{i + 1}ª opção</span>
          <select value={ops[i]} style={sel} onChange={e => { const n = [...ops]; n[i] = e.target.value; setOps(n); setMsg("") }}>
            <option value="">{i === 0 ? "Escolha…" : "(nenhuma)"}</option>
            {opms.filter(o => o.id !== vedadoId && (o.id === ops[i] || !ops.includes(o.id))).map(o => <option key={o.id} value={o.id}>{o.sigla}</option>)}
          </select>
        </label>
      ))}
      <button type="submit" disabled={salvando} style={{ justifySelf: "end", padding: "9px 18px", borderRadius: 10, border: "none", background: "var(--olive)", color: "var(--canvas)", fontWeight: 700, fontSize: 14.5, cursor: "pointer" }}>
        {salvando ? "Salvando…" : "Salvar opções"}
      </button>
      {msg && <p style={{ margin: 0, fontSize: 13.5, color: msg.startsWith("✗") ? "var(--red)" : "var(--olive)" }}>{msg}</p>}
    </form>
  )
}
