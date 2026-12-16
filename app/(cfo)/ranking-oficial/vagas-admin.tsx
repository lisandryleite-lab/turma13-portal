"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

// Campo do admin para digitar as vagas reais de um batalhão (quadro oficial da turma).
// Vazio = volta para a estimativa.
export function VagasAdmin({ sigla, valor, estimada }: { sigla: string; valor: number | null; estimada: number | null }) {
  const router = useRouter()
  const [v, setV] = useState(valor != null ? String(valor) : "")
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState("")

  async function salvar() {
    const n = v.trim() === "" ? null : Number(v)
    if (n !== null && (!Number.isInteger(n) || n < 0)) return setErro("inteiro ≥ 0")
    if (n === valor) return
    setSalvando(true); setErro("")
    const res = await fetch("/api/vagas-batalhao", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sigla, vagas: n }),
    })
    setSalvando(false)
    if (!res.ok) { const j = await res.json().catch(() => ({})); return setErro(j.error || "erro") }
    router.refresh()
  }

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <input
        inputMode="numeric" value={v} placeholder={estimada != null ? `est. ${estimada}` : "—"}
        onChange={e => { setV(e.target.value); setErro("") }}
        onBlur={salvar} onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
        aria-label={`Vagas oficiais do ${sigla}`}
        style={{ width: 52, padding: "3px 6px", fontSize: 12.5, borderRadius: 6, border: "1px solid rgba(58,74,58,0.3)", textAlign: "center", opacity: salvando ? 0.5 : 1 }}
      />
      {erro && <span style={{ fontSize: 10.5, color: "var(--red)" }}>✗ {erro}</span>}
    </span>
  )
}
