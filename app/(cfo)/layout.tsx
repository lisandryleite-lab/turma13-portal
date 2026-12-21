import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { BotaoSair } from "@/components/botao-sair"

export default async function CfoLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--canvas)",
        color: "var(--ink)",
      }}
    >
      <BotaoSair nome={session.user?.nomeGuerra} />
      {children}
    </div>
  )
}
