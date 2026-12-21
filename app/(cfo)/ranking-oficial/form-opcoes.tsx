"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

type Opm = { id: string; sigla: string }

// pm = já era PMPE (classificação oficial): mostra o campo da OME anterior aberto.
// Item 4.2 do edital (BG nº 233): quem já era PM não pode escolher a OME em que serviu antes do CFO.
export function FormOpcoes({ opms, atuais, omeAnterior, pm }: { opms: Opm[]; atuais: (string | null)[]; omeAnterior: string | null; pm: boolean }) {
  const router = useRouter()
  const [ops, setOps] = useState<string[]>([atuais[0] ?? "", atuais[1] ?? "", atuais[2] ?? ""])
  const [anterior, setAnterior] = useState(omeAnterior ?? "")
  const [msg, setMsg] = useState("")
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!ops[0]) return setMsg("✗ Escolha ao menos a 1ª opção.")
    if (anterior && ops.includes(anterior)) return setMsg("✗ A OME em que você serviu antes do CFO não pode ser escolhida (item 4.2 do edital).")
    setSalvando(true)
    const res = await fetch("/api/preferencia-batalhao", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opcao1: ops[0], opcao2: ops[1] || null, opcao3: ops[2] || null, omeAnterior: anterior || null }),
    })
    setSalvando(false)
    if (!res.ok) { const j = await res.json().catch(() => ({})); return setMsg(`✗ ${j.error || "Erro ao salvar."}`) }
    setMsg("✓ Opções salvas.")
    router.refresh()
  }

  const sel: React.CSSProperties = { width: "100%", padding: "9px 10px", fontSize: 15, borderRadius: 10, border: "1px solid rgba(58,74,58,0.3)", background: "#fff" }

  return (
    <form onSubmit={salvar} style={{ display: "grid", gap: 8, marginTop: 10 }}>
      <details open={pm || !!omeAnterior} style={{ fontSize: 13.5, padding: "8px 10px", borderRadius: 10, background: "rgba(58,74,58,0.05)" }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--ink-60)" }}>Já era PM? OME em que serviu antes do CFO</summary>
        <select value={anterior} style={{ ...sel, marginTop: 8 }} onChange={e => {
          const v = e.target.value; setAnterior(v); setMsg("")
          if (v && ops.includes(v)) setOps(ops.map(o => (o === v ? "" : o)))
        }}>
          <option value="">Não era PM / nenhuma dos batalhões da lista</option>
          {opms.map(o => <option key={o.id} value={o.id}>{o.sigla}</option>)}
        </select>
        <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--ink-60)", lineHeight: 1.4 }}>
          Item 4.2 do edital (BG nº 233): quem já é PM não pode escolher nem ser lotado na última OME em que serviu. Ela sai das opções abaixo.
        </p>
      </details>
      {[0, 1, 2].map(i => (
        <label key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, fontWeight: 600, color: "var(--ink-60)" }}>
          <span style={{ width: 62, flexShrink: 0 }}>{i + 1}ª opção</span>
          <select value={ops[i]} style={sel} onChange={e => { const n = [...ops]; n[i] = e.target.value; setOps(n); setMsg("") }}>
            <option value="">{i === 0 ? "Escolha…" : "(nenhuma)"}</option>
            {opms.filter(o => o.id !== anterior && (o.id === ops[i] || !ops.includes(o.id))).map(o => <option key={o.id} value={o.id}>{o.sigla}</option>)}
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
