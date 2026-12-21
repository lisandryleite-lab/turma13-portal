import { signOut } from "@/lib/auth"

// Botão "Sair" fixo no canto da área logada (app/(cfo)/layout.tsx).
// Server action: encerra a sessão e volta para /login. Sem "use client".
export function BotaoSair({ nome }: { nome?: string | null }) {
  return (
    <form
      action={async () => {
        "use server"
        await signOut({ redirectTo: "/login" })
      }}
      style={{ position: "fixed", top: 10, right: 12, zIndex: 50, margin: 0 }}
    >
      <button
        type="submit"
        title={nome ? `Sair (${nome})` : "Sair"}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 999,
          border: "1px solid rgba(58,74,58,0.25)", background: "rgba(255,255,255,0.92)", color: "var(--olive)",
          fontWeight: 700, fontSize: 13, cursor: "pointer", boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" x2="9" y1="12" y2="12" />
        </svg>
        Sair
      </button>
    </form>
  )
}
