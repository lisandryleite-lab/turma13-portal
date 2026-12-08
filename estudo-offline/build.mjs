// Gera o site de estudo offline (7º Pelotão — CFO PM 2026).
//
// Uso:  node estudo-offline/build.mjs <dados.json> [--sem-apostilas] [--online] [--portal]
//
// <dados.json> é o export do portal (questões, mementos em texto, mídias),
// tirado pela API logada como admin — ver estudo-offline/README.md.
// Saída em estudo-offline/dist/ (fora do git):
//   index.html · dados.js · mementos/ · apostilas/ · mapas/
// Abre com dois cliques no index.html, sem internet e sem login.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const RAIZ = path.resolve(AQUI, "..")
const DIST = path.join(AQUI, "dist")
const args = process.argv.slice(2)
const entrada = args.find(a => !a.startsWith("--"))
const semApostilas = args.includes("--sem-apostilas")
if (!entrada) { console.error("Uso: node estudo-offline/build.mjs <dados.json> [--sem-apostilas]"); process.exit(1) }

const dados = JSON.parse(fs.readFileSync(entrada, "utf8"))
const ler = p => fs.readFileSync(path.join(RAIZ, p), "utf8")

/** Avalia um literal de objeto/array JS tirado de um .ts do projeto. */
function literal(src, inicio, extras = {}) {
  const i = src.indexOf(inicio)
  if (i < 0) throw new Error("não achei: " + inicio)
  const abre = src.indexOf("=", i) + 1
  // acha o fim pelo balanceamento de chaves/colchetes, ignorando strings
  let d = 0, j = abre, q = null, comecou = false
  for (; j < src.length; j++) {
    const c = src[j]
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === '"' || c === "'" || c === "`") { q = c; continue }
    if (c === "/" && src[j + 1] === "/") { j = src.indexOf("\n", j); continue }
    if (c === "{" || c === "[") { d++; comecou = true }
    else if (c === "}" || c === "]") { d--; if (comecou && d === 0) break }
  }
  const corpo = src.slice(abre, j + 1)
  return new Function(...Object.keys(extras), "return (" + corpo + ")")(...Object.values(extras))
}

// ── Disciplinas, títulos de módulo ─────────────────────────────
const titMod = literal(ler("lib/modulos-titulos.ts"), "export const TITULOS_MODULO")
const PDF_PARTS = literal(ler("lib/mementos-pdfs.ts"), "export const PDF_PARTS")
const APOSTILA_PARTS = literal(ler("lib/apostilas.ts"), "export const APOSTILA_PARTS")

// ── Questões do banco ──────────────────────────────────────────
const questoes = dados.questoes.map(x => ({
  i: x.id, m: x.materia, mo: x.modulo || "", t: x.tipo,
  c: x.contexto || "", e: x.enunciado,
  a: Array.isArray(x.alternativas) ? x.alternativas.map(a => [a.id, a.texto]) : [],
  g: x.gabarito || "", x: x.explicacao || "", md: x.modelo || null, f: x.fonte || "",
}))

// ── Prova GPGA 2025 (está só no script de importação) ──────────
{
  const src = ler("scripts/q-gpga-prova2025.ts")
  const FONTE = literal(src.replace(/const FONTE = (".*")/, "const FONTE = [$1]"), "const FONTE")[0]
  const A = (...t) => t.map((texto, i) => ({ id: "ABCDE"[i], texto }))
  const QS = literal(src, "const QS: Q[]", { A, FONTE })
  QS.forEach((x, n) => questoes.push({
    i: "gpga25-" + (n + 1), m: "GPGA", mo: "Prova 2025", t: x.tipo, c: "", e: x.enunciado,
    a: (x.alternativas || []).map(a => [a.id, a.texto]), g: x.gabarito || "",
    x: (x.explicacao || "").replace(FONTE, ""), md: x.modelo || null, f: "Prova AE — GPGA · CFO PM 2025",
  }))
}

// ── Provas antigas: módulos que são provas aplicadas ───────────
const PROVAS = [
  { m: "GPGA", mo: "Prova 2025", titulo: "Avaliação Escrita de GPGA", sub: "CFO PM 2025" },
  { m: "IG", mo: "AE1-2025", titulo: "1ª AE de Instrução Geral", sub: "APMP · 11/07/2025" },
  { m: "IG", mo: "AE2-2025", titulo: "2ª AE de Instrução Geral", sub: "APMP · 25/08/2025" },
  { m: "EASE", mo: "AE-T2", titulo: "AE de Economia Aplicada ao Setor Público", sub: "CFO 2025 (T2) · só metade da prova (5,0 de 10,0 pontos)" },
  { m: "PE", mo: "AE-T2", titulo: "AE de Planejamento Estratégico", sub: "CFO 2025 (T2)" },
  { m: "QAGV", mo: "AE-2026", titulo: "AE de QAGV", sub: "CFO 2026 (T19) · 15/09/2026 · gabarito oficial" },
]
// Provas novas: estudo-offline/provas/*.json → { m, titulo, sub, questoes:[{tipo,enunciado,alternativas?,gabarito?,explicacao?,modelo?}] }
const dirProvas = path.join(AQUI, "provas")
const provasExtras = fs.existsSync(dirProvas) ? fs.readdirSync(dirProvas).filter(f => f.endsWith(".json")) : []
for (const arq of provasExtras) {
  const p = JSON.parse(fs.readFileSync(path.join(dirProvas, arq), "utf8"))
  const mo = "prova-" + path.basename(arq, ".json")
  p.questoes.forEach((x, n) => questoes.push({
    i: mo + "-" + (n + 1), m: p.m, mo, t: x.tipo, c: x.contexto || "", e: x.enunciado,
    a: (x.alternativas || []).map((t, k) => Array.isArray(t) ? t : ["ABCDE"[k], t]), g: x.gabarito || "",
    x: x.explicacao || "", md: x.modelo || null, f: p.titulo + " · " + (p.sub || ""),
  }))
  PROVAS.push({ m: p.m, mo, titulo: p.titulo, sub: p.sub || "", nova: true })
}
const provas = PROVAS.map(p => ({ ...p, id: (p.m + "-" + p.mo).replace(/[^A-Za-z0-9]+/g, "-"), qs: questoes.filter(q => q.m === p.m && q.mo === p.mo).map(q => q.i) }))
  .filter(p => p.qs.length)
for (const p of provas) {
  titMod[p.m] = titMod[p.m] || {}
  titMod[p.m][p.mo] = "Prova: " + p.titulo + " (" + p.sub + ")"
}

// ── Mementos em texto: banco + scripts/mementos-html/src/*.md ──
const mem = {}
for (const m of dados.mementos) (mem[m.materia] ||= []).push({ t: m.titulo, md: m.conteudoMd })
const dirMd = path.join(RAIZ, "scripts/mementos-html/src")
for (const f of fs.readdirSync(dirMd).filter(f => f.endsWith(".md"))) {
  const s = path.basename(f, ".md").toUpperCase()
  if (mem[s]) continue
  mem[s] = [{ t: "Memento", md: fs.readFileSync(path.join(dirMd, f), "utf8") }]
}

// ── PDFs: mementos, apostilas e mapas mentais ──────────────────
fs.rmSync(DIST, { recursive: true, force: true })
fs.mkdirSync(DIST, { recursive: true })
const pdf = {}
// --portal: o site vai para public/estudo-7pel/ do próprio portal e os PDFs
// apontam para os arquivos que o portal já serve (/mementos, /apostilas, /midias)
const portal = args.includes("--portal")
const copiar = (orig, destDir, arq) => {
  if (portal) return "/" + path.relative(path.join(RAIZ, "public"), orig).split(path.sep).join("/")
  fs.mkdirSync(path.join(DIST, destDir), { recursive: true })
  fs.copyFileSync(orig, path.join(DIST, destDir, arq))
  return destDir + "/" + arq
}
function coletar(dirPub, partes, chave, destDir) {
  const dir = path.join(RAIZ, "public", dirPub)
  const arqs = fs.readdirSync(dir).filter(f => f.endsWith(".pdf"))
  const usados = new Set()
  for (const [s, ps] of Object.entries(partes)) for (const p of ps) {
    if (!arqs.includes(p.file)) continue
    usados.add(p.file)
    ;((pdf[s] ||= {})[chave] ||= []).push({ l: p.label, f: copiar(path.join(dir, p.file), destDir, p.file) })
  }
  for (const f of arqs) {
    if (usados.has(f)) continue
    const s = path.basename(f, ".pdf").toUpperCase()
    ;((pdf[s] ||= {})[chave] ||= []).push({ l: chave === "apostila" ? "Apostila" : "Memento", f: copiar(path.join(dir, f), destDir, f) })
  }
}
coletar("mementos", PDF_PARTS, "memento", "mementos")
if (!semApostilas) coletar("apostilas", APOSTILA_PARTS, "apostila", "apostilas")
for (const md of dados.midias || []) {
  if (!md.url?.startsWith("/midias/")) continue
  const orig = path.join(RAIZ, "public", md.url)
  if (!fs.existsSync(orig)) continue
  ;((pdf[md.materia] ||= {}).mapa ||= []).push({ l: "Mapa mental", f: copiar(orig, "mapas/" + md.materia, path.basename(orig)) })
}

// ── Disciplinas com algum conteúdo ─────────────────────────────
const comConteudo = new Set([...questoes.map(q => q.m), ...Object.keys(mem), ...Object.keys(pdf)])
const disciplinas = dados.disciplinas
  .filter(d => comConteudo.has(d.sigla))
  .map(d => ({ s: d.sigla, n: d.nome, mod: d.modulo }))
  .sort((a, b) => a.n.localeCompare(b.n, "pt"))

// --online: versão para publicar como artefato, sem os PDFs (só a lista deles)
const online = args.includes("--online")
if (online) for (const d of ["mementos", "apostilas", "mapas"]) fs.rmSync(path.join(DIST, d), { recursive: true, force: true })

const saida = {
  gerado: new Date().toLocaleDateString("pt-BR"), online, portal,
  disciplinas, titMod, mem, pdf, provas, q: questoes,
}
fs.writeFileSync(path.join(DIST, "dados.js"), "window.DADOS=" + JSON.stringify(saida) + ";\n")
fs.copyFileSync(path.join(AQUI, "index.html"), path.join(DIST, "index.html"))
if (portal) {
  const destino = path.join(RAIZ, "public", "estudo-7pel")
  fs.mkdirSync(destino, { recursive: true })
  for (const f of ["index.html", "dados.js"]) fs.copyFileSync(path.join(DIST, f), path.join(destino, f))
  console.log("portal: public/estudo-7pel/ atualizado (abre em /7pel)")
}

const kb = f => (fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0) + " KB"
console.log(`disciplinas: ${disciplinas.length} · questões: ${questoes.length} · provas: ${provas.map(p => p.id + "(" + p.qs.length + ")").join(", ")}`)
console.log(`mementos em texto: ${Object.keys(mem).sort().join(", ")}`)
console.log(`PDFs: ${Object.values(pdf).reduce((n, x) => n + Object.values(x).flat().length, 0)} · dados.js ${kb("dados.js")}`)
