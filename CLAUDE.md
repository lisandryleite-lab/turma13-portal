# Portal CFO PM 2026 — Turma 13 · Contexto para Agentes

## Stack

| Camada | Tecnologia |
|--------|------------|
| Framework | Next.js 15 (App Router) |
| Linguagem | TypeScript 5 (strict mode) |
| Estilo | Tailwind CSS v4 + CSS variables inline |
| ORM | Prisma 7 com adapter Neon (PostgreSQL serverless) |
| Autenticação | NextAuth v5 beta (next-auth@5.0.0-beta.31), estratégia JWT |
| E-mail | Resend |
| Deploy | Vercel — repo `lisandryleite-lab/turma13-portal` · produção **https://portalcfo2026.com.br** (deploy AUTOMÁTICO pela integração Vercel ↔ GitHub: push/merge no `master` publica em produção; cada branch/PR ganha um Preview. `vercel --prod` só é necessário para publicar sem passar pelo GitHub) |

## Regras absolutas

- **`matricula` é sempre `Int`/`number`, nunca `string`.** Ao receber do corpo da requisição, converter com `Number()` e validar com `isNaN()`.
- **Componentes server por padrão.** Só adicionar `"use client"` em componentes que usam hooks, eventos ou estado interativo.
- **Gráficos com SVG inline puro.** Sem `chart.js`, `recharts` ou qualquer lib de gráfico. Barras de progresso são `<div>` com `style={{ width: "X%" }}`.
- **Navegação:** não há sidebar nem bottom nav — a área CFO navega pelos cards do `/inicio` e pelo link "← Início" de cada página. Sem biblioteca de ícones — SVG inline (Lucide paths).
- **Paleta de cores via CSS variables** (definidas em `app/globals.css`):
  - `--azul-profundo: #0B2D5E`
  - `--azul-medio: #1A52A8`
  - `--dourado: #B8924A`
  - `--creme: #F4F7FC`
- **Tipagem da sessão:** campos customizados estão declarados em `types/next-auth.d.ts`. Nunca usar `(session.user as any)`. Acessar diretamente: `session.user.matricula`, `session.user.isAdmin`, `session.user.nomeGuerra`.

## Variáveis de ambiente necessárias

```
DATABASE_URL          # Neon PostgreSQL connection string
AUTH_SECRET           # Segredo NextAuth (openssl rand -base64 32)
RESEND_API_KEY        # API key do Resend para e-mails
NEXTAUTH_URL          # URL base da aplicação — produção: https://portalcfo2026.com.br
```

## Estrutura de páginas

### Grupo `app/(logado)/` — REMOVIDO (dez/2026)

A área da Turma 13 (`/dashboard`, `/aulas`, `/escalas`, `/avisos`, `/qts`, `/xerifancia`, `/admin` etc.) e suas APIs foram apagadas do repositório. As tabelas continuam no banco (nada foi dropado).

### Grupo CFO — `app/(cfo)/` (autenticado, layout próprio sem sidebar)

| Rota | Função |
|------|--------|
| `/inicio` | Página inicial: contagem para a formatura, **agenda única** (`components/agenda-cfo.tsx`: o que tem hoje + só eventos futuros, mesclando `lib/cronograma-derby.ts` e os marcos de dia único de `lib/marcos-cfo.ts`; some quando não resta nada) e cards (Ranking oficial, Ranking, Escolha dos batalhões, Carreira, 7º Pelotão, Senha e e-mail) |
| `/batalhoes`, `/batalhoes/[slug]`, `/batalhoes/carreira`, `/batalhoes/remuneracao` | Escolha dos batalhões, fichas, simulação de carreira e remuneração |
| `/ranking` | Ranking da turma |
| `/ranking-oficial` | Ranking oficial: cada aluno lança a nota final oficial divulgada (tabela `NotaFinalOficial`); lista pública com matrícula, nome de guerra, pelotão e as 3 opções de batalhão de cada um (com ✓ na que a simulação deu), todo o CFO (`turma: 3`); cada um apaga só a própria nota, o admin apaga qualquer uma. Inclui as 3 opções de batalhão (`PreferenciaOPM`), a simulação da escolha e o **quadro público de vagas por batalhão** (vagas, 1ª opção, ocupadas, restantes, nota de corte); cada linha abre `/ranking-oficial/[slug]` com quem vai para a OME e a fila de espera. Dados em `lib/ranking-oficial.ts` (`carregarRankingOficial`); alocação em `lib/simulacao-batalhao.ts`. Vagas: `OPM.vagasPrevistas` (admin digita o quadro oficial via `/api/vagas-batalhao`) ou, se nulo, estimativa = quadro da T2 proporcional à turma. 1º card do `/inicio`. O build roda `scripts/db-push-build.mjs`: executa os SQL idempotentes de `prisma/sql/` (cria `NotaFinalOficial` se não existir) e depois tenta `prisma db push` sem aceitar perda de dados — o push costuma ser recusado porque o banco tem tabelas antigas fora do schema; não bloqueia o deploy |
| `/documentos` | **Sem card no `/inicio` desde dez/2026** — abre pela aba "Documentos" do site do 7º Pelotão (`/7pel`; o link só aparece na build `--portal`, via `D.portal`). Links institucionais (SEI, ACIDES, Decreto 57.694/2024) + modelos de documentos (.docx/.pdf/.xlsx) em `public/modelos/`, com instruções (prazo, destinatário, base legal). Server component, `<details>` nativo — sem `"use client"` |
| `/escrita-rapida` | Instruções da Escrita rápida (Quick write) do Claude Desktop; card no `/inicio`. Server component |
| `/ajuda-senha`, `/trocar-senha` | Suporte de senha |

### Removidos em dez/2026

`/mementos`, `/questoes`, `/escalas-cia`, `/painel` e o grupo `(logado)`. Os PDFs de `public/apostilas`, `public/mementos` e `public/midias` **ficam**, porque o site estático do 7º Pelotão (`public/estudo-7pel`, servido em `/7pel`) os usa. `public/escalas` e `public/mapom` foram apagados.

### Rotas públicas (sem login)

`/login`, `/forgot-password`, `/reset-password`

## Schema Prisma — modelos principais

### `User`
Aluno ou admin. `matricula` é o identificador humano (Int, único). `isAdmin` controla acesso a rotas restritas. Campos de escala: `grupoPlantao` (LIMA/GOLF/…), `grupoFaxina` (G1–G8), `canga` (nome da canga), `cangaPar` (matrícula do par, Int).

### `Nota`
Nota de avaliação de um aluno em uma disciplina. Campos: `disciplina` (sigla), `avaliacao` (ex: "P1"), `nota` (Float), `peso` (Float, padrão 1), `ehAF` (se é 2ª chamada), `apto` (aprovado sem nota numérica). Toda criação/edição/exclusão gera um `HistoricoNota`.

### `Disciplina`
Registro de disciplina do curso. Campos: `sigla` (único), `nome`, `modulo`, `cargaTotal` (horas), `cargaMinistrada`, `status` (Início/Em andamento/Encerrada).

### `EscalaServico` / `EscalaFaxina` / `EscalaPlantao`
Escalas semanais da turma: serviço (xerife, P1, P3, P4), faxina (grupo + local) e plantão (grupo + tipo). Chave: `semana` (número inteiro 1–52).

### `EscalaTurmaFaxina` / `EscalaTurmaServico`
Escalas nominais da turma com data exata, posição e userId.

### `EscalaAluno`
Escala individual de um aluno (plantão externo, faxina de alojamento, etc.) com data, hora e função.

### `PlantaoDia`
Plantão externo da 2ª CIA por dia. Admin insere mensalmente. Campo `grupoPlantao`: GOLF | HOTEL | INDIA | JULIETT | KILO | LIMA | MIKE | NOVEMBER (8 grupos).

### `FuncaoDestaqueDia`
Funções de destaque diárias (Mestre, Leitor, Discurso, Comandante) com matrícula do responsável.

### `Missao`
Missão da semana (semana Int único, titulo, corpo).

### `QTS`
Quadro de trabalho semanal. Campo `dados` é JSON livre estruturado pelo frontend.

### `Xerife`
Histórico de xerifes. Campo `atual: Boolean` marca o xerife vigente.

### `FaxinaRef`
Data de referência para cálculo automático da rotação de faxina.

### `Aviso`
Avisos gerais. `fixado` mantém no topo; `destaque` aplica estilo especial.

### Demais modelos (schema tem 43 no total)
- **Estudo**: `Memento`, `Flashcard`, `Questao`, `Resposta`, `Gaivota` (dúvidas), `NotaCFO`/`HistoricoNotaCFO`/`NotaHistorica` (notas oficiais do CFO)
- **Financeiro**: `CotaFinanceira`, `PagamentoCota` (token público de pagamento), `PedidoLanche`, `ItemLanche`, `PedidoLancheAluno`, `LinhaPedidoLanche`
- **Permutas**: `MilitarPlantao` (roster completo da CIA), `PermutaOferta`, `PermutaSolicitacao`, `PermutaParticipante`
- **Faxina**: `FaxinaGrupoMembro` (composição viva dos grupos G1–G8)
- **Outros**: `OPM`/`PreferenciaOPM` (batalhões RMR), `MissaoConcluida`, `LogAcesso`

## Dados operacionais da Turma — referências estáticas

### Semana atual (`lib/utils.ts`)
`DATA_INICIO = new Date("2026-01-12")` (primeira segunda-feira do curso) → semana 20 = 25/05 a 31/05/2026. Consistente com a referência das escalas (`REF_SEMANA = 20` em `lib/escalas.ts`).

### Turma
34 alunos ativos. Matrículas **206 e 207 removidas** da turma em maio/2026.
**1 (Hellton Fernandes) e 54 (Elder Carvalho) saíram** da Turma 13 em jun/2026; **213 (R Silva) entrou** em jun/2026 — ver `scripts/update-roster-213.ts` e `scripts/update-roster-julho.ts`. **211 (Dário)** e **212 (Camila Buonora) entraram** em jul/2026 — ver `scripts/add-dario.ts`, `scripts/add-212-camila.ts` e `scripts/integra-novatos-escalas.ts`. Lista oficial de antiguidade em `lib/escalas.ts` (`MATRICULAS_ORDEM`).

### Usuários fora da Turma 13 (`turma13: false`)
O portal também hospeda alunos de outros pelotões do CFO 2026. Desde dez/2026 o portal inteiro é a área CFO (`app/(cfo)/`), então `turma13` não restringe mais nenhuma página. Com `turma: 3` entram no `/ranking`, no `/ranking-oficial` e na simulação de batalhão.
**Turma 19** (set/2026, `scripts/add-turma19.ts`): 199 BARROS, 203 J LUIZ, 217 SALUSTIANO, 218 COELHO, 219 BRENER, 220 RATIS. Senha inicial = a própria matrícula. Obs.: esse script não chegou a criar 203 e 217–220 no banco.
**7º Pelotão** (nov/2026, `scripts/add-7pel-novembro.ts`): 217 SALUSTIANO, 221 AMANDA ÂNGELO, 224 LÍGIA — `turma: 3`, `turma13: false`, `pelotao: 7` (fora do levantamento de batalhões e do total do ranking). Senha inicial = matrícula.

### Grupos de faxina — fonte viva no banco (sem página desde dez/2026)
A composição vinha na antiga `/escalas` da tabela **`FaxinaGrupoMembro`** quando não vazia; `COMPOSICAO_FAXINA` em `lib/escalas.ts` é só fallback (mantida em sincronia). `User.grupoFaxina` (dashboard) deve espelhar a tabela — `scripts/integra-novatos-escalas.ts` sincroniza. Em jul/2026: G7 = Thais, Gabriele, Cleyton, 211 Dário, 213 R Silva; G8 = Aldo, Rodolfo, André, Pablo, 212 Camila (grupos com 5).

### Escalas da 1ª CIA — fonte estática em `lib/escalas-cia.ts`
Transcrição dos documentos assinados pelo Cmt da 1ª CIA (mapa de equipes, escala de plantão e funções nas formaturas). Desde dez/2026 **não é mais exibida** (a página `/escalas-cia` e os PDFs de `public/escalas/` foram removidos); o arquivo fica porque `efetivoRanking()` usa o mapa de equipes do mês mais recente para o total da turma no `/ranking` e no `/ranking-oficial`, e `scripts/` ainda importam `lib/escalas.ts`. Os campos `docs` apontam para PDFs que não existem mais.
O mapa de setembro/2026 abrange 201 militares da CIA e serve de dicionário matrícula → nome de guerra (`nomeDaMatricula`, `grupoDaMatricula`). **Atenção:** ele diverge em alguns pontos da tabela de grupos abaixo (ex.: 108 LISANDRY aparece em ÍNDIA, não em MIKE) — o documento do mês é a fonte de verdade.

### Grupos de plantão — 8 grupos (atualizado jul/2026 — Mapa de Equipes, escala 7x1)
> 🆕 **Novembro/2026: plantão por PELOTÃO** (1º ao 6º, seg–sex; fins de semana sem equipe; 7º Pel só sobreaviso). A Turma 13 inteira é o **1º PEL** (`User.grupoPlantao = "1º PEL"`, carga em `scripts/load-novembro-2026.ts`). Sem tabela publicada, `grupoPlantaoPorData` devolve `null` a partir de 01/11/2026 (não há mais ciclo fixo).
>
> ⚠️ **O regime de plantão MUDA de mês para mês — conferir sempre.** A tabela abaixo retrata a 7x1 de jul/2026; houve meses em regime 3X1, e setembro/2026 voltou à 7x1. Em caso de divergência, vale o documento assinado do mês, não esta tabela.

Ciclo **diário** (todos os dias, incluindo fins de semana).
Ordem: GOLF → HOTEL → INDIA → JULIETT → KILO → LIMA → MIKE → NOVEMBER → (repete).
Referência confirmada: **26/05/2026 = GOLF**. Verificação: 02/06/2026 = NOVEMBER.

| Grupo    | Mats                      | Membros                                                                          |
|----------|---------------------------|----------------------------------------------------------------------------------|
| GOLF     | 7, 19, 57, 143, 191       | Aldo Silva, Thais Figueiredo, Cleyton, Vidal, Gomes Nascimento                   |
| HOTEL    | 13, 23, 105, 144, 211     | Jonas, Rodolfo Moura, Lucas Eduardo, Samuel Santos, Dário                        |
| INDIA    | 41, 60, 116               | Alan Silva, João Nunes, Bertipalha                                               |
| JULIETT  | 94, 213                   | André Cardoso, R Silva                                                          |
| KILO     | 26, 37, 65, 98, 212       | André, Pablo Torres, Kauhanni, José Menezes, Camila Buonora                      |
| LIMA     | 114, 131, 167, 174, 186   | Josiane Farias, José Inácio, Gustavo Neto, Alexandre, Samuel Silva               |
| MIKE     | 45, 81, 106, 108, 153, 165| Gabriele Costa, Fernando Rocha, Rafael Ribeiro, Lisandry, Hugo, Kevin Gomes      |
| NOVEMBER | 55, 71, 76                | Shirlayne, Leimig, Araújo Junior                                                 |

## Autenticação — padrão de uso

```ts
// Server Component / Route Handler
import { auth } from "@/lib/auth"

const session = await auth()
if (!session) redirect("/login")           // ou retornar 401

const { matricula, isAdmin, nomeGuerra } = session.user  // tipado — sem as any
```

Middleware em `auth.config.ts` protege todas as rotas fora de `PUBLIC_PATHS`.

## Prisma — padrão de importação

```ts
import { prisma } from "@/lib/prisma"
// Cliente gerado em lib/generated/prisma — não importar de @prisma/client diretamente
```

## Comandos úteis

```bash
npm run db:generate   # prisma generate (rodar após alterar schema)
npm run db:push       # prisma db push (sincronizar schema com banco)
npm run db:seed       # seed inicial de alunos, disciplinas e escalas
npm run dev           # Next.js dev server
npm run build         # build de produção
```

## Como trabalhar com a Lisandry
- Esta pasta é só do portal CFO; guarda-roupa e site da família têm pastas próprias.
- Responder em português, curto e direto, sem explicar código. Celular primeiro.
- Pode commitar e publicar (push na `master`) sem perguntar; não incluir WIP alheia.
- Começar com `git pull`. Depois de publicar, conferir o deploy (`vercel ls turma13-portal`).
- Regra nova que ela pedir: anotar neste arquivo.

## Escolha da OME (T3, dez/2026)
- BG nº 233: 23/12/2026, 8h, Auditório da FCAS; 202 vagas em `OPM.vagasPrevistas`.
- Classificação oficial na tabela `ClassificacaoOficial`; quem não está nela entra pela nota lançada (posição estimada).
- Item 4.2: quem já era PM não escolhe a OME anterior (`PreferenciaOPM.omeAnteriorId`).
- A Lisandry (108) aguarda a nota final; quando sair, incluir na classificação.
