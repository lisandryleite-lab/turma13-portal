import Link from "next/link"
import { auth } from "@/lib/auth"
import { adminAtivo } from "@/lib/view"
import { ViewToggle } from "../view-toggle"
import { ContagemCFO } from "@/components/contagem-cfo"
import { NotaParabens } from "@/components/nota-parabens"
import { MarcosCFO } from "@/components/marcos-cfo"
import { CronogramaDerby } from "@/components/cronograma-derby"
import { acervoAtivo } from "@/lib/acervo"
import { hojeRecifeISO } from "@/lib/calendario-provas"

// A contagem regressiva tem que ser recalculada a cada acesso, nunca servida de cache.
export const dynamic = "force-dynamic"

type Tile = "olive" | "gold"

const cards: {
  label: string
  href: string
  bg: Tile
  externo?: boolean
  /** página estática em public/ (fora do App Router): link comum, sem <Link> */
  estatico?: boolean
  nota?: string
  icon: React.ReactNode
}[] = [
  {
    label: "7º Pelotão",
    href: "/7pel",
    nota: "Estudo · Provas · Notas",
    bg: "olive",
    estatico: true,
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
        <path d="M22 10v6" />
        <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
      </svg>
    ),
  },
  {
    label: "Ranking",
    href: "/ranking",
    bg: "gold",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    ),
  },
  {
    label: "Questões",
    href: "/questoes",
    bg: "olive",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <path d="m9 14 2 2 4-4" />
      </svg>
    ),
  },
  {
    label: "Escalas",
    href: "/escalas-cia",
    nota: "Plantão · Funções do dia",
    bg: "gold",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
        <path d="M8 14h.01" />
        <path d="M12 14h.01" />
        <path d="M16 14h.01" />
        <path d="M8 18h.01" />
        <path d="M12 18h.01" />
      </svg>
    ),
  },
  {
    label: "Batalhões",
    href: "/batalhoes",
    nota: "Escolha e conheça",
    bg: "olive",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    label: "Mementos",
    href: "/mementos",
    bg: "gold",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      </svg>
    ),
  },
  {
    label: "Documentos",
    href: "/documentos",
    bg: "olive",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
        <path d="M10 9H8" />
      </svg>
    ),
  },
  {
    label: "Carreira",
    href: "/batalhoes/carreira",
    nota: "Simule suas promoções",
    bg: "gold",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m17 11-5-5-5 5" />
        <path d="m17 18-5-5-5 5" />
      </svg>
    ),
  },
  {
    label: "Turma 13",
    href: "/dashboard",
    bg: "olive",
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z" />
      </svg>
    ),
  },
]

// Card "Senha e e-mail" — troca de senha e e-mail de recuperação, para todos.
const cardSenha: (typeof cards)[number] = {
  label: "Senha e e-mail",
  href: "/trocar-senha",
  bg: "gold",
  icon: (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      <circle cx="12" cy="16" r="1" />
    </svg>
  ),
}

function CardTile({ card }: { card: (typeof cards)[number] }) {
  const isGold = card.bg === "gold"
  const wrapStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12,
    textDecoration: "none",
  }
  const inner = (
    <>
      <div
        style={{
          width: 96,
          height: 96,
          borderRadius: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: isGold ? "var(--gold)" : "var(--olive)",
          color: "var(--canvas)",
          border: "1px solid var(--gold)",
          boxShadow: "0 6px 18px rgba(43, 42, 39, 0.12)",
        }}
      >
        {card.icon}
      </div>
      <span
        style={{
          fontSize: 15,
          fontWeight: 600,
          color: "var(--ink)",
          textAlign: "center",
        }}
      >
        {card.label}
        {card.nota && (
          <span style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--gold)", marginTop: 2 }}>
            {card.nota}
          </span>
        )}
      </span>
    </>
  )

  if (card.externo) {
    return (
      <a href={card.href} target="_blank" rel="noopener noreferrer" style={wrapStyle}>
        {inner}
      </a>
    )
  }
  if (card.estatico) {
    return (
      <a href={card.href} style={wrapStyle}>
        {inner}
      </a>
    )
  }
  return (
    <Link href={card.href} style={wrapStyle}>
      {inner}
    </Link>
  )
}

export default async function PortalCfoHome() {
  const session = await auth()
  const isAdmin = !!session?.user?.isAdmin
  const admView = await adminAtivo(isAdmin)

  // Fim das provas teóricas: Questões sai da tela inicial (segue no Acervo, dentro
  // de Mementos) e o card de Mementos passa a apontar a reta final.
  const acervo = acervoAtivo(hojeRecifeISO())
  const cardsToShow = [
    ...(acervo
      ? cards.filter(c => c.href !== "/questoes").map(c => (c.href === "/mementos" ? { ...c, nota: "Reta final · Acervo" } : c))
      : cards),
    cardSenha,
  ]

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "48px 24px 24px",
      }}
    >
      {isAdmin && (
        <div style={{ alignSelf: "flex-end", marginBottom: 8, display: "flex", gap: 8, alignItems: "center" }}>
          {admView && (
            <Link href="/painel" style={{ fontSize: 12.5, fontWeight: 600, color: "var(--olive)", textDecoration: "none" }}>
              Painel admin
            </Link>
          )}
          <ViewToggle adminAtivo={admView} />
        </div>
      )}
      <header style={{ textAlign: "center", marginBottom: 48 }}>
        <h1
          style={{
            fontFamily: "var(--serif-cfo)",
            fontWeight: 600,
            fontSize: "2rem",
            color: "var(--olive)",
            margin: 0,
          }}
        >
          Portal CFO 2026
        </h1>
      </header>

      {/* Contagem regressiva para o fim do CFO — esta é a página inicial do portal */}
      <div style={{ width: "100%", maxWidth: 460, marginTop: -28, marginBottom: 36 }}>
        {/* Depois das provas teóricas: contagem para a formatura e, numa aba
            que abre ao tocar, a linha do tempo dos demais eventos */}
        {acervo ? (
          <>
            <ContagemCFO tema="olive" compacto rotulo="Para a formatura" semMarcos />
            <div style={{ marginTop: 10 }}><CronogramaDerby /></div>
            <div style={{ marginTop: 10 }}><MarcosCFO /></div>
          </>
        ) : <ContagemCFO tema="olive" compacto />}
      </div>

      {acervo && (
        <div style={{ width: "100%", maxWidth: 460, marginTop: -16, marginBottom: 28 }}>
          <NotaParabens />
        </div>
      )}

      <div
        style={{
          // flex (não grid) para a última linha incompleta ficar centralizada
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "32px 40px",
          width: "100%",
          maxWidth: 460,
          flex: 1,
          alignContent: "flex-start",
        }}
      >
        {cardsToShow.map(card => (
          <div key={card.href} style={{ width: "calc((100% - 80px) / 3)", display: "flex", justifyContent: "center" }}>
            <CardTile card={card} />
          </div>
        ))}
      </div>

      <footer
        style={{
          marginTop: 40,
          fontSize: 13,
          color: "var(--ink-60)",
          textAlign: "center",
        }}
      >
        Desenvolvido por AL CFO PM 108 LISANDRY
      </footer>
    </main>
  )
}
