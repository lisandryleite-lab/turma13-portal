import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { rotaApi, lerCorpo, naoAutorizado, ErroHttp, z } from "@/lib/api"

// Ranking oficial — cada aluno lança a própria nota final oficial (a divulgada).
// O admin pode apagar a de qualquer um (?userId=) para corrigir lançamentos errados.

const SalvarNotaFinal = z.object({
  valor: z.coerce.number().min(0, "nota deve ser entre 0 e 10").max(10, "nota deve ser entre 0 e 10"),
})

export const POST = rotaApi(async (req: NextRequest) => {
  const session = await auth()
  if (!session?.user) throw naoAutorizado()
  const userId = session.user.id!
  const { valor } = await lerCorpo(req, SalvarNotaFinal)
  // até 4 casas decimais (as notas oficiais vêm com 3 ou 4)
  const v = Math.round(valor * 10_000) / 10_000

  const registro = await prisma.notaFinalOficial.upsert({
    where: { userId },
    update: { valor: v },
    create: { userId, valor: v },
  })
  return NextResponse.json(registro)
})

export const DELETE = rotaApi(async (req: NextRequest) => {
  const session = await auth()
  if (!session?.user) throw naoAutorizado()
  const alvo = req.nextUrl.searchParams.get("userId") || session.user.id!
  if (alvo !== session.user.id && !session.user.isAdmin) throw new ErroHttp(403, "Sem permissão")

  await prisma.notaFinalOficial.deleteMany({ where: { userId: alvo } })
  return NextResponse.json({ ok: true })
})
