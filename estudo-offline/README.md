# Estudo offline — 7º Pelotão (CFO PM 2026)

Site de estudo que abre sem internet e sem login: mementos, apostilas/PDFs,
banco de questões (resolver e simulado), provas antigas e simulador de nota.

## Gerar

1. Exporte os dados do portal (`dados-portal.json`, fora do git): questões,
   mementos em texto e mídias, puxados das APIs `/api/disciplinas`,
   `/api/questoes?materia=…` e `/api/mementos?id=…` com login de admin.
2. Rode:

   ```bash
   node estudo-offline/build.mjs estudo-offline/dados-portal.json                  # completo (com apostilas)
   node estudo-offline/build.mjs estudo-offline/dados-portal.json --sem-apostilas  # leve
   node estudo-offline/build.mjs estudo-offline/dados-portal.json --online --sem-apostilas  # artefato (sem PDFs)
   node estudo-offline/build.mjs estudo-offline/dados-portal.json --portal         # dentro do portal
   ```

   A saída fica em `estudo-offline/dist/`. Para distribuir, compacte a pasta
   inteira; o aluno extrai e abre o `index.html`.

   Com `--portal`, o `index.html` e o `dados.js` vão também para
   `public/estudo-7pel/` e os PDFs apontam para os arquivos que o portal já
   serve (`/mementos`, `/apostilas`, `/midias`). No ar, o site abre em
   **/7pel** (redirect em `next.config.ts`), exige o login do portal e tem o
   ladrilho "7º Pelotão" na tela Início. Rode de novo sempre que entrar prova
   nova e faça o deploy.

## Acrescentar uma prova nova

Crie `estudo-offline/provas/<nome>.json` e gere de novo:

```json
{
  "m": "DPPM",
  "titulo": "1ª AE de Direito Penal Militar",
  "sub": "CFO 2026 (7º Pel) · 10/12/2026",
  "questoes": [
    { "tipo": "certo_errado", "enunciado": "…", "gabarito": "certo", "explicacao": "…" },
    { "tipo": "multipla", "enunciado": "…", "alternativas": ["…", "…", "…", "…"], "gabarito": "B", "explicacao": "…" },
    { "tipo": "dissertativa", "enunciado": "…", "modelo": { "resposta": "…", "criterios": ["…"] } }
  ]
}
```

As provas antigas do banco são os módulos listados em `PROVAS` no `build.mjs`.
O simulador de nota segue `lib/ranking.ts`: média simples das verificações, AF com teto
de 7,00 e MGC = (MFIC × 6,5 + NFDC × 2,5 + TCC) ÷ 10.
