import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { rotaApi, lerCorpo, proibido, naoEncontrado, z } from "@/lib/api"

// Vagas previstas por batalhão para a nossa turma (OPM.vagasPrevistas) — só o admin.
// null = volta para a estimativa (quadro da T2 proporcional à turma).
const Salvar = z.object({
  sigla: z.string().trim().min(1),
  vagas: z.union([z.coerce.number().int().min(0).max(999), z.null()]),
})

export const PATCH = rotaApi(async (req: NextRequest) => {
  const session = await auth()
  if (!session?.user?.isAdmin) throw proibido()
  const { sigla, vagas } = await lerCorpo(req, Salvar)
  const opm = await prisma.oPM.findUnique({ where: { sigla }, select: { id: true } })
  if (!opm) throw naoEncontrado("Batalhão")
  await prisma.oPM.update({ where: { id: opm.id }, data: { vagasPrevistas: vagas } })
  return NextResponse.json({ ok: true, sigla, vagas })
})
