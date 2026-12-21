"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function FormNotaFinal({ valorAtual, posicao, estimada, total }: { valorAtual: number | null; posicao: number | null; estimada: boolean; total: number }) {
  const router = useRouter()
  const [valor, setValor] = useState(valorAtual != null ? String(valorAtual).replace(".", ",") : "")
  const [msg, setMsg] = useState("")
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(valor.replace(",", "."))
    if (valor.trim() === "" || isNaN(n) || n < 0 || n > 10) return setMsg("✗ Informe uma nota entre 0 e 10.")
    setSalvando(true)
    const res = await fetch("/api/nota-final-oficial", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ valor: n }),
    })
    setSalvando(false)
    if (!res.ok) { const j = await res.json().catch(() => ({})); return setMsg(`✗ ${j.error || "Erro ao salvar."}`) }
    setMsg("✓ Nota salva.")
    router.refresh()
  }

  async function remover() {
    if (!confirm("Remover sua nota do ranking oficial?")) return
    const res = await fetch("/api/nota-final-oficial", { method: "DELETE" })
    if (res.ok) { setValor(""); setMsg("Nota removida."); router.refresh() }
  }

  return (
    <form onSubmit={salvar} style={{ marginTop: 20, padding: 16, borderRadius: 16, background: "#fff", border: "1px solid rgba(181,147,63,0.45)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
      <label htmlFor="nota-final" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--ink-60)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
        Minha nota final oficial
      </label>
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <input
          id="nota-final" inputMode="decimal" placeholder="ex.: 9,1234" value={valor}
          onChange={e => { setValor(e.target.value); setMsg("") }}
          style={{ flex: 1, minWidth: 0, padding: "10px 12px", fontSize: 16, borderRadius: 10, border: "1px solid rgba(58,74,58,0.3)", fontVariantNumeric: "tabular-nums" }}
        />
        <button type="submit" disabled={salvando} style={{ padding: "10px 18px", borderRadius: 10, border: "none", background: "var(--olive)", color: "var(--canvas)", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
          {salvando ? "Salvando…" : valorAtual != null ? "Atualizar" : "Salvar"}
        </button>
      </div>
      {(posicao != null || valorAtual != null) && (
        <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--olive)", fontWeight: 600 }}>
          {posicao != null
            ? estimada
              ? <>Posição estimada pela sua nota: ~{posicao}º de {total + 1} (até sair a sua nota final oficial)</>
              : <>Classificação oficial: {posicao}º de {total}</>
            : "Você não está na classificação oficial — lance sua nota para ter uma posição estimada."}
          {valorAtual != null && <button type="button" onClick={remover} style={{ marginLeft: 10, background: "none", border: "none", color: "var(--ink-60)", fontSize: 12.5, textDecoration: "underline", cursor: "pointer" }}>
            remover
          </button>}
        </p>
      )}
      {msg && <p style={{ margin: "8px 0 0", fontSize: 13.5, color: msg.startsWith("✗") ? "var(--red)" : "var(--olive)" }}>{msg}</p>}
    </form>
  )
}

export function ApagarNotaAdmin({ userId, nome }: { userId: string; nome: string }) {
  const router = useRouter()
  async function apagar() {
    if (!confirm(`Apagar a nota de ${nome}?`)) return
    const res = await fetch(`/api/nota-final-oficial?userId=${encodeURIComponent(userId)}`, { method: "DELETE" })
    if (res.ok) router.refresh()
  }
  return (
    <button type="button" onClick={apagar} title={`Apagar nota de ${nome}`} aria-label={`Apagar nota de ${nome}`}
      style={{ background: "none", border: "none", color: "var(--ink-60)", cursor: "pointer", padding: 4 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </svg>
    </button>
  )
}
