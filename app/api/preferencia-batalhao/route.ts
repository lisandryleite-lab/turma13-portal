import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { rotaApi, lerCorpo, naoAutorizado, ErroHttp, z } from "@/lib/api"
import { OUTRA_OPM } from "@/lib/ranking-oficial"

// As 3 opções de batalhão do próprio aluno (tabela PreferenciaOPM), usadas na
// simulação do /ranking-oficial. Só os batalhões da lista (OPM sem `especial`).
const Salvar = z.object({
  opcao1: z.string().min(1, "escolha a 1ª opção"),
  opcao2: z.string().optional().nullable(),
  opcao3: z.string().optional().nullable(),
  jaMilitar: z.boolean().optional(),
  /** sigla da OPM onde serviu, ou "OUTRA" (fora da lista) */
  serviuEm: z.string().trim().optional().nullable(),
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

  const escolhidas = await prisma.oPM.findMany({ where: { id: { in: preenchidos }, especial: false }, select: { sigla: true } })
  if (escolhidas.length !== preenchidos.length) throw new ErroHttp(400, "Batalhão inválido")

  // Quem já foi militar não pode servir como aspirante onde serviu.
  const jaMilitar = !!b.jaMilitar
  const serviuEm = jaMilitar ? (b.serviuEm || null) : null
  if (jaMilitar && !serviuEm) throw new ErroHttp(400, "Informe o batalhão onde serviu")
  if (serviuEm && serviuEm !== OUTRA_OPM) {
    const existe = await prisma.oPM.count({ where: { sigla: serviuEm, especial: false } })
    if (!existe) throw new ErroHttp(400, "Batalhão onde serviu inválido")
    if (escolhidas.some(o => o.sigla === serviuEm))
      throw new ErroHttp(400, `Você serviu no ${serviuEm}: é vedado escolhê-lo como aspirante`)
  }

  const dados = { opcao1Id: ids[0]!, opcao2Id: ids[1], opcao3Id: ids[2], jaMilitar, serviuEm }
  const r = await prisma.preferenciaOPM.upsert({ where: { userId }, update: dados, create: { userId, ...dados } })
  return NextResponse.json(r)
})
