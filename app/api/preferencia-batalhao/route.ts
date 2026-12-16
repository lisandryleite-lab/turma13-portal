import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { rotaApi, lerCorpo, naoAutorizado, ErroHttp, z } from "@/lib/api"

// As 3 opções de batalhão do próprio aluno (tabela PreferenciaOPM), usadas na
// simulação do /ranking-oficial. Só os batalhões da lista (OPM sem `especial`).
const Salvar = z.object({
  opcao1: z.string().min(1, "escolha a 1ª opção"),
  opcao2: z.string().optional().nullable(),
  opcao3: z.string().optional().nullable(),
})

export const POST = rotaApi(async (req: NextRequest) => {
  const session = await auth()
  if (!session?.user) throw naoAutorizado()
  const userId = session.user.id!
  const b = await lerCorpo(req, Salvar)

  const ids = [b.opcao1, b.opcao2 || null, b.opcao3 || null]
  const preenchidos = ids.filter((x): x is string => !!x)
  if (new Set(preenchidos).size !== preenchidos.length) throw new ErroHttp(400, "As opções precisam ser batalhões diferentes")
  if (!ids[1] && ids[2]) throw new ErroHttp(400, "Preencha a 2ª opção antes da 3ª")

  const validos = await prisma.oPM.count({ where: { id: { in: preenchidos }, especial: false } })
  if (validos !== preenchidos.length) throw new ErroHttp(400, "Batalhão inválido")

  const dados = { opcao1Id: ids[0]!, opcao2Id: ids[1], opcao3Id: ids[2] }
  const r = await prisma.preferenciaOPM.upsert({ where: { userId }, update: dados, create: { userId, ...dados } })
  return NextResponse.json(r)
})
