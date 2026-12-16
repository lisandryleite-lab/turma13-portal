import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@prisma/adapter-neon",
    "@neondatabase/serverless",
    "ws",
  ],
  // Calendário e Psicologia saíram do portal (out/2026) — links antigos voltam ao início
  async redirects() {
    return [
      { source: "/calendario", destination: "/inicio", permanent: false },
      { source: "/psicologia", destination: "/inicio", permanent: false },
      // Áreas removidas em dez/2026 (mementos, questões, escalas, painel e a
      // área da Turma 13): links e favoritos antigos voltam ao início
      ...["/dashboard", "/painel", "/mementos", "/questoes", "/escalas-cia", "/escalas", "/avisos",
        "/comunicados", "/aulas", "/qts", "/tropa", "/faltas", "/xerifancia", "/admin", "/permutas",
        "/missao", "/turma", "/aniversarios", "/links", "/financeiro", "/alterar-senha", "/turma13cfo2026"]
        .map(source => ({ source: `${source}/:path*`, destination: "/inicio", permanent: false })),
      // Site de estudo do 7º Pelotão (estudo-offline/, gerado com --portal em public/estudo-7pel/)
      { source: "/7pel", destination: "/estudo-7pel/index.html", permanent: false },
      { source: "/estudo-7pel", destination: "/estudo-7pel/index.html", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
