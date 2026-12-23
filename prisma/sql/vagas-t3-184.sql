-- Quadro de vagas da T3 atualizado de 202 para 184 (item 4.1 do edital, dez/2026).
-- Roda a cada build: só troca quem ainda está no valor antigo, então não desfaz ajuste do admin.
UPDATE "OPM" AS o SET "vagasPrevistas" = v.nova
FROM (VALUES
  ('1', 15, 14),
  ('6', 17, 15),
  ('11', 18, 16),
  ('12', 15, 14),
  ('13', 18, 16),
  ('16', 17, 15),
  ('17', 13, 12),
  ('18', 17, 16),
  ('19', 18, 16),
  ('20', 13, 12),
  ('25', 17, 16),
  ('26', 14, 13),
  ('TUR', 10, 9)
) AS v(chave, antiga, nova)
WHERE o."vagasPrevistas" = v.antiga
  AND v.chave = CASE WHEN upper(o."sigla") LIKE '%TUR%' THEN 'TUR' ELSE substring(o."sigla" from '^[0-9]+') END;
